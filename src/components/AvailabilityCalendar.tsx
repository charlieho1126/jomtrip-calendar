'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CalendarRange,
  Check,
  HelpCircle,
  XCircle,
  Eraser,
  X,
  Sparkles,
} from 'lucide-react';
import { Availability, AvailabilityStatus } from '@/types';
import { HOLIDAY_MAP, getMonthHolidays } from '@/data/malaysiaHolidays';
import {
  expandDateRange,
  formatShortDate,
  getMonthGrid,
  getTodayISO,
} from '@/lib/dateUtils';

interface AvailabilityCalendarProps {
  year: number;
  monthIndex: number; // 0-11
  currentUser: string | null;
  availabilities: Availability[];
  totalFriends: number;
  selectedDay: string | null;
  rangeMode: boolean;
  rangeSelection: string[];
  onChangeMonth: (year: number, monthIndex: number) => void;
  onSelectDay: (dateIso: string) => void;
  onToggleRangeMode: (enabled: boolean) => void;
  onRangeSelectionChange: (dates: string[]) => void;
  onBatchSetStatus: (dates: string[], status: AvailabilityStatus | null) => Promise<void> | void;
  onRequireUser: () => void;
}

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];

export function AvailabilityCalendar({
  year,
  monthIndex,
  currentUser,
  availabilities,
  totalFriends,
  selectedDay,
  rangeMode,
  rangeSelection,
  onChangeMonth,
  onSelectDay,
  onToggleRangeMode,
  onRangeSelectionChange,
  onBatchSetStatus,
  onRequireUser,
}: AvailabilityCalendarProps) {
  const [rangeAnchor, setRangeAnchor] = useState<string | null>(null);
  const [savingBatch, setSavingBatch] = useState(false);
  const [todayIso, setTodayIso] = useState('');

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) setTodayIso(getTodayISO());
    });
    return () => {
      active = false;
    };
  }, []);
  const gridCells = useMemo(() => getMonthGrid(year, monthIndex), [year, monthIndex]);
  const monthHolidays = useMemo(() => getMonthHolidays(year, monthIndex), [year, monthIndex]);

  // Precompute stats per date
  const dateStats = useMemo(() => {
    const map = new Map<
      string,
      {
        available: number;
        maybe: number;
        unavailable: number;
        myStatus?: AvailabilityStatus;
      }
    >();

    for (const item of availabilities) {
      let entry = map.get(item.date);
      if (!entry) {
        entry = { available: 0, maybe: 0, unavailable: 0 };
        map.set(item.date, entry);
      }
      if (item.status === 'available') entry.available++;
      else if (item.status === 'maybe') entry.maybe++;
      else if (item.status === 'unavailable') entry.unavailable++;

      if (currentUser && item.friend_name === currentUser) {
        entry.myStatus = item.status;
      }
    }
    return map;
  }, [availabilities, currentUser]);

  // Max available count across all dates for normalized heatmap intensity
  const maxAvailableCount = useMemo(() => {
    let max = 0;
    dateStats.forEach((v) => {
      if (v.available > max) max = v.available;
    });
    return Math.max(max, Math.min(totalFriends, 4), 1);
  }, [dateStats, totalFriends]);

  const selectedSet = useMemo(() => new Set(rangeSelection), [rangeSelection]);

  const handlePrevMonth = () => {
    if (monthIndex === 0) onChangeMonth(year - 1, 11);
    else onChangeMonth(year, monthIndex - 1);
  };

  const handleNextMonth = () => {
    if (monthIndex === 11) onChangeMonth(year + 1, 0);
    else onChangeMonth(year, monthIndex + 1);
  };

  const handleCellClick = (dateIso: string) => {
    if (!rangeMode) {
      onSelectDay(dateIso);
      return;
    }

    if (!currentUser) {
      onRequireUser();
      return;
    }

    // In range mode: first click sets anchor, second click expands range;
    // clicking again starts a new anchor.
    const effectiveAnchor =
      rangeAnchor ?? (rangeSelection.length === 1 ? rangeSelection[0] : null);

    if (!effectiveAnchor || rangeSelection.length > 1) {
      setRangeAnchor(dateIso);
      onRangeSelectionChange([dateIso]);
    } else if (effectiveAnchor === dateIso) {
      setRangeAnchor(null);
      onRangeSelectionChange([]);
    } else {
      const expanded = expandDateRange(effectiveAnchor, dateIso);
      setRangeAnchor(null);
      onRangeSelectionChange(expanded);
    }
  };

  const handleApplyBatch = async (status: AvailabilityStatus | null) => {
    if (!currentUser) {
      onRequireUser();
      return;
    }
    if (rangeSelection.length === 0 || savingBatch) return;
    setSavingBatch(true);
    try {
      await onBatchSetStatus(rangeSelection, status);
      setRangeAnchor(null);
      onRangeSelectionChange([]);
      onToggleRangeMode(false);
    } finally {
      setSavingBatch(false);
    }
  };

  const getHeatmapStyle = (availableCount: number): string => {
    if (availableCount <= 0) {
      return 'bg-white hover:bg-neutral-50 text-neutral-900 border-neutral-200/70';
    }
    const ratio = availableCount / maxAvailableCount;
    if (ratio >= 0.85) {
      return 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600';
    }
    if (ratio >= 0.6) {
      return 'bg-emerald-400/85 hover:bg-emerald-400 text-emerald-950 border-emerald-400';
    }
    if (ratio >= 0.35) {
      return 'bg-emerald-200/85 hover:bg-emerald-200 text-emerald-950 border-emerald-300/70';
    }
    return 'bg-emerald-50 hover:bg-emerald-100/80 text-emerald-900 border-emerald-200/70';
  };

  const sortedRange = useMemo(() => [...rangeSelection].sort(), [rangeSelection]);

  return (
    <div className="bg-white rounded-3xl border border-neutral-200/80 shadow-2xs overflow-hidden">
      {/* Calendar Header */}
      <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-neutral-100">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              id="prev-month-btn"
              type="button"
              onClick={handlePrevMonth}
              className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-600 hover:bg-neutral-100 active:scale-95 transition-all"
              aria-label="上个月"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-neutral-900 tabular-nums min-w-[108px] text-center">
              {year}年 {monthIndex + 1}月
            </h2>
            <button
              id="next-month-btn"
              type="button"
              onClick={handleNextMonth}
              className="w-8 h-8 rounded-full flex items-center justify-center text-neutral-600 hover:bg-neutral-100 active:scale-95 transition-all"
              aria-label="下个月"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              id="toggle-range-mode-btn"
              type="button"
              onClick={() => {
                const next = !rangeMode;
                onToggleRangeMode(next);
                if (!next) {
                  setRangeAnchor(null);
                  onRangeSelectionChange([]);
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
                rangeMode
                  ? 'bg-neutral-900 text-white border-neutral-900 shadow-xs'
                  : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-neutral-300 hover:bg-neutral-100'
              }`}
            >
              <CalendarRange className="w-3.5 h-3.5" />
              <span>{rangeMode ? '退出连选' : '连选多天'}</span>
            </button>
          </div>
        </div>

        {/* Range mode helper hint OR legend */}
        {rangeMode ? (
          <div className="mt-2.5 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-neutral-900 text-white text-xs animate-fade-in">
            <span>
              {rangeSelection.length === 0
                ? '点击起始日期，再点结束日期即可连选多天'
                : rangeSelection.length === 1
                ? `已选 ${formatShortDate(rangeSelection[0])}，再点另一天连选区间，或直接下方标记`
                : `已连选 ${rangeSelection.length} 天（${formatShortDate(sortedRange[0])} – ${formatShortDate(sortedRange[sortedRange.length - 1])}）`}
            </span>
            {rangeSelection.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setRangeAnchor(null);
                  onRangeSelectionChange([]);
                }}
                className="text-neutral-300 hover:text-white underline shrink-0"
              >
                重选
              </button>
            )}
          </div>
        ) : (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                可以 Join
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                待定
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-neutral-400" />
                不行
              </span>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-neutral-400">
              <span>热力</span>
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-50 border border-emerald-200" />
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-200" />
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-400" />
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" />
            </div>
          </div>
        )}
      </div>

      {/* Weekday Header */}
      <div className="grid grid-cols-7 px-2.5 sm:px-4 pt-3 pb-1.5">
        {WEEKDAYS.map((day, idx) => (
          <div
            key={day}
            className={`text-center text-[11px] font-semibold ${
              idx >= 5 ? 'text-rose-500/80' : 'text-neutral-400'
            }`}
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5 px-2.5 sm:px-4 pb-4">
        {gridCells.map((dateIso, idx) => {
          if (!dateIso) {
            return <div key={`empty-${idx}`} className="h-[62px] sm:h-[70px]" />;
          }

          const dayNum = Number(dateIso.slice(8, 10));
          const stats = dateStats.get(dateIso);
          const availCount = stats?.available ?? 0;
          const myStatus = stats?.myStatus;
          const holiday = HOLIDAY_MAP[dateIso];
          const isToday = dateIso === todayIso;
          const isSelected = !rangeMode && selectedDay === dateIso;
          const isInRange = rangeMode && selectedSet.has(dateIso);
          const isPeakHeat =
            availCount > 0 && availCount / maxAvailableCount >= 0.85;
          const isWeekend = idx % 7 >= 5;

          const heatmapClass = getHeatmapStyle(availCount);

          return (
            <button
              key={dateIso}
              type="button"
              onClick={() => handleCellClick(dateIso)}
              className={`relative h-[62px] sm:h-[70px] rounded-xl border p-1 sm:p-1.5 flex flex-col items-center justify-between transition-all active:scale-[0.96] select-none ${heatmapClass} ${
                isInRange
                  ? 'ring-2 ring-neutral-900 ring-offset-1 z-10'
                  : isSelected
                  ? 'ring-2 ring-emerald-600 ring-offset-1 z-10'
                  : ''
              }`}
            >
              {/* Top row: Day number + My status dot */}
              <div className="w-full flex items-center justify-between px-0.5">
                <span
                  className={`text-xs sm:text-[13px] font-semibold tabular-nums leading-none ${
                    isToday
                      ? isPeakHeat
                        ? 'underline decoration-2 underline-offset-2'
                        : 'text-emerald-700 underline decoration-2 underline-offset-2'
                      : isWeekend && availCount === 0
                      ? 'text-rose-500'
                      : ''
                  }`}
                >
                  {dayNum}
                </span>

                {/* Current user's own status dot */}
                {myStatus && (
                  <span
                    title={
                      myStatus === 'available'
                        ? '我：可以 Join'
                        : myStatus === 'maybe'
                        ? '我：待定'
                        : '我：不行'
                    }
                    className={`w-2 h-2 rounded-full shrink-0 ring-1 ${
                      myStatus === 'available'
                        ? isPeakHeat
                          ? 'bg-white ring-emerald-700'
                          : 'bg-emerald-600 ring-white'
                        : myStatus === 'maybe'
                        ? 'bg-amber-400 ring-white'
                        : 'bg-neutral-400 ring-white'
                    }`}
                  />
                )}
              </div>

              {/* Middle: Malaysia Public Holiday short label */}
              <div className="w-full flex justify-center min-h-[14px]">
                {holiday && (
                  <span
                    className={`text-[9px] sm:text-[10px] font-medium px-1 rounded truncate max-w-full leading-tight ${
                      isPeakHeat
                        ? 'bg-white/20 text-white'
                        : 'bg-rose-50 text-rose-600'
                    }`}
                  >
                    {holiday.shortLabel}
                  </span>
                )}
              </div>

              {/* Bottom: Available friend count */}
              <div className="h-[14px] flex items-center justify-center">
                {availCount > 0 ? (
                  <span
                    className={`text-[10px] sm:text-[11px] font-bold tabular-nums leading-none ${
                      isPeakHeat ? 'text-white' : 'text-emerald-800'
                    }`}
                  >
                    {availCount}人
                  </span>
                ) : (
                  <span className="text-[10px] text-transparent select-none">0</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Batch Action Bar when in Range Mode with dates selected */}
      {rangeMode && rangeSelection.length > 0 && (
        <div className="px-4 py-3 bg-neutral-50 border-t border-neutral-200/80 animate-slide-up">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-xs font-semibold text-neutral-800 tabular-nums">
              批量标记 {rangeSelection.length} 天：
              {sortedRange.length === 1
                ? formatShortDate(sortedRange[0])
                : `${formatShortDate(sortedRange[0])} – ${formatShortDate(sortedRange[sortedRange.length - 1])}`}
            </span>
            <button
              type="button"
              onClick={() => {
                setRangeAnchor(null);
                onRangeSelectionChange([]);
              }}
              className="p-1 rounded-full text-neutral-400 hover:text-neutral-700"
              aria-label="取消选择"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              disabled={savingBatch}
              onClick={() => handleApplyBatch('available')}
              className="flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 active:scale-[0.98] transition-all"
            >
              <Check className="w-3.5 h-3.5" />
              <span>可以</span>
            </button>
            <button
              type="button"
              disabled={savingBatch}
              onClick={() => handleApplyBatch('maybe')}
              className="flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl bg-amber-400 text-amber-950 text-xs font-semibold hover:bg-amber-500 active:scale-[0.98] transition-all"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>待定</span>
            </button>
            <button
              type="button"
              disabled={savingBatch}
              onClick={() => handleApplyBatch('unavailable')}
              className="flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl bg-neutral-200 text-neutral-700 text-xs font-semibold hover:bg-neutral-300 active:scale-[0.98] transition-all"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>不行</span>
            </button>
            <button
              type="button"
              disabled={savingBatch}
              onClick={() => handleApplyBatch(null)}
              className="flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl bg-white border border-neutral-200 text-neutral-600 text-xs font-medium hover:bg-neutral-100 active:scale-[0.98] transition-all"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>清除</span>
            </button>
          </div>
        </div>
      )}

      {/* Monthly Malaysia Public Holidays Strip */}
      {monthHolidays.length > 0 && (
        <div className="px-4 sm:px-5 py-3 bg-rose-50/40 border-t border-rose-100/80">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-700 mb-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>本月马来西亚公共假期（方便拼长周末）</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {monthHolidays.map((h) => (
              <button
                key={h.date}
                type="button"
                onClick={() => {
                  if (!rangeMode) onSelectDay(h.date);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-rose-200/70 text-[11px] text-neutral-800 hover:border-rose-300 transition-colors"
              >
                <span className="font-semibold text-rose-600 tabular-nums">
                  {formatShortDate(h.date)}
                </span>
                <span className="font-medium">{h.nameZh}</span>
                {h.scope === 'regional' && (
                  <span className="text-[10px] text-neutral-400">部分州属</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
