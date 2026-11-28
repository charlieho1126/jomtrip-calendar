'use client';

import React, { useState } from 'react';
import {
  MapPin,
  Plus,
  Heart,
  Calendar,
  CalendarDays,
  Plane,
  Hotel,
  Utensils,
  ExternalLink,
  Trash2,
  Clock,
  Check,
  X,
} from 'lucide-react';
import { DestinationWithVotes, Friend } from '@/types';
import { formatRM, formatShortDate } from '@/lib/dateUtils';

interface DestinationsPanelProps {
  destinations: DestinationWithVotes[];
  currentUser: string | null;
  friends: Friend[];
  onOpenAddModal: () => void;
  onToggleVote: (destinationId: string) => Promise<void> | void;
  onUpdateDates: (
    destinationId: string,
    startDate: string | null,
    endDate: string | null
  ) => Promise<void> | void;
  onJumpToDate: (dateIso: string) => void;
  onDeleteDestination: (destinationId: string) => Promise<void> | void;
  onRequireUser: () => void;
}

export function DestinationsPanel({
  destinations,
  currentUser,
  friends,
  onOpenAddModal,
  onToggleVote,
  onUpdateDates,
  onJumpToDate,
  onDeleteDestination,
  onRequireUser,
}: DestinationsPanelProps) {
  const [editingDateId, setEditingDateId] = useState<string | null>(null);
  const [draftStart, setDraftStart] = useState('');
  const [draftEnd, setDraftEnd] = useState('');
  const [savingDate, setSavingDate] = useState(false);

  const friendColorMap = new Map(friends.map((f) => [f.name, f.avatar_color]));

  const handleVoteClick = (destId: string) => {
    if (!currentUser) {
      onRequireUser();
      return;
    }
    onToggleVote(destId);
  };

  const handleAddClick = () => {
    if (!currentUser) {
      onRequireUser();
      return;
    }
    onOpenAddModal();
  };

  const handleOpenDateEditor = (dest: DestinationWithVotes) => {
    if (!currentUser) {
      onRequireUser();
      return;
    }
    setEditingDateId(dest.id);
    setDraftStart(dest.start_date ?? '');
    setDraftEnd(dest.end_date ?? '');
  };

  const handleSaveDates = async (destId: string) => {
    if (savingDate) return;
    setSavingDate(true);
    try {
      await onUpdateDates(destId, draftStart || null, draftEnd || null);
      setEditingDateId(null);
    } finally {
      setSavingDate(false);
    }
  };

  const handleClearDates = async (destId: string) => {
    if (savingDate) return;
    setSavingDate(true);
    try {
      await onUpdateDates(destId, null, null);
      setEditingDateId(null);
    } finally {
      setSavingDate(false);
    }
  };

  const handleDeleteClick = (dest: DestinationWithVotes) => {
    if (window.confirm(`确定要删除「${dest.title}」吗？`)) {
      onDeleteDestination(dest.id);
    }
  };

  return (
    <section aria-label="想去的地方与预算" className="space-y-3">
      {/* Section Header */}
      <div className="flex items-center justify-between px-0.5">
        <div>
          <h2 className="text-base font-bold tracking-tight text-neutral-900">
            想去的地方 & 预算
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            设定日期后将同步出现在共享日历上
          </p>
        </div>

        <button
          id="open-add-destination-btn"
          type="button"
          onClick={handleAddClick}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 active:scale-[0.98] transition-all shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>新增地点</span>
        </button>
      </div>

      {/* Empty State */}
      {destinations.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-neutral-300 p-8 text-center">
          <div className="w-11 h-11 rounded-2xl bg-neutral-100 text-neutral-400 flex items-center justify-center mx-auto mb-3">
            <MapPin className="w-5 h-5" />
          </div>
          <p className="text-sm font-semibold text-neutral-800">
            还没有目的地提案
          </p>
          <p className="text-xs text-neutral-500 mt-1 mb-4">
            添加大家想去的地方或节日活动，还可以直接标上日期同步到日历！
          </p>
          <button
            type="button"
            onClick={handleAddClick}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>添加第一个目的地</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {destinations.map((dest, index) => {
            const hasVoted = Boolean(currentUser && dest.voters.includes(currentUser));
            const hasBreakdown =
              dest.budget_flight != null ||
              dest.budget_hotel != null ||
              dest.budget_activities != null;
            const isEditingDate = editingDateId === dest.id;
            const dateLabel = dest.start_date
              ? dest.end_date && dest.end_date !== dest.start_date
                ? `${formatShortDate(dest.start_date)} – ${formatShortDate(dest.end_date)}`
                : formatShortDate(dest.start_date)
              : null;

            return (
              <article
                key={dest.id}
                className={`bg-white rounded-2xl border p-4 shadow-2xs transition-all ${
                  index === 0 && dest.voteCount > 0
                    ? 'border-emerald-200/90'
                    : 'border-neutral-200/80'
                }`}
              >
                {/* Top row: Title & Vote button */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {index === 0 && dest.voteCount > 0 && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800">
                          TOP 1
                        </span>
                      )}
                      <h3 className="text-sm sm:text-[15px] font-bold text-neutral-900 leading-snug">
                        {dest.title}
                      </h3>
                    </div>

                    {/* Meta pills: days, recommended month, author */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-neutral-500">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-neutral-400" />
                        建议 {dest.suggested_days} 天
                      </span>
                      {dest.recommended_month && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                          {dest.recommended_month}
                        </span>
                      )}
                      <span className="text-[11px] text-neutral-400">
                        by {dest.created_by}
                      </span>
                    </div>

                    {/* Scheduled Date Badge / Quick Set Date */}
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {dateLabel && dest.start_date ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onJumpToDate(dest.start_date!)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200/70 text-[11px] font-semibold hover:bg-indigo-100/80 transition-colors tabular-nums"
                            title="点击在日历中查看"
                          >
                            <CalendarDays className="w-3 h-3" />
                            <span>
                              {dest.start_date.slice(0, 4)}年 {dateLabel}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenDateEditor(dest)}
                            className="text-[11px] font-medium text-neutral-400 hover:text-indigo-600 px-1.5 py-0.5 transition-colors"
                          >
                            改日期
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenDateEditor(dest)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-50 text-neutral-600 border border-dashed border-neutral-300 text-[11px] font-medium hover:border-indigo-300 hover:text-indigo-700 hover:bg-indigo-50/60 transition-colors"
                        >
                          <CalendarDays className="w-3 h-3" />
                          <span>设定日期并同步到日历</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Vote button */}
                  <button
                    type="button"
                    onClick={() => handleVoteClick(dest.id)}
                    className={`flex flex-col items-center justify-center min-w-[66px] px-2.5 py-2 rounded-xl border transition-all active:scale-95 shrink-0 ${
                      hasVoted
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-emerald-300 hover:bg-emerald-50/70'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          hasVoted ? 'fill-white text-white' : 'text-neutral-500'
                        }`}
                      />
                      <span className="text-xs font-bold tabular-nums">
                        {dest.voteCount}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-medium mt-0.5 ${
                        hasVoted ? 'text-emerald-50' : 'text-neutral-500'
                      }`}
                    >
                      {hasVoted ? '已想去' : '我也想去'}
                    </span>
                  </button>
                </div>

                {/* Inline Date Editor */}
                {isEditingDate && (
                  <div className="mt-3 p-3 rounded-xl bg-indigo-50/70 border border-indigo-200/80 space-y-2.5 animate-fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-indigo-900">
                        设定活动 / 出发日期
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingDateId(null)}
                        className="p-0.5 rounded text-indigo-400 hover:text-indigo-700"
                        aria-label="关闭日期编辑"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-indigo-700/80 mb-1">
                          开始日期
                        </label>
                        <input
                          type="date"
                          value={draftStart}
                          onChange={(e) => {
                            setDraftStart(e.target.value);
                            if (draftEnd && e.target.value && draftEnd < e.target.value) {
                              setDraftEnd(e.target.value);
                            }
                          }}
                          className="w-full px-2 py-1.5 rounded-lg bg-white border border-indigo-200 text-xs tabular-nums focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-indigo-700/80 mb-1">
                          结束日期（选填）
                        </label>
                        <input
                          type="date"
                          min={draftStart || undefined}
                          value={draftEnd}
                          onChange={(e) => setDraftEnd(e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-white border border-indigo-200 text-xs tabular-nums focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      {dest.start_date ? (
                        <button
                          type="button"
                          disabled={savingDate}
                          onClick={() => handleClearDates(dest.id)}
                          className="text-[11px] font-medium text-rose-600 hover:underline"
                        >
                          清除日期
                        </button>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        disabled={!draftStart || savingDate}
                        onClick={() => handleSaveDates(dest.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-40 transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{savingDate ? '保存中...' : '保存并同步到日历'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Budget Block */}
                <div className="mt-3 p-3 rounded-xl bg-neutral-50/90 border border-neutral-100">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11px] font-medium text-neutral-500">
                      预计人均总预算
                    </span>
                    <span className="text-base font-bold text-neutral-900 tabular-nums">
                      {formatRM(dest.budget_rm)}
                    </span>
                  </div>

                  {hasBreakdown && (
                    <div className="mt-2 pt-2 border-t border-neutral-200/60 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-neutral-600 tabular-nums">
                      {dest.budget_flight != null && (
                        <span className="inline-flex items-center gap-1">
                          <Plane className="w-3 h-3 text-neutral-400" />
                          机票 {formatRM(dest.budget_flight)}
                        </span>
                      )}
                      {dest.budget_hotel != null && (
                        <span className="inline-flex items-center gap-1">
                          <Hotel className="w-3 h-3 text-neutral-400" />
                          住宿 {formatRM(dest.budget_hotel)}
                        </span>
                      )}
                      {dest.budget_activities != null && (
                        <span className="inline-flex items-center gap-1">
                          <Utensils className="w-3 h-3 text-neutral-400" />
                          吃喝玩乐 {formatRM(dest.budget_activities)}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Notes & Reference Link */}
                {(dest.notes || dest.reference_url) && (
                  <div className="mt-3 space-y-1.5">
                    {dest.notes && (
                      <p className="text-xs text-neutral-600 leading-relaxed">
                        {dest.notes}
                      </p>
                    )}
                    {dest.reference_url && (
                      <a
                        href={dest.reference_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>查看参考攻略 / 链接</span>
                      </a>
                    )}
                  </div>
                )}

                {/* Voters list & delete */}
                <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    {dest.voters.length === 0 ? (
                      <span className="text-[11px] text-neutral-400">
                        成为第一个投票的朋友
                      </span>
                    ) : (
                      dest.voters.map((voter) => (
                        <span
                          key={voter}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-neutral-100/90 text-[11px] font-medium text-neutral-700"
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{
                              backgroundColor: friendColorMap.get(voter) ?? '#059669',
                            }}
                          />
                          {voter}
                        </span>
                      ))
                    )}
                  </div>

                  {currentUser === dest.created_by && (
                    <button
                      type="button"
                      onClick={() => handleDeleteClick(dest)}
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                      title="删除此提案"
                      aria-label="删除此提案"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
