import { Availability, DateRangeSummary } from '@/types';
import { HOLIDAY_MAP } from '@/data/malaysiaHolidays';

export const AVATAR_COLORS = [
  '#059669', // emerald
  '#0284C7', // sky
  '#D97706', // amber
  '#E11D48', // rose
  '#4F46E5', // indigo
  '#0D9488', // teal
  '#EA580C', // orange
  '#7C3AED', // violet
];

export function pickAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export function formatDateISO(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function parseDateISO(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatShortDate(dateStr: string): string {
  const [, m, d] = dateStr.split('-').map(Number);
  return `${m}/${d}`;
}

export function formatFullDateZh(dateStr: string): string {
  const date = parseDateISO(dateStr);
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${weekdays[date.getDay()]}`;
}

export function getTodayISO(): string {
  const now = new Date();
  return formatDateISO(now.getFullYear(), now.getMonth(), now.getDate());
}

export function getMonthGrid(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  // Monday-first grid (Mon=0 ... Sun=6)
  const startOffset = (firstDay.getDay() + 6) % 7;

  const cells: (string | null)[] = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(formatDateISO(year, monthIndex, d));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

export function expandDateRange(startIso: string, endIso: string): string[] {
  const start = parseDateISO(startIso);
  const end = parseDateISO(endIso);
  const [from, to] = start <= end ? [start, end] : [end, start];
  const result: string[] = [];
  const cursor = new Date(from);
  let guard = 0;
  while (cursor <= to && guard < 62) {
    result.push(formatDateISO(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()));
    cursor.setDate(cursor.getDate() + 1);
    guard++;
  }
  return result;
}

function addDaysISO(dateStr: string, days: number): string {
  const d = parseDateISO(dateStr);
  d.setDate(d.getDate() + days);
  return formatDateISO(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * 计算「最多人有空的日期段 Top 3」
 * 算法：将有空人数 >= 1 的连续日期合并为日期段；若某个日期段内有更高峰值的子段，
 * 优先按「段内最少有空人数」与「平均有空人数」综合排序，选出最适合大家一起出发的 Top 3。
 */
export function computeTopDateRanges(
  availabilities: Availability[],
  topN = 3
): DateRangeSummary[] {
  const availableCountByDate = new Map<string, number>();

  for (const item of availabilities) {
    if (item.status === 'available') {
      availableCountByDate.set(item.date, (availableCountByDate.get(item.date) ?? 0) + 1);
    }
  }

  const dates = Array.from(availableCountByDate.keys()).sort();
  if (dates.length === 0) return [];

  // 合并相邻日期成段（若相邻两天有空人数差距过大，如 6 人降到 1 人，自动切分以突出核心高重合时段）
  const maxOverall = Math.max(...Array.from(availableCountByDate.values()));
  const highThreshold = maxOverall >= 3 ? Math.max(2, Math.ceil(maxOverall * 0.6)) : 1;

  const buildSegments = (filteredDates: string[]): DateRangeSummary[] => {
    if (filteredDates.length === 0) return [];
    const segments: string[][] = [];
    let current: string[] = [filteredDates[0]];

    for (let i = 1; i < filteredDates.length; i++) {
      const prev = filteredDates[i - 1];
      const next = filteredDates[i];
      if (addDaysISO(prev, 1) === next) {
        current.push(next);
      } else {
        segments.push(current);
        current = [next];
      }
    }
    segments.push(current);

    return segments.map((seg) => {
      const counts = seg.map((d) => availableCountByDate.get(d) ?? 0);
      const sum = counts.reduce((acc, c) => acc + c, 0);
      return {
        startDate: seg[0],
        endDate: seg[seg.length - 1],
        days: seg.length,
        minAvailable: Math.min(...counts),
        maxAvailable: Math.max(...counts),
        avgAvailable: sum / seg.length,
        hasPublicHoliday: seg.some((d) => Boolean(HOLIDAY_MAP[d])),
      };
    });
  };

  // 先用高重合阈值提取核心段；若不足 topN，再补充低阈值段
  const highDates = dates.filter((d) => (availableCountByDate.get(d) ?? 0) >= highThreshold);
  let segments = buildSegments(highDates);

  if (segments.length < topN && highThreshold > 1) {
    const usedDates = new Set(highDates);
    const remainingDates = dates.filter((d) => !usedDates.has(d));
    segments = [...segments, ...buildSegments(remainingDates)];
  }

  return segments
    .sort((a, b) => {
      if (b.avgAvailable !== a.avgAvailable) return b.avgAvailable - a.avgAvailable;
      if (b.minAvailable !== a.minAvailable) return b.minAvailable - a.minAvailable;
      if (b.days !== a.days) return b.days - a.days;
      return a.startDate.localeCompare(b.startDate);
    })
    .slice(0, topN);
}

export function formatRM(amount: number): string {
  return `RM ${amount.toLocaleString('en-MY')}`;
}

export function normalizeDestinationSlots(dest: {
  start_date?: string | null;
  end_date?: string | null;
  date_slots?: { id?: string; start_date: string; end_date?: string }[] | null;
}): { id: string; start_date: string; end_date: string }[] {
  const raw = Array.isArray(dest.date_slots) ? dest.date_slots : [];
  const valid = raw
    .filter((s) => Boolean(s && s.start_date))
    .map((s, idx) => {
      const start = s.start_date;
      const end = s.end_date && s.end_date >= start ? s.end_date : start;
      return {
        id: s.id || `slot-${idx}-${start}`,
        start_date: start,
        end_date: end,
      };
    });

  if (valid.length > 0) return valid;

  if (dest.start_date) {
    const start = dest.start_date;
    const end = dest.end_date && dest.end_date >= start ? dest.end_date : start;
    return [{ id: `legacy-${start}`, start_date: start, end_date: end }];
  }

  return [];
}
