'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityJoin,
  Availability,
  AvailabilityStatus,
  Destination,
  DestinationDateSlot,
  DestinationVote,
  DestinationWithVotes,
  Friend,
} from '@/types';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { INITIAL_DEMO_DATA, DemoStore } from '@/lib/demoData';
import { normalizeDestinationSlots, pickAvatarColor } from '@/lib/dateUtils';

const DEMO_STORAGE_KEY = 'trip_calendar_demo_store_v2';

export interface NewDestinationInput {
  title: string;
  suggested_days: number;
  budget_rm: number;
  budget_flight: number | null;
  budget_hotel: number | null;
  budget_activities: number | null;
  recommended_month: string | null;
  date_slots: DestinationDateSlot[];
  notes: string | null;
  reference_url: string | null;
}

function loadDemoStore(): DemoStore {
  if (typeof window === 'undefined') return INITIAL_DEMO_DATA;
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DemoStore>;
      return {
        friends: parsed.friends ?? INITIAL_DEMO_DATA.friends,
        availabilities: parsed.availabilities ?? INITIAL_DEMO_DATA.availabilities,
        destinations: parsed.destinations ?? INITIAL_DEMO_DATA.destinations,
        votes: parsed.votes ?? INITIAL_DEMO_DATA.votes,
        activityJoins: parsed.activityJoins ?? INITIAL_DEMO_DATA.activityJoins,
      };
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_DEMO_DATA;
}

function saveDemoStore(store: DemoStore) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage errors
  }
}

