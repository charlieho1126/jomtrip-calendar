'use client';

import React from 'react';
import {
  MapPin,
  Plus,
  Heart,
  Calendar,
  Plane,
  Hotel,
  Utensils,
  ExternalLink,
  Trash2,
  Clock,
} from 'lucide-react';
import { DestinationWithVotes, Friend } from '@/types';
import { formatRM } from '@/lib/dateUtils';

interface DestinationsPanelProps {
  destinations: DestinationWithVotes[];
  currentUser: string | null;
  friends: Friend[];
  onOpenAddModal: () => void;
  onToggleVote: (destinationId: string) => Promise<void> | void;
  onDeleteDestination: (destinationId: string) => Promise<void> | void;
  onRequireUser: () => void;
}

export function DestinationsPanel({
  destinations,
  currentUser,
  friends,
  onOpenAddModal,
  onToggleVote,
  onDeleteDestination,
  onRequireUser,
}: DestinationsPanelProps) {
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
            按「我也想去」票数自动排序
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
            添加大家想去的地方或节日活动，一起投票选出下一趟旅行！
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
