'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, MapPin, Info, AlertCircle } from 'lucide-react';
import { useTripData } from '@/hooks/useTripData';
import { computeTopDateRanges } from '@/lib/dateUtils';
import { DestinationWithVotes } from '@/types';
import { Header } from '@/components/Header';
import { SummaryBar } from '@/components/SummaryBar';
import { AvailabilityCalendar } from '@/components/AvailabilityCalendar';
import { DayDetailDrawer } from '@/components/DayDetailDrawer';
import { DestinationsPanel } from '@/components/DestinationsPanel';
import { AddDestinationModal } from '@/components/AddDestinationModal';
import { EntryModal } from '@/components/EntryModal';

const USER_STORAGE_KEY = 'jomtrip_current_friend_name_v1';

export default function HomePage() {
  const {
    friends,
    availabilities,
    destinationsWithVotes,
    activityJoins,
    loading,
    error,
    isLiveSupabase,
    ensureFriend,
    setDatesStatus,
    addDestination,
    updateDestination,
    updateDestinationSlots,
    deleteDestination,
    toggleVote,
    setActivityJoinForDates,
  } = useTripData();

  // Current user persisted in localStorage
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [userChecked, setUserChecked] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);

  // Calendar view state (deterministic initial value for Next.js prerender; defaults to 2026年12月)
  const [viewDate, setViewDate] = useState({ year: 2026, monthIndex: 11 });

  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [rangeMode, setRangeMode] = useState(false);
  const [rangeSelection, setRangeSelection] = useState<string[]>([]);

  // Mobile tab state ('calendar' | 'destinations')
  const [mobileTab, setMobileTab] = useState<'calendar' | 'destinations'>('calendar');
  const [showAddDestModal, setShowAddDestModal] = useState(false);
  const [editingDest, setEditingDest] = useState<DestinationWithVotes | null>(null);

  // Hydrate currentUser from localStorage
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const saved = window.localStorage.getItem(USER_STORAGE_KEY);
        if (saved && saved.trim()) {
          setCurrentUser(saved.trim());
        } else {
          setShowUserModal(true);
        }
      } catch {
        setShowUserModal(true);
      } finally {
        setUserChecked(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectUser = async (name: string) => {
    const confirmed = await ensureFriend(name);
    if (!confirmed) return;
    setCurrentUser(confirmed);
    try {
      window.localStorage.setItem(USER_STORAGE_KEY, confirmed);
    } catch {
      // ignore
    }
    setShowUserModal(false);
  };

  const topRanges = useMemo(
    () => computeTopDateRanges(availabilities, 3),
    [availabilities]
  );

  const topDestination = destinationsWithVotes[0] ?? null;

  const handleJumpToDate = (dateIso: string) => {
    const [y, m] = dateIso.split('-').map(Number);
    setViewDate({ year: y, monthIndex: m - 1 });
    setRangeMode(false);
    setRangeSelection([]);
    setSelectedDay(dateIso);
    setMobileTab('calendar');
  };

  const handleStartRangeFromDate = (dateIso: string) => {
    setSelectedDay(null);
    setRangeMode(true);
    setRangeSelection([dateIso]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f9f8]">
      <Header
        currentUser={currentUser}
        friends={friends}
        isLiveSupabase={isLiveSupabase}
        onOpenUserModal={() => setShowUserModal(true)}
      />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-12 space-y-4">
        {/* Local Demo Banner (only shown before Supabase env vars are configured) */}
        {!isLiveSupabase && (
          <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-2xl bg-amber-50/90 border border-amber-200/70 text-xs text-amber-900">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              当前为<strong>本地预览模式</strong>（数据暂存于本机浏览器）。配置{' '}
              <code className="px-1 py-0.5 rounded bg-amber-100/80 font-mono text-[11px]">
                .env.local
              </code>{' '}
              中的 Supabase 参数并执行建表 SQL 后，将自动开启多人云端实时同步。
            </p>
          </div>
        )}

        {/* Supabase connection error */}
        {error && (
          <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        {/* Top Summary Strip */}
        <SummaryBar
          topRanges={topRanges}
          topDestination={topDestination}
          totalFriends={friends.length}
          onJumpToDate={handleJumpToDate}
          onFocusDestinations={() => setMobileTab('destinations')}
        />

        {/* Mobile Segmented Tab Switcher (hidden on lg desktop where both columns show) */}
        <div className="lg:hidden grid grid-cols-2 p-1 rounded-2xl bg-neutral-200/70">
          <button
            type="button"
            onClick={() => setMobileTab('calendar')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              mobileTab === 'calendar'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <CalendarDays className="w-4 h-4" />
            <span>共享假期日历</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('destinations')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition-all ${
              mobileTab === 'destinations'
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>想去的地方 ({destinationsWithVotes.length})</span>
          </button>
        </div>

        {/* Main Content: 12-col split on desktop, tabbed on mobile */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 h-[460px] rounded-3xl bg-white border border-neutral-200/70 animate-pulse" />
            <div className="lg:col-span-5 h-[460px] rounded-3xl bg-white border border-neutral-200/70 animate-pulse" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Availability Calendar */}
            <div
              className={`lg:col-span-7 ${
                mobileTab === 'calendar' ? 'block' : 'hidden lg:block'
              }`}
            >
              <AvailabilityCalendar
                year={viewDate.year}
                monthIndex={viewDate.monthIndex}
                currentUser={currentUser}
                availabilities={availabilities}
                destinations={destinationsWithVotes}
                totalFriends={friends.length}
                selectedDay={selectedDay}
                rangeMode={rangeMode}
                rangeSelection={rangeSelection}
                onChangeMonth={(y, m) => setViewDate({ year: y, monthIndex: m })}
                onSelectDay={(dateIso) => setSelectedDay(dateIso)}
                onToggleRangeMode={(enabled) => setRangeMode(enabled)}
                onRangeSelectionChange={(dates) => setRangeSelection(dates)}
                onBatchSetStatus={(dates, status) =>
                  currentUser ? setDatesStatus(currentUser, dates, status) : undefined
                }
                onRequireUser={() => setShowUserModal(true)}
              />
            </div>

            {/* Right: Destinations & Budget */}
            <div
              className={`lg:col-span-5 ${
                mobileTab === 'destinations' ? 'block' : 'hidden lg:block'
              }`}
            >
              <DestinationsPanel
                destinations={destinationsWithVotes}
                activityJoins={activityJoins}
                currentUser={currentUser}
                friends={friends}
                onOpenAddModal={() => {
                  setEditingDest(null);
                  setShowAddDestModal(true);
                }}
                onEditDestination={(dest) => {
                  setEditingDest(dest);
                  setShowAddDestModal(true);
                }}
                onToggleVote={(destId) =>
                  currentUser ? toggleVote(destId, currentUser) : undefined
                }
                onUpdateSlots={(destId, slots) =>
                  updateDestinationSlots(destId, slots)
                }
                onJumpToDate={handleJumpToDate}
                onDeleteDestination={(destId) => deleteDestination(destId)}
                onRequireUser={() => setShowUserModal(true)}
              />
            </div>
          </div>
        )}
      </main>

      {/* Day Detail Bottom Sheet / Drawer */}
      <DayDetailDrawer
        dateIso={selectedDay}
        currentUser={currentUser}
        friends={friends}
        availabilities={availabilities}
        destinations={destinationsWithVotes}
        activityJoins={activityJoins}
        onClose={() => setSelectedDay(null)}
        onSetStatus={(dateIso, status) =>
          currentUser ? setDatesStatus(currentUser, [dateIso], status) : undefined
        }
        onSetActivityJoin={(destId, dates, join) =>
          currentUser
            ? setActivityJoinForDates(destId, dates, currentUser, join)
            : undefined
        }
        onStartRangeFromDate={handleStartRangeFromDate}
        onRequireUser={() => setShowUserModal(true)}
      />

      {/* Add / Edit Destination Modal */}
      <AddDestinationModal
        key={editingDest ? `edit-${editingDest.id}` : 'create-new'}
        open={showAddDestModal}
        initialDestination={editingDest}
        onClose={() => {
          setShowAddDestModal(false);
          setEditingDest(null);
        }}
        onSubmit={(input) => {
          if (editingDest) {
            return updateDestination(editingDest.id, input);
          }
          return currentUser ? addDestination(currentUser, input) : undefined;
        }}
      />

      {/* Entry / Switch Friend Modal */}
      {userChecked && showUserModal && (
        <EntryModal
          friends={friends}
          currentUser={currentUser}
          canClose={Boolean(currentUser)}
          onSelectUser={handleSelectUser}
          onClose={() => setShowUserModal(false)}
        />
      )}
    </div>
  );
}
