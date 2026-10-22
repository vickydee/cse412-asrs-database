const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

/**
 * Format Time_Date encoded as YYYYMM (e.g. 201808 -> "August 2018")
 * Never infers day of month.
 */
export function formatTimeDate(val?: string | number | null): string {
  if (!val) return 'Date unknown';
  const str = String(val).trim();
  if (str.length === 6 && /^\d{6}$/.test(str)) {
    const year = str.slice(0, 4);
    const monthNum = parseInt(str.slice(4, 6), 10);
    if (monthNum >= 1 && monthNum <= 12) {
      return `${MONTH_NAMES[monthNum - 1]} ${year}`;
    }
  }
  return str;
}

export function truncateText(text?: string | null, maxChars: number = 240): string {
  if (!text) return '';
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return trimmed;
  return trimmed.slice(0, maxChars) + '…';
}

export function getSplitBadgeColor(split: string): string {
  switch (split?.toLowerCase()) {
    case 'train':
      return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
    case 'validation':
      return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    case 'test':
      return 'bg-purple-500/10 text-purple-400 border-purple-500/30';
    default:
      return 'bg-slate-700/50 text-slate-300 border-slate-600/40';
  }
}
