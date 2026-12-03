import { useEffect, useState } from 'react';
import { isReportMonth, type ReportDateBounds } from '../reportDates.js';

export function useReportDateBounds(refreshKey: unknown = 0) {
  const [bounds, setBounds] = useState<ReportDateBounds>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setBounds(undefined); setError(false);
    fetch('/api/records/date-bounds', { signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) throw new Error('Unavailable');
        const data = await response.json();
        const empty = data.minMonth === null && data.maxMonth === null;
        const valid = typeof data.minMonth === 'string' && typeof data.maxMonth === 'string'
          && isReportMonth(data.minMonth) && isReportMonth(data.maxMonth) && data.minMonth <= data.maxMonth;
        if (!empty && !valid) throw new Error('Invalid bounds');
        if (!controller.signal.aborted) setBounds(data);
      }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [refreshKey, attempt]);
  return { bounds, error, retry: () => setAttempt(value => value + 1) };
}
