'use client';

import React, { useMemo } from 'react';
import {
  X,
  Check,
  HelpCircle,
  XCircle,
  Eraser,
  CalendarRange,
  Sparkles,
  MapPin,
  UserPlus,
  UserCheck,
} from 'lucide-react';
import {
  ActivityJoin,
  Availability,
  AvailabilityStatus,
  DestinationDateSlot,
  DestinationWithVotes,
  Friend,
} from '@/types';
import { HOLIDAY_MAP } from '@/data/malaysiaHolidays';
import {
  expandDateRange,
  formatFullDateZh,
  formatRM,
  formatShortDate,
} from '@/lib/dateUtils';

interface DayDetailDrawerProps {
  dateIso: string | null;
  currentUser: string | null;
  friends: Friend[];
  availabilities: Availability[];
  destinations: DestinationWithVotes[];
  activityJoins: ActivityJoin[];
  onClose: () => void;
  onSetStatus: (dateIso: string, status: AvailabilityStatus | null) => Promise<void> | void;
  onSetActivityJoin: (
    destinationId: string,
    dates: string[],
    join: boolean
  ) => Promise<void> | void;
  onStartRangeFromDate: (dateIso: string) => void;
  onRequireUser: () => void;
}

export function DayDetailDrawer({
  dateIso,
  currentUser,
  friends,
  availabilities,
  destinations,
  activityJoins,
  onClose,
  onSetStatus,
  onSetActivityJoin,
  onStartRangeFromDate,
  onRequireUser,
}: DayDetailDrawerProps) {
  const friendColorMap = useMemo(
    () => new Map(friends.map((f) => [f.name, f.avatar_color])),
    [friends]
  );

  // Find all destinations/activities that have a slot covering dateIso
  const dayActivities = useMemo(() => {
    if (!dateIso) return [];
    const results: { dest: DestinationWithVotes; slot: DestinationDateSlot }[] = [];
    for (const dest of destinations) {
      const matchingSlot = dest.slots.find(
        (s) => dateIso >= s.start_date && dateIso <= s.end_date
      );
      if (matchingSlot) {
        results.push({ dest, slot: matchingSlot });
      }
    }
    return results;
  }, [dateIso, destinations]);

  const dayBreakdown = useMemo(() => {
    if (!dateIso) {
      return {
        available: [],
        maybe: [],
        unavailable: [],
        myStatus: null as AvailabilityStatus | null,
      };
    }
    const available: string[] = [];
    const maybe: string[] = [];
    const unavailable: string[] = [];
    let myStatus: AvailabilityStatus | null = null;

    for (const item of availabilities) {
      if (item.date !== dateIso) continue;
      if (item.status === 'available') available.push(item.friend_name);
      else if (item.status === 'maybe') maybe.push(item.friend_name);
      else if (item.status === 'unavailable') unavailable.push(item.friend_name);

      if (currentUser && item.friend_name === currentUser) {
        myStatus = item.status;
      }
    }
    return { available, maybe, unavailable, myStatus };
  }, [dateIso, availabilities, currentUser]);

  if (!dateIso) return null;

  const holiday = HOLIDAY_MAP[dateIso];

  const handleMark = (status: AvailabilityStatus | null) => {
    if (!currentUser) {
      onRequireUser();
      return;
    }
    onSetStatus(dateIso, status);
  };

  const handleToggleActivityJoin = (
    destId: string,
    dates: string[],
    join: boolean
  ) => {
    if (!currentUser) {
      onRequireUser();
      return;
    }
    onSetActivityJoin(destId, dates, join);
  };

  const renderFriendChips = (names: string[], emptyText: string) => {
    if (names.length === 0) {
      return <span className="text-xs text-neutral-400">{emptyText}</span>;
    }
    return (
      <div className="flex flex-wrap gap-1.5">
        {names.map((name) => (
          <span
            key={name}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
              name === currentUser
                ? 'bg-neutral-900 text-white border-neutral-900'
                : 'bg-neutral-50 text-neutral-800 border-neutral-200/80'
            }`}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                backgroundColor:
                  name === currentUser ? '#34D399' : friendColorMap.get(name) ?? '#059669',
              }}
            />
            <span>{name}</span>
          </span>
        ))}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center bg-neutral-950/30 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-drawer-title"
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl border border-neutral-200/80 shadow-xl p-5 sm:p-6 animate-slide-up max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="w-10 h-1 rounded-full bg-neutral-200 mx-auto mb-4 sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3
              id="day-drawer-title"
              className="text-base sm:text-lg font-bold tracking-tight text-neutral-900 tabular-nums"
            >
              {formatFullDateZh(dateIso)}
            </h3>
            {holiday && (
              <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-100 text-xs text-rose-700">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="font-semibold">{holiday.nameZh}</span>
                <span className="text-rose-500/80">· {holiday.nameEn}</span>
              </div>
            )}
            {holiday?.note && (
              <p className="text-[11px] text-neutral-400 mt-1">{holiday.note}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 transition-colors shrink-0"
            aria-label="关闭"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Optional Joinable Activities on this day */}
        {dayActivities.length > 0 && (
          <div className="mb-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
                <MapPin className="w-3.5 h-3.5" />
                <span>当天活动 / 地点（可选加入）</span>
              </div>
              {dayActivities.length > 1 && (
                <span className="text-[11px] text-neutral-400">
                  共 {dayActivities.length} 个活动可分别勾选
                </span>
              )}
            </div>

            {dayActivities.map(({ dest, slot }) => {
              const slotDates = expandDateRange(slot.start_date, slot.end_date);
              const isMultiDay = slotDates.length > 1;
              const rangeStr = isMultiDay
                ? `${formatShortDate(slot.start_date)} – ${formatShortDate(slot.end_date)} (${slotDates.length}天)`
                : formatShortDate(slot.start_date);

              // Friends who joined this specific activity on THIS dateIso
              const joinedToday = activityJoins
                .filter((j) => j.destination_id === dest.id && j.date === dateIso)
                .map((j) => j.friend_name);

              const hasJoinedToday = Boolean(
                currentUser && joinedToday.includes(currentUser)
              );

              // Check if currentUser joined ALL days of this slot
              const hasJoinedAllSlotDays = Boolean(
                currentUser &&
                  slotDates.every((d) =>
                    activityJoins.some(
                      (j) =>
                        j.destination_id === dest.id &&
                        j.date === d &&
                        j.friend_name === currentUser
                    )
                  )
              );

              return (
                <div
                  key={`${dest.id}-${slot.id}`}
                  className={`p-3.5 rounded-2xl border transition-all ${
                    hasJoinedToday
                      ? 'bg-indigo-50/90 border-indigo-300'
                      : 'bg-indigo-50/40 border-indigo-200/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-neutral-900">
                        {dest.title}
                      </div>
                      <div className="text-[11px] text-indigo-700/85 tabular-nums mt-0.5">
                        {rangeStr} · 人均约 {formatRM(dest.budget_rm)}
                      </div>
                    </div>

                    {/* Optional Join / Leave button for this activity on this day */}
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleActivityJoin(dest.id, [dateIso], !hasJoinedToday)
                      }
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all active:scale-95 shrink-0 ${
                        hasJoinedToday
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-white text-indigo-700 border-indigo-200 hover:bg-indigo-50'
                      }`}
                    >
                      {hasJoinedToday ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>已加入</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>加入活动</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Multi-day quick action: join/leave whole slot in 1 tap */}
                  {isMultiDay && (
                    <div className="mt-2 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          handleToggleActivityJoin(
                            dest.id,
                            slotDates,
                            !hasJoinedAllSlotDays
                          )
                        }
                        className="text-[11px] font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
                      >
                        {hasJoinedAllSlotDays
                          ? `取消加入整个时段 (${slotDates.length}天)`
                          : `一键加入整个时段 (${slotDates.length}天)`}
                      </button>
                    </div>
                  )}

                  {/* Who joined this activity on this date */}
                  <div className="mt-2.5 pt-2 border-t border-indigo-200/50">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] font-medium text-indigo-900/70 tabular-nums">
                        当天加入 ({joinedToday.length})：
                      </span>
                      {joinedToday.length === 0 ? (
                        <span className="text-[11px] text-neutral-400">
                          暂无人加入，点右上角可选加入
                        </span>
                      ) : (
                        joinedToday.map((name) => (
                          <span
                            key={name}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-indigo-200/70 text-[11px] font-medium text-neutral-800"
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{
                                backgroundColor:
                                  friendColorMap.get(name) ?? '#4F46E5',
                              }}
                            />
                            {name}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Current User General Day Availability */}
        <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200/70 mb-5">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-neutral-700">
              {currentUser ? `${currentUser} 当天有没有空` : '标记我当天有没有空'}
            </span>
            <button
              type="button"
              onClick={() => onStartRangeFromDate(dateIso)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 hover:text-emerald-800"
            >
              <CalendarRange className="w-3.5 h-3.5" />
              <span>从这天连选多天</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleMark('available')}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all active:scale-[0.98] border ${
                dayBreakdown.myStatus === 'available'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-white text-neutral-700 border-neutral-200 hover:border-emerald-300 hover:bg-emerald-50/60'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>可以 Join</span>
            </button>

            <button
              type="button"
              onClick={() => handleMark('maybe')}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all active:scale-[0.98] border ${
                dayBreakdown.myStatus === 'maybe'
                  ? 'bg-amber-400 text-amber-950 border-amber-400 shadow-xs'
                  : 'bg-white text-neutral-700 border-neutral-200 hover:border-amber-300 hover:bg-amber-50/60'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>待定</span>
            </button>

            <button
              type="button"
              onClick={() => handleMark('unavailable')}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all active:scale-[0.98] border ${
                dayBreakdown.myStatus === 'unavailable'
                  ? 'bg-neutral-700 text-white border-neutral-700 shadow-xs'
                  : 'bg-white text-neutral-700 border-neutral-200 hover:border-neutral-300 hover:bg-neutral-100'
              }`}
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>不行</span>
            </button>
          </div>

          {dayBreakdown.myStatus && (
            <button
              type="button"
              onClick={() => handleMark(null)}
              className="mt-2 w-full inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium text-neutral-400 hover:text-neutral-700 transition-colors"
            >
              <Eraser className="w-3 h-3" />
              <span>清除我这一天的标记</span>
            </button>
          )}
        </div>

        {/* Friend Status Lists */}
        <div className="space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span className="text-xs font-semibold text-neutral-800">
                可以 Join
              </span>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md tabular-nums">
                {dayBreakdown.available.length}
              </span>
            </div>
            {renderFriendChips(dayBreakdown.available, '还没有人标记「可以 Join」')}
          </div>

          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className="text-xs font-semibold text-neutral-800">待定</span>
              <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded-md tabular-nums">
                {dayBreakdown.maybe.length}
              </span>
            </div>
            {renderFriendChips(dayBreakdown.maybe, '暂无')}
          </div>

          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-neutral-400" />
              <span className="text-xs font-semibold text-neutral-800">不行</span>
              <span className="text-xs font-semibold text-neutral-600 bg-neutral-100 px-1.5 py-0.5 rounded-md tabular-nums">
                {dayBreakdown.unavailable.length}
              </span>
            </div>
            {renderFriendChips(dayBreakdown.unavailable, '暂无')}
          </div>
        </div>
      </div>
    </div>
  );
}
