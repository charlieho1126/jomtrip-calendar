'use client';

import React from 'react';
import { CalendarCheck2, Flame, Sparkles, ArrowUpRight } from 'lucide-react';
import { DateRangeSummary, DestinationWithVotes } from '@/types';
import { formatRM, formatShortDate } from '@/lib/dateUtils';

interface SummaryBarProps {
  topRanges: DateRangeSummary[];
  topDestination: DestinationWithVotes | null;
  totalFriends: number;
  onJumpToDate: (dateIso: string) => void;
  onFocusDestinations: () => void;
}

export function SummaryBar({
  topRanges,
  topDestination,
  totalFriends,
  onJumpToDate,
  onFocusDestinations,
}: SummaryBarProps) {
  return (
    <section
      aria-label="旅行规划汇总"
      className="grid grid-cols-1 md:grid-cols-12 gap-3"
    >
      {/* Top 3 最多人有空的日期段 */}
      <div className="md:col-span-7 bg-white rounded-2xl border border-neutral-200/80 p-4 shadow-2xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
            <CalendarCheck2 className="w-4 h-4 text-emerald-600" />
            <span>最多人有空的日期段 Top 3</span>
          </div>
          <span className="text-[11px] text-neutral-400 tabular-nums">
            共 {totalFriends} 位朋友
          </span>
        </div>

        {topRanges.length === 0 ? (
          <p className="text-xs text-neutral-400 py-2">
            还没有人标记空闲日期，点击下方日历开始吧！
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {topRanges.map((range, idx) => {
              const isSameDay = range.startDate === range.endDate;
              const label = isSameDay
                ? formatShortDate(range.startDate)
                : `${formatShortDate(range.startDate)} – ${formatShortDate(range.endDate)}`;
              const yearLabel = range.startDate.slice(0, 4);

              return (
                <button
                  key={`${range.startDate}-${range.endDate}`}
                  type="button"
                  onClick={() => onJumpToDate(range.startDate)}
                  className={`group flex items-center gap-2 px-3 py-2 rounded-xl border text-left transition-all active:scale-[0.98] ${
                    idx === 0
                      ? 'bg-emerald-50/80 border-emerald-200 hover:border-emerald-300'
                      : 'bg-neutral-50/80 border-neutral-200/80 hover:border-neutral-300 hover:bg-neutral-50'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums ${
                      idx === 0
                        ? 'bg-emerald-600 text-white'
                        : 'bg-neutral-200/80 text-neutral-700'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-neutral-900 tabular-nums">
                        {label}
                      </span>
                      <span className="text-[10px] text-neutral-400 tabular-nums">
                        {yearLabel}
                      </span>
                      {range.hasPublicHoliday && (
                        <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-rose-50 text-rose-600 border border-rose-100">
                          含公假
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-neutral-500 tabular-nums mt-0.5">
                      连休 {range.days} 天 ·{' '}
                      <span className="font-medium text-emerald-700">
                        {range.minAvailable === range.maxAvailable
                          ? `${range.maxAvailable}人可Join`
                          : `${range.minAvailable}–${range.maxAvailable}人可Join`}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 目前最热门目的地与大概预算 */}
      <button
        type="button"
        onClick={onFocusDestinations}
        className="md:col-span-5 bg-white rounded-2xl border border-neutral-200/80 p-4 shadow-2xs text-left hover:border-neutral-300 transition-all group flex flex-col justify-between"
      >
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
            <Flame className="w-4 h-4 text-amber-500" />
            <span>目前最热门目的地</span>
          </div>
          <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-neutral-700 transition-colors" />
        </div>

        {!topDestination ? (
          <div className="flex items-center gap-2 text-xs text-neutral-400 py-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>暂无目的地提案，去添加一个吧！</span>
          </div>
        ) : (
          <div>
            <div className="text-sm font-semibold text-neutral-900 line-clamp-1">
              {topDestination.title}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md tabular-nums">
                {topDestination.voteCount} 人想去
              </span>
              <span className="font-semibold text-neutral-800 tabular-nums">
                人均约 {formatRM(topDestination.budget_rm)}
              </span>
              <span className="text-neutral-500 tabular-nums">
                {topDestination.suggested_days}天
              </span>
            </div>
          </div>
        )}
      </button>
    </section>
  );
}
