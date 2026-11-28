'use client';

import React, { useState } from 'react';
import { X, MapPin, CalendarDays } from 'lucide-react';
import { NewDestinationInput } from '@/hooks/useTripData';
import { expandDateRange } from '@/lib/dateUtils';

interface AddDestinationModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: NewDestinationInput) => Promise<void> | void;
}

export function AddDestinationModal({
  open,
  onClose,
  onSubmit,
}: AddDestinationModalProps) {
  const [title, setTitle] = useState('');
  const [suggestedDays, setSuggestedDays] = useState('4');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [budgetRm, setBudgetRm] = useState('');
  const [budgetFlight, setBudgetFlight] = useState('');
  const [budgetHotel, setBudgetHotel] = useState('');
  const [budgetActivities, setBudgetActivities] = useState('');
  const [recommendedMonth, setRecommendedMonth] = useState('');
  const [notes, setNotes] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const parseOptionalInt = (val: string): number | null => {
    const trimmed = val.trim();
    if (!trimmed) return null;
    const n = parseInt(trimmed, 10);
    return Number.isNaN(n) || n < 0 ? null : n;
  };

  const breakdownSum =
    (parseOptionalInt(budgetFlight) ?? 0) +
    (parseOptionalInt(budgetHotel) ?? 0) +
    (parseOptionalInt(budgetActivities) ?? 0);

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    if (val && endDate && endDate < val) {
      setEndDate(val);
    }
    if (val && endDate && endDate >= val) {
      const span = expandDateRange(val, endDate).length;
      setSuggestedDays(String(span));
    }
  };

  const handleEndDateChange = (val: string) => {
    setEndDate(val);
    if (startDate && val && val >= startDate) {
      const span = expandDateRange(startDate, val).length;
      setSuggestedDays(String(span));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;

    const parsedTotal = parseOptionalInt(budgetRm) ?? breakdownSum;
    const days = Math.max(1, Math.min(60, parseInt(suggestedDays, 10) || 3));
    const normalizedStart = startDate.trim() || null;
    const normalizedEnd =
      normalizedStart && endDate.trim()
        ? endDate.trim() >= normalizedStart
          ? endDate.trim()
          : normalizedStart
        : normalizedStart;

    let cleanUrl = referenceUrl.trim();
    if (cleanUrl && !/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = `https://${cleanUrl}`;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        suggested_days: days,
        budget_rm: parsedTotal,
        budget_flight: parseOptionalInt(budgetFlight),
        budget_hotel: parseOptionalInt(budgetHotel),
        budget_activities: parseOptionalInt(budgetActivities),
        recommended_month: recommendedMonth.trim() || null,
        start_date: normalizedStart,
        end_date: normalizedEnd,
        notes: notes.trim() || null,
        reference_url: cleanUrl || null,
      });

      // Reset form
      setTitle('');
      setSuggestedDays('4');
      setStartDate('');
      setEndDate('');
      setBudgetRm('');
      setBudgetFlight('');
      setBudgetHotel('');
      setBudgetActivities('');
      setRecommendedMonth('');
      setNotes('');
      setReferenceUrl('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-neutral-950/35 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-dest-title"
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border border-neutral-200/80 shadow-xl p-5 sm:p-6 animate-slide-up max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="w-10 h-1 rounded-full bg-neutral-200 mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="add-dest-title"
                className="text-base font-bold text-neutral-900"
              >
                新增想去的地方 / 活动
              </h2>
              <p className="text-xs text-neutral-500">
                填写日期后将同步显示在共享日历上
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100"
            aria-label="关闭"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 地点名称 */}
          <div>
            <label
              htmlFor="dest-title"
              className="block text-xs font-semibold text-neutral-700 mb-1.5"
            >
              地点或节日活动名称 <span className="text-rose-500">*</span>
            </label>
            <input
              id="dest-title"
              type="text"
              required
              maxLength={60}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：泰国合艾美食之旅 / 沙巴跳岛 / 演唱会"
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
            />
          </div>

          {/* 计划日期（选填，填了会显示在日历上） */}
          <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-200/70">
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
                <CalendarDays className="w-3.5 h-3.5 text-indigo-600" />
                计划日期（选填 · 将显示在日历上）
              </span>
              {(startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="text-[11px] text-indigo-600 hover:underline"
                >
                  清除日期
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="dest-start-date"
                  className="block text-[11px] text-indigo-700/80 mb-1"
                >
                  开始日期
                </label>
                <input
                  id="dest-start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-white border border-indigo-200 text-xs tabular-nums text-neutral-900 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label
                  htmlFor="dest-end-date"
                  className="block text-[11px] text-indigo-700/80 mb-1"
                >
                  结束日期（单日可留空）
                </label>
                <input
                  id="dest-end-date"
                  type="date"
                  min={startDate || undefined}
                  value={endDate}
                  onChange={(e) => handleEndDateChange(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-white border border-indigo-200 text-xs tabular-nums text-neutral-900 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* 建议天数 + 人均总预算 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="dest-days"
                className="block text-xs font-semibold text-neutral-700 mb-1.5"
              >
                建议天数 <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="dest-days"
                  type="number"
                  min={1}
                  max={60}
                  required
                  value={suggestedDays}
                  onChange={(e) => setSuggestedDays(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-9 rounded-xl bg-neutral-50 border border-neutral-200 text-sm tabular-nums text-neutral-900 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-400">
                  天
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="dest-budget"
                className="block text-xs font-semibold text-neutral-700 mb-1.5"
              >
                大概人均预算 (RM)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-neutral-400">
                  RM
                </span>
                <input
                  id="dest-budget"
                  type="number"
                  min={0}
                  value={budgetRm}
                  onChange={(e) => setBudgetRm(e.target.value)}
                  placeholder={breakdownSum > 0 ? String(breakdownSum) : '1500'}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-sm tabular-nums text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
                />
              </div>
            </div>
          </div>

          {/* 预算细分（选填） */}
          <div className="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200/70">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-neutral-700">
                预算细分（选填，RM）
              </span>
              {breakdownSum > 0 && (
                <button
                  type="button"
                  onClick={() => setBudgetRm(String(breakdownSum))}
                  className="text-[11px] font-medium text-emerald-700 hover:underline tabular-nums"
                >
                  合计 RM {breakdownSum.toLocaleString('en-MY')} · 填入总预算
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] text-neutral-500 mb-1">
                  机票 / 交通
                </label>
                <input
                  type="number"
                  min={0}
                  value={budgetFlight}
                  onChange={(e) => setBudgetFlight(e.target.value)}
                  placeholder="600"
                  className="w-full px-2.5 py-2 rounded-lg bg-white border border-neutral-200 text-xs tabular-nums focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-neutral-500 mb-1">
                  住宿
                </label>
                <input
                  type="number"
                  min={0}
                  value={budgetHotel}
                  onChange={(e) => setBudgetHotel(e.target.value)}
                  placeholder="450"
                  className="w-full px-2.5 py-2 rounded-lg bg-white border border-neutral-200 text-xs tabular-nums focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-neutral-500 mb-1">
                  吃喝玩乐
                </label>
                <input
                  type="number"
                  min={0}
                  value={budgetActivities}
                  onChange={(e) => setBudgetActivities(e.target.value)}
                  placeholder="500"
                  className="w-full px-2.5 py-2 rounded-lg bg-white border border-neutral-200 text-xs tabular-nums focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* 推荐月份 */}
          <div>
            <label
              htmlFor="dest-month"
              className="block text-xs font-semibold text-neutral-700 mb-1.5"
            >
              推荐月份（选填）
            </label>
            <input
              id="dest-month"
              type="text"
              maxLength={40}
              value={recommendedMonth}
              onChange={(e) => setRecommendedMonth(e.target.value)}
              placeholder="例如：2027年3月（开斋节长周末）"
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
            />
          </div>

          {/* 备注 */}
          <div>
            <label
              htmlFor="dest-notes"
              className="block text-xs font-semibold text-neutral-700 mb-1.5"
            >
              备注（选填）
            </label>
            <textarea
              id="dest-notes"
              rows={2}
              maxLength={240}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="说说为什么想去、有什么必吃必玩或请假建议..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 resize-none"
            />
          </div>

          {/* 参考链接 */}
          <div>
            <label
              htmlFor="dest-url"
              className="block text-xs font-semibold text-neutral-700 mb-1.5"
            >
              参考链接（选填）
            </label>
            <input
              id="dest-url"
              type="text"
              value={referenceUrl}
              onChange={(e) => setReferenceUrl(e.target.value)}
              placeholder="小红书 / 攻略 / 机票链接 https://..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
            />
          </div>

          {/* Submit buttons */}
          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-neutral-200 text-sm font-medium text-neutral-600 hover:bg-neutral-50 transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={!title.trim() || submitting}
              className="flex-[2] py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 disabled:opacity-40 active:scale-[0.99] transition-all"
            >
              {submitting ? '保存中...' : '发布目的地'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