export function useTripData() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [availabilities, setAvailabilities] = useState<Availability[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [votes, setVotes] = useState<DestinationVote[]>([]);
  const [activityJoins, setActivityJoins] = useState<ActivityJoin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAllFromSupabase = useCallback(async () => {
    if (!supabase) return;
    try {
      const [friendsRes, availRes, destRes, votesRes, joinsRes] = await Promise.all([
        supabase.from('friends').select('*').order('created_at', { ascending: true }),
        supabase.from('availabilities').select('*'),
        supabase.from('destinations').select('*').order('created_at', { ascending: false }),
        supabase.from('destination_votes').select('*'),
        supabase.from('activity_joins').select('*'),
      ]);

      if (friendsRes.error) throw friendsRes.error;
      if (availRes.error) throw availRes.error;
      if (destRes.error) throw destRes.error;
      if (votesRes.error) throw votesRes.error;

      setFriends(friendsRes.data ?? []);
      setAvailabilities(availRes.data ?? []);
      setDestinations(destRes.data ?? []);
      setVotes(votesRes.data ?? []);
      // Gracefully tolerate activity_joins table not yet migrated
      if (!joinsRes.error) {
        setActivityJoins(joinsRes.data ?? []);
      }
      setError(null);
    } catch (err) {
      console.error('Supabase fetch error:', err);
      setError('无法连接 Supabase，请检查 .env.local 配置与建表 SQL 是否已执行。');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      let active = true;
      queueMicrotask(() => {
        if (!active) return;
        const demo = loadDemoStore();
        setFriends(demo.friends);
        setAvailabilities(demo.availabilities);
        setDestinations(demo.destinations);
        setVotes(demo.votes);
        setActivityJoins(demo.activityJoins);
        setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    queueMicrotask(() => {
      void fetchAllFromSupabase();
    });

    const channel = supabase
      .channel('trip-calendar-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friends' }, () => {
        void fetchAllFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'availabilities' }, () => {
        void fetchAllFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'destinations' }, () => {
        void fetchAllFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'destination_votes' }, () => {
        void fetchAllFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'activity_joins' }, () => {
        void fetchAllFromSupabase();
      })
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [fetchAllFromSupabase]);

  const persistDemo = useCallback(
    (
      nextFriends: Friend[],
      nextAvailabilities: Availability[],
      nextDestinations: Destination[],
      nextVotes: DestinationVote[],
      nextJoins: ActivityJoin[]
    ) => {
      saveDemoStore({
        friends: nextFriends,
        availabilities: nextAvailabilities,
        destinations: nextDestinations,
        votes: nextVotes,
        activityJoins: nextJoins,
      });
    },
    []
  );

  // 1. 注册/确保朋友存在
  const ensureFriend = useCallback(
    async (rawName: string): Promise<string> => {
      const name = rawName.trim();
      if (!name) return '';

      const exists = friends.some((f) => f.name === name);
      if (exists) return name;

      const avatar_color = pickAvatarColor(name);

      if (!isSupabaseConfigured || !supabase) {
        const newFriend: Friend = {
          id: `f-${Date.now()}`,
          name,
          avatar_color,
          created_at: new Date().toISOString(),
        };
        const nextFriends = [...friends, newFriend];
        setFriends(nextFriends);
        persistDemo(nextFriends, availabilities, destinations, votes, activityJoins);
        return name;
      }

      const { error: upsertErr } = await supabase
        .from('friends')
        .upsert({ name, avatar_color }, { onConflict: 'name' });

      if (upsertErr) {
        console.error('ensureFriend error:', upsertErr);
        throw upsertErr;
      }
      await fetchAllFromSupabase();
      return name;
    },
    [friends, availabilities, destinations, votes, activityJoins, persistDemo, fetchAllFromSupabase]
  );

  // 2. 批量或单日更新日期状态（status 为 null 表示清除标记）
  const setDatesStatus = useCallback(
    async (friendName: string, dates: string[], status: AvailabilityStatus | null) => {
      if (!friendName || dates.length === 0) return;

      const dateSet = new Set(dates);
      const nowIso = new Date().toISOString();

      const filtered = availabilities.filter(
        (a) => !(a.friend_name === friendName && dateSet.has(a.date))
      );
      const added: Availability[] =
        status === null
          ? []
          : dates.map((date) => ({
              id: `temp-${friendName}-${date}`,
              friend_name: friendName,
              date,
              status,
              updated_at: nowIso,
            }));
      const nextAvail = [...filtered, ...added];
      setAvailabilities(nextAvail);

      if (!isSupabaseConfigured || !supabase) {
        persistDemo(friends, nextAvail, destinations, votes, activityJoins);
        return;
      }

      if (status === null) {
        const { error: delErr } = await supabase
          .from('availabilities')
          .delete()
          .eq('friend_name', friendName)
          .in('date', dates);
        if (delErr) {
          console.error('delete availability error:', delErr);
          await fetchAllFromSupabase();
        }
      } else {
        const rows = dates.map((date) => ({
          friend_name: friendName,
          date,
          status,
          updated_at: nowIso,
        }));
        const { error: upsertErr } = await supabase
          .from('availabilities')
          .upsert(rows, { onConflict: 'friend_name,date' });
        if (upsertErr) {
          console.error('upsert availability error:', upsertErr);
          await fetchAllFromSupabase();
        }
      }
    },
    [friends, availabilities, destinations, votes, activityJoins, persistDemo, fetchAllFromSupabase]
  );

  // 3. 新增目的地卡片（支持多个候选日期段，默认创建者自动投 1 票）
  const addDestination = useCallback(
    async (friendName: string, input: NewDestinationInput) => {
      if (!friendName) return;

      const normalizedSlots = normalizeDestinationSlots({ date_slots: input.date_slots });
      const firstSlot = normalizedSlots[0] ?? null;

      if (!isSupabaseConfigured || !supabase) {
        const newId = `d-${Date.now()}`;
        const newDest: Destination = {
          id: newId,
          title: input.title,
          suggested_days: input.suggested_days,
          budget_rm: input.budget_rm,
          budget_flight: input.budget_flight,
          budget_hotel: input.budget_hotel,
          budget_activities: input.budget_activities,
          recommended_month: input.recommended_month,
          start_date: firstSlot?.start_date ?? null,
          end_date: firstSlot?.end_date ?? null,
          date_slots: normalizedSlots,
          notes: input.notes,
          reference_url: input.reference_url,
          created_by: friendName,
          created_at: new Date().toISOString(),
        };
        const newVote: DestinationVote = {
          id: `v-${Date.now()}`,
          destination_id: newId,
          friend_name: friendName,
          created_at: new Date().toISOString(),
        };
        const nextDests = [newDest, ...destinations];
        const nextVotes = [...votes, newVote];
        setDestinations(nextDests);
        setVotes(nextVotes);
        persistDemo(friends, availabilities, nextDests, nextVotes, activityJoins);
        return;
      }

      const { data: inserted, error: insertErr } = await supabase
        .from('destinations')
        .insert({
          title: input.title,
          suggested_days: input.suggested_days,
          budget_rm: input.budget_rm,
          budget_flight: input.budget_flight,
          budget_hotel: input.budget_hotel,
          budget_activities: input.budget_activities,
          recommended_month: input.recommended_month,
          start_date: firstSlot?.start_date ?? null,
          end_date: firstSlot?.end_date ?? null,
          date_slots: normalizedSlots,
          notes: input.notes,
          reference_url: input.reference_url,
          created_by: friendName,
        })
        .select()
        .single();

      if (insertErr) {
        console.error('addDestination error:', insertErr);
        throw insertErr;
      }

      if (inserted) {
        await supabase.from('destination_votes').upsert(
          { destination_id: inserted.id, friend_name: friendName },
          { onConflict: 'destination_id,friend_name' }
        );
      }
      await fetchAllFromSupabase();
    },
    [friends, availabilities, destinations, votes, activityJoins, persistDemo, fetchAllFromSupabase]
  );

  // 4. 编辑目的地完整信息（群内每个人都可以编辑）
  const updateDestination = useCallback(
    async (destinationId: string, input: NewDestinationInput) => {
      const normalizedSlots = normalizeDestinationSlots({ date_slots: input.date_slots });
      const firstSlot = normalizedSlots[0] ?? null;

      const patch = {
        title: input.title,
        suggested_days: input.suggested_days,
        budget_rm: input.budget_rm,
        budget_flight: input.budget_flight,
        budget_hotel: input.budget_hotel,
        budget_activities: input.budget_activities,
        recommended_month: input.recommended_month,
        start_date: firstSlot?.start_date ?? null,
        end_date: firstSlot?.end_date ?? null,
        date_slots: normalizedSlots,
        notes: input.notes,
        reference_url: input.reference_url,
      };

      const nextDests = destinations.map((d) =>
        d.id === destinationId ? { ...d, ...patch } : d
      );
      setDestinations(nextDests);

      if (!isSupabaseConfigured || !supabase) {
        persistDemo(friends, availabilities, nextDests, votes, activityJoins);
        return;
      }

      const { error: updErr } = await supabase
        .from('destinations')
        .update(patch)
        .eq('id', destinationId);

      if (updErr) {
        console.error('updateDestination error:', updErr);
        await fetchAllFromSupabase();
      }
    },
    [friends, availabilities, destinations, votes, activityJoins, persistDemo, fetchAllFromSupabase]
  );

  // 5. 更新目的地候选日期列表（支持多组候选日期）
  const updateDestinationSlots = useCallback(
    async (destinationId: string, slots: DestinationDateSlot[]) => {
      const normalized = normalizeDestinationSlots({ date_slots: slots });
      const first = normalized[0] ?? null;

      const nextDests = destinations.map((d) =>
        d.id === destinationId
          ? {
              ...d,
              start_date: first?.start_date ?? null,
              end_date: first?.end_date ?? null,
              date_slots: normalized,
            }
          : d
      );
      setDestinations(nextDests);

      if (!isSupabaseConfigured || !supabase) {
        persistDemo(friends, availabilities, nextDests, votes, activityJoins);
        return;
      }

      const { error: updErr } = await supabase
        .from('destinations')
        .update({
          start_date: first?.start_date ?? null,
          end_date: first?.end_date ?? null,
          date_slots: normalized,
        })
        .eq('id', destinationId);

      if (updErr) {
        console.error('updateDestinationSlots error:', updErr);
        await fetchAllFromSupabase();
      }
    },
    [friends, availabilities, destinations, votes, activityJoins, persistDemo, fetchAllFromSupabase]
  );

  // 5. 删除目的地卡片
  const deleteDestination = useCallback(
    async (destinationId: string) => {
      const nextDests = destinations.filter((d) => d.id !== destinationId);
      const nextVotes = votes.filter((v) => v.destination_id !== destinationId);
      const nextJoins = activityJoins.filter((j) => j.destination_id !== destinationId);
      setDestinations(nextDests);
      setVotes(nextVotes);
      setActivityJoins(nextJoins);

      if (!isSupabaseConfigured || !supabase) {
        persistDemo(friends, availabilities, nextDests, nextVotes, nextJoins);
        return;
      }

      const { error: delErr } = await supabase
        .from('destinations')
        .delete()
        .eq('id', destinationId);

      if (delErr) {
        console.error('deleteDestination error:', delErr);
        await fetchAllFromSupabase();
      }
    },
    [friends, availabilities, destinations, votes, activityJoins, persistDemo, fetchAllFromSupabase]
  );

  // 6. 切换「我也想去」投票
  const toggleVote = useCallback(
    async (destinationId: string, friendName: string) => {
      if (!friendName) return;

      const existing = votes.find(
        (v) => v.destination_id === destinationId && v.friend_name === friendName
      );

      const nextVotes: DestinationVote[] = existing
        ? votes.filter((v) => v.id !== existing.id)
        : [
            ...votes,
            {
              id: `temp-v-${Date.now()}`,
              destination_id: destinationId,
              friend_name: friendName,
              created_at: new Date().toISOString(),
            },
          ];
      setVotes(nextVotes);

      if (!isSupabaseConfigured || !supabase) {
        persistDemo(friends, availabilities, destinations, nextVotes, activityJoins);
        return;
      }

      if (existing) {
        const { error: delErr } = await supabase
          .from('destination_votes')
          .delete()
          .eq('destination_id', destinationId)
          .eq('friend_name', friendName);
        if (delErr) {
          console.error('remove vote error:', delErr);
          await fetchAllFromSupabase();
        }
      } else {
        const { error: insErr } = await supabase
          .from('destination_votes')
          .upsert(
            { destination_id: destinationId, friend_name: friendName },
            { onConflict: 'destination_id,friend_name' }
          );
        if (insErr) {
          console.error('add vote error:', insErr);
          await fetchAllFromSupabase();
        }
      }
    },
    [friends, availabilities, destinations, votes, activityJoins, persistDemo, fetchAllFromSupabase]
  );

  // 7. 针对某个活动在指定日期（支持单日或整段候选日期）切换「加入 / 取消加入」
  const setActivityJoinForDates = useCallback(
    async (
      destinationId: string,
      dates: string[],
      friendName: string,
      join: boolean
    ) => {
      if (!friendName || dates.length === 0) return;

      const dateSet = new Set(dates);
      const nowIso = new Date().toISOString();

      const filtered = activityJoins.filter(
        (j) =>
          !(
            j.destination_id === destinationId &&
            j.friend_name === friendName &&
            dateSet.has(j.date)
          )
      );

      const added: ActivityJoin[] = join
        ? dates.map((date) => ({
            id: `temp-j-${destinationId}-${date}-${friendName}`,
            destination_id: destinationId,
            date,
            friend_name: friendName,
            created_at: nowIso,
          }))
        : [];

      const nextJoins = [...filtered, ...added];
      setActivityJoins(nextJoins);

      if (!isSupabaseConfigured || !supabase) {
        persistDemo(friends, availabilities, destinations, votes, nextJoins);
        return;
      }

      if (join) {
        const rows = dates.map((date) => ({
          destination_id: destinationId,
          date,
          friend_name: friendName,
        }));
        const { error: insErr } = await supabase
          .from('activity_joins')
          .upsert(rows, { onConflict: 'destination_id,date,friend_name' });
        if (insErr) {
          console.error('join activity error:', insErr);
          await fetchAllFromSupabase();
        }
      } else {
        const { error: delErr } = await supabase
          .from('activity_joins')
          .delete()
          .eq('destination_id', destinationId)
          .eq('friend_name', friendName)
          .in('date', dates);
        if (delErr) {
          console.error('leave activity error:', delErr);
          await fetchAllFromSupabase();
        }
      }
    },
    [friends, availabilities, destinations, votes, activityJoins, persistDemo, fetchAllFromSupabase]
  );

  // 按票数排序后的目的地列表（附带标准化 slots）
  const destinationsWithVotes: DestinationWithVotes[] = useMemo(() => {
    const votersByDest = new Map<string, string[]>();
    for (const v of votes) {
      const list = votersByDest.get(v.destination_id) ?? [];
      list.push(v.friend_name);
      votersByDest.set(v.destination_id, list);
    }
    return destinations
      .map((d) => {
        const voters = votersByDest.get(d.id) ?? [];
        return {
          ...d,
          voters,
          voteCount: voters.length,
          slots: normalizeDestinationSlots(d),
        };
      })
      .sort((a, b) => {
        if (b.voteCount !== a.voteCount) return b.voteCount - a.voteCount;
        return b.created_at.localeCompare(a.created_at);
      });
  }, [destinations, votes]);

  return {
    friends,
    availabilities,
    destinationsWithVotes,
    activityJoins,
    loading,
    error,
    isLiveSupabase: isSupabaseConfigured,
    ensureFriend,
    setDatesStatus,
    addDestination,
    updateDestination,
    updateDestinationSlots,
    deleteDestination,
    toggleVote,
    setActivityJoinForDates,
  };
}
