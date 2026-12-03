/** Running pace as "m:ss" per km. Pure (tested). null without distance or time. */
export function paceLabel(km: number | null | undefined, minutes: number | null | undefined): string | null {
  if (!km || !minutes || km <= 0 || minutes <= 0) return null;
  const sec = Math.round((minutes * 60) / km);
  if (sec < 120 || sec > 1800) return null; // faster than 2:00 or slower than 30:00 per km is no run
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

