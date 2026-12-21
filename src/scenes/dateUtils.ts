// Formats a date as "YYYY-MM-DD" in the user's LOCAL timezone.
// Use this instead of date.toISOString().split('T')[0], which uses UTC —
// in Chicago that rolls over to "tomorrow" at 6pm and breaks streaks/heatmaps.
export function localDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}