const timeZone = "Asia/Kolkata";

const date = new Intl.DateTimeFormat("en-IN", { timeZone, day: "numeric", month: "short", year: "numeric" });
const time = new Intl.DateTimeFormat("en-IN", { timeZone, hour: "numeric", minute: "2-digit", hour12: true });

/** "28 Dec 2026", in India time whatever the device's time zone. */
export function formatDate(iso: string): string {
  return date.format(new Date(iso));
}

/** "28 Dec 2026, 5:30 pm", in India time. */
export function formatDateTime(iso: string): string {
  const value = new Date(iso);
  return `${date.format(value)}, ${time.format(value)}`;
}
