'use client';

import React, { useState } from 'react';
import { X, MapPin, CalendarDays, Plus, Trash2 } from 'lucide-react';
import { NewDestinationInput } from '@/hooks/useTripData';
import { DestinationDateSlot, DestinationWithVotes } from '@/types';
import { expandDateRange } from '@/lib/dateUtils';

interface AddDestinationModalProps {
  open: boolean;
  initialDestination?: DestinationWithVotes | null;
  onClose: () => void;
  onSubmit: (input: NewDestinationInput) => Promise<void> | void;
}

interface DraftSlot {
  id: string;
  start_date: string;
  end_date: string;
}

const INITIAL_SLOT: DraftSlot = {
  id: 'slot-initial',
  start_date: '',
  end_date: '',
};

function makeEmptySlot(): DraftSlot {
  return {
    id: `slot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    start_date: '',
    end_date: '',
  };
}

export function AddDestinationModal({
  open,
  initialDestination = null,
  onClose,
  onSubmit,
}: AddDestinationModalProps) {
  const isEditing = Boolean(initialDestination);

  const [title, setTitle] = useState(initialDestination?.title ?? '');
  const [suggestedDays, setSuggestedDays] = useState(
    String(initialDestination?.suggested_days ?? 4)
  );
  const [slots, setSlots] = useState<DraftSlot[]>(
    initialDestination && initialDestination.slots.length > 0
      ? initialDestination.slots.map((s) => ({ ...s }))
      : [INITIAL_SLOT]
  );
  const [budgetRm, setBudgetRm] = useState(
    initialDestination && initialDestination.budget_rm > 0
      ? String(initialDestination.budget_rm)
      : ''
  );
  const [budgetFlight, setBudgetFlight] = useState(
    initialDestination?.budget_flight != null
      ? String(initialDestination.budget_flight)
      : ''
  );
  const [budgetHotel, setBudgetHotel] = useState(
    initialDestination?.budget_hotel != null
      ? String(initialDestination.budget_hotel)
      : ''
  );
  const [budgetActivities, setBudgetActivities] = useState(
    initialDestination?.budget_activities != null
      ? String(initialDestination.budget_activities)
      : ''
  );
  const [recommendedMonth, setRecommendedMonth] = useState(
    initialDestination?.recommended_month ?? ''
  );
  const [notes, setNotes] = useState(initialDestination?.notes ?? '');
  const [referenceUrl, setReferenceUrl] = useState(
    initialDestination?.reference_url ?? ''
  );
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

  const updateSlot = (index: number, field: 'start_date' | 'end_date', val: string) => {
    setSlots((prev) => {
      const next = prev.map((s, i) => {
        if (i !== index) return s;
        const updated = { ...s, [field]: val };
        if (field === 'start_date' && updated.end_date && val && updated.end_date < val) {
          updated.end_date = val;
        }
        return updated;
      });
      // Auto-calculate suggestedDays from the first slot if both dates exist
      if (index === 0 && next[0].start_date) {
        const end =
          next[0].end_date && next[0].end_date >= next[0].start_date
            ? next[0].end_date
            : next[0].start_date;
        setSuggestedDays(String(expandDateRange(next[0].start_date, end).length));
      }
      return next;
    });
  };

  const addMoreSlot = () => {
    setSlots((prev) => [...prev, makeEmptySlot()]);
  };

  const removeSlot = (index: number) => {
    setSlots((prev) => (prev.length <= 1 ? [makeEmptySlot()] : prev.filter((_, i) => i !== index)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;

    const parsedTotal = parseOptionalInt(budgetRm) ?? breakdownSum;
    const days = Math.max(1, Math.min(60, parseInt(suggestedDays, 10) || 3));

    const validSlots: DestinationDateSlot[] = slots
      .filter((s) => Boolean(s.start_date.trim()))
      .map((s, idx) => {
        const start = s.start_date.trim();
        const end =
          s.end_date.trim() && s.end_date.trim() >= start ? s.end_date.trim() : start;
        return {
          id: s.id || `slot-${idx}-${start}`,
          start_date: start,
          end_date: end,
        };
      });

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
        date_slots: validSlots,
        notes: notes.trim() || null,
        reference_url: cleanUrl || null,
      });

      // Reset form
      setTitle('');
      setSuggestedDays('4');
      setSlots([makeEmptySlot()]);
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
                {isEditing ? '编辑地点 / 活动' : '新增想去的地方 / 活动'}
              </h2>
              <p className="text-xs text-neutral-500">
                {isEditing
                  ? '群内所有人均可共同编辑与补充信息'
                  : '可添加多个候选日期，方便大家在日历上选日子加入'}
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

          {/* 候选日期列表（支持加入更多日期） */}
          <div className="p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-200/70 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
                <CalendarDays className="w-3.5 h-3.5 text-indigo-600" />
                候选日期（选填 · 同步显示在日历）
              </span>
              <button
                type="button"
                onClick={addMoreSlot}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-indigo-200 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100/70 transition-colors"
              >
                <Plus className="w-3 h-3" />
                <span>加入更多日期</span>
              </button>
            </div>

            <div className="space-y-2">
              {slots.map((slot, idx) => (
                <div
                  key={slot.id}
                  className="p-2.5 rounded-xl bg-white/90 border border-indigo-100 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-indigo-700">
                      候选日期 {idx + 1}
                    </span>
                    {(slots.length > 1 || slot.start_date || slot.end_date) && (
                      <button
                        type="button"
                        onClick={() => removeSlot(idx)}
                        className="inline-flex items-center gap-0.5 text-[11px] text-neutral-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>{slots.length > 1 ? '移除' : '清空'}</span>
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-neutral-500 mb-0.5">
                        开始日期
                      </label>
                      <input
                        type="date"
                        value={slot.start_date}
                        onChange={(e) => updateSlot(idx, 'start_date', e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg bg-neutral-50 border border-indigo-200/80 text-xs tabular-nums text-neutral-900 focus:outline-none focus:bg-white focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-neutral-500 mb-0.5">
                        结束日期（单日可留空）
                      </label>
                      <input
                        type="date"
                        min={slot.start_date || undefined}
                        value={slot.end_date}
                        onChange={(e) => updateSlot(idx, 'end_date', e.target.value)}
                        className="w-full px-2 py-1.5 rounded-lg bg-neutral-50 border border-indigo-200/80 text-xs tabular-nums text-neutral-900 focus:outline-none focus:bg-white focus:border-indigo-500"
                      />
                    </div>
                  </div>
                </div>
              ))}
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
              {submitting ? '保存中...' : isEditing ? '保存修改' : '发布目的地'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
