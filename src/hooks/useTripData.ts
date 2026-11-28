'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Availability,
  AvailabilityStatus,
  Destination,
  DestinationVote,
  DestinationWithVotes,
  Friend,
} from '@/types';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { INITIAL_DEMO_DATA, DemoStore } from '@/lib/demoData';
import { pickAvatarColor } from '@/lib/dateUtils';

const DEMO_STORAGE_KEY = 'trip_calendar_demo_store_v1';

export interface NewDestinationInput {
  title: string;
  suggested_days: number;
  budget_rm: number;
  budget_flight: number | null;
  budget_hotel: number | null;
  budget_activities: number | null;
  recommended_month: string | null;
  start_date: string | null;
  end_date: string | null;
  notes: string | null;
  reference_url: string | null;
}

function loadDemoStore(): DemoStore {
  if (typeof window === 'undefined') return INITIAL_DEMO_DATA;
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as DemoStore;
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAllFromSupabase = useCallback(async () => {
    if (!supabase) return;
    try {
      const [friendsRes, availRes, destRes, votesRes] = await Promise.all([
        supabase.from('friends').select('*').order('created_at', { ascending: true }),
        supabase.from('availabilities').select('*'),
        supabase.from('destinations').select('*').order('created_at', { ascending: false }),
        supabase.from('destination_votes').select('*'),
      ]);

      if (friendsRes.error) throw friendsRes.error;
      if (availRes.error) throw availRes.error;
      if (destRes.error) throw destRes.error;
      if (votesRes.error) throw votesRes.error;

      setFriends(friendsRes.data ?? []);
      setAvailabilities(availRes.data ?? []);
      setDestinations(destRes.data ?? []);
      setVotes(votesRes.data ?? []);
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
        setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    queueMicrotask(() => {
      void fetchAllFromSupabase();
    });

    // 开启 Supabase Realtime 订阅，多人同时操作实时刷新
    const channel = supabase
      .channel('trip-calendar-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friends' }, () => {
        fetchAllFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'availabilities' }, () => {
        fetchAllFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'destinations' }, () => {
        fetchAllFromSupabase();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'destination_votes' }, () => {
        fetchAllFromSupabase();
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
      nextVotes: DestinationVote[]
    ) => {
      saveDemoStore({
        friends: nextFriends,
        availabilities: nextAvailabilities,
        destinations: nextDestinations,
        votes: nextVotes,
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
        persistDemo(nextFriends, availabilities, destinations, votes);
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
    [friends, availabilities, destinations, votes, persistDemo, fetchAllFromSupabase]
  );

  // 2. 批量或单日更新日期状态（status 为 null 表示清除标记）
  const setDatesStatus = useCallback(
    async (friendName: string, dates: string[], status: AvailabilityStatus | null) => {
      if (!friendName || dates.length === 0) return;

      const dateSet = new Set(dates);
      const nowIso = new Date().toISOString();

      // 乐观更新本地 UI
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
        persistDemo(friends, nextAvail, destinations, votes);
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
    [friends, availabilities, destinations, votes, persistDemo, fetchAllFromSupabase]
  );

  // 3. 新增目的地卡片（默认创建者自动投 1 票）
  const addDestination = useCallback(
    async (friendName: string, input: NewDestinationInput) => {
      if (!friendName) return;

      if (!isSupabaseConfigured || !supabase) {
        const newId = `d-${Date.now()}`;
        const newDest: Destination = {
          id: newId,
          ...input,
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
        persistDemo(friends, availabilities, nextDests, nextVotes);
        return;
      }

      const { data: inserted, error: insertErr } = await supabase
        .from('destinations')
        .insert({
          ...input,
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
    [friends, availabilities, destinations, votes, persistDemo, fetchAllFromSupabase]
  );

  // 4. 更新目的地计划日期（可随时给已创建的目的地加上或修改日期）
  const updateDestinationDates = useCallback(
    async (
      destinationId: string,
      startDate: string | null,
      endDate: string | null
    ) => {
      const normalizedStart = startDate || null;
      const normalizedEnd =
        normalizedStart && endDate
          ? endDate >= normalizedStart
            ? endDate
            : normalizedStart
          : normalizedStart;

      const nextDests = destinations.map((d) =>
        d.id === destinationId
          ? { ...d, start_date: normalizedStart, end_date: normalizedEnd }
          : d
      );
      setDestinations(nextDests);

      if (!isSupabaseConfigured || !supabase) {
        persistDemo(friends, availabilities, nextDests, votes);
        return;
      }

      const { error: updErr } = await supabase
        .from('destinations')
        .update({ start_date: normalizedStart, end_date: normalizedEnd })
        .eq('id', destinationId);

      if (updErr) {
        console.error('updateDestinationDates error:', updErr);
        await fetchAllFromSupabase();
      }
    },
    [friends, availabilities, destinations, votes, persistDemo, fetchAllFromSupabase]
  );

  // 5. 删除目的地卡片
  const deleteDestination = useCallback(
    async (destinationId: string) => {
      const nextDests = destinations.filter((d) => d.id !== destinationId);
      const nextVotes = votes.filter((v) => v.destination_id !== destinationId);
      setDestinations(nextDests);
      setVotes(nextVotes);

      if (!isSupabaseConfigured || !supabase) {
        persistDemo(friends, availabilities, nextDests, nextVotes);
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
    [friends, availabilities, destinations, votes, persistDemo, fetchAllFromSupabase]
  );

  // 6. 切换「我也想去」投票
  const toggleVote = useCallback(
    async (destinationId: string, friendName: string) => {
      if (!friendName) return;

      const existing = votes.find(
        (v) => v.destination_id === destinationId && v.friend_name === friendName
      );

      let nextVotes: DestinationVote[];
      if (existing) {
        nextVotes = votes.filter((v) => v.id !== existing.id);
      } else {
        nextVotes = [
          ...votes,
          {
            id: `temp-v-${Date.now()}`,
            destination_id: destinationId,
            friend_name: friendName,
            created_at: new Date().toISOString(),
          },
        ];
      }
      setVotes(nextVotes);

      if (!isSupabaseConfigured || !supabase) {
        persistDemo(friends, availabilities, destinations, nextVotes);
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
    [friends, availabilities, destinations, votes, persistDemo, fetchAllFromSupabase]
  );

  // 按票数排序后的目的地列表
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
    loading,
    error,
    isLiveSupabase: isSupabaseConfigured,
    ensureFriend,
    setDatesStatus,
    addDestination,
    updateDestinationDates,
    deleteDestination,
    toggleVote,
  };
}
