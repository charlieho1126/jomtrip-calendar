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
  Heart,
} from 'lucide-react';
import {
  Availability,
  AvailabilityStatus,
  DestinationWithVotes,
  Friend,
} from '@/types';
import { HOLIDAY_MAP } from '@/data/malaysiaHolidays';
import { formatFullDateZh, formatRM, formatShortDate } from '@/lib/dateUtils';

interface DayDetailDrawerProps {
  dateIso: string | null;
  currentUser: string | null;
  friends: Friend[];
  availabilities: Availability[];
  destinations: DestinationWithVotes[];
  onClose: () => void;
  onSetStatus: (dateIso: string, status: AvailabilityStatus | null) => Promise<void> | void;
  onToggleVote: (destinationId: string) => Promise<void> | void;
  onStartRangeFromDate: (dateIso: string) => void;
  onRequireUser: () => void;
}

export function DayDetailDrawer({
  dateIso,
  currentUser,
  friends,
  availabilities,
  destinations,
  onClose,
  onSetStatus,
  onToggleVote,
  onStartRangeFromDate,
  onRequireUser,
}: DayDetailDrawerProps) {
  const friendColorMap = useMemo(
    () => new Map(friends.map((f) => [f.name, f.avatar_color])),
    [friends]
  );

  const dayDestinations = useMemo(() => {
    if (!dateIso) return [];
    return destinations.filter((dest) => {
      if (!dest.start_date) return false;
      const end =
        dest.end_date && dest.end_date >= dest.start_date
          ? dest.end_date
          : dest.start_date;
      return dateIso >= dest.start_date && dateIso <= end;
    });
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

  const handleVote = (destId: string) => {
    if (!currentUser) {
      onRequireUser();
      return;
    }
    onToggleVote(destId);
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

        {/* Scheduled Destinations / Activities on this day */}
        {dayDestinations.length > 0 && (
          <div className="mb-4 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
              <MapPin className="w-3.5 h-3.5" />
              <span>当天计划地点 / 活动</span>
            </div>
            {dayDestinations.map((dest) => {
              const hasVoted = Boolean(currentUser && dest.voters.includes(currentUser));
              const rangeStr =
                dest.start_date && dest.end_date && dest.end_date !== dest.start_date
                  ? `${formatShortDate(dest.start_date)} – ${formatShortDate(dest.end_date)}`
                  : dest.start_date
                  ? formatShortDate(dest.start_date)
                  : '';
              return (
                <div
                  key={dest.id}
                  className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-200/70 flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-neutral-900 truncate">
                      {dest.title}
                    </div>
                    <div className="text-[11px] text-indigo-700/80 tabular-nums mt-0.5">
                      {rangeStr} · 人均约 {formatRM(dest.budget_rm)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleVote(dest.id)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-all shrink-0 ${
                      hasVoted
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-neutral-700 border-indigo-200 hover:border-emerald-300'
                    }`}
                  >
                    <Heart
                      className={`w-3 h-3 ${hasVoted ? 'fill-white text-white' : ''}`}
                    />
                    <span className="tabular-nums">{dest.voteCount}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Current User Quick Action */}
        <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200/70 mb-5">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-neutral-700">
              {currentUser ? `${currentUser} 的状态` : '标记我的状态'}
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
          {/* 可以 Join */}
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

          {/* 待定 */}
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

          {/* 不行 */}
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
