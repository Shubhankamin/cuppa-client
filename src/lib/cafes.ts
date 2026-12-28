import type { Branch, CafeSummary, DayOfWeek } from "@/types/api";

export const CAFES_PER_PAGE = 12;

const DAYS: [DayOfWeek, string][] = [
  ["MONDAY", "Mon"],
  ["TUESDAY", "Tue"],
  ["WEDNESDAY", "Wed"],
  ["THURSDAY", "Thu"],
  ["FRIDAY", "Fri"],
  ["SATURDAY", "Sat"],
  ["SUNDAY", "Sun"],
];

/** "09:00" as "9 am", "21:30" as "9:30 pm". */
export function formatClock(time: string): string {
  const [hour = 0, minute = 0] = time.split(":").map(Number);
  const suffix = hour < 12 ? "am" : "pm";
  const minutes = minute === 0 ? "" : `:${String(minute).padStart(2, "0")}`;
  return `${hour % 12 || 12}${minutes} ${suffix}`;
}

/** The week with equal neighbouring days joined: [{ days: "Mon – Fri", hours: "9 am – 10 pm" }]. */
export function summariseHours(operatingHours: Branch["operatingHours"]): { days: string; hours: string }[] {
  if (operatingHours.length === 0) return [];
  const groups: { first: string; last: string; hours: string }[] = [];
  for (const [day, label] of DAYS) {
    const hours =
      operatingHours
        .filter((window) => window.dayOfWeek === day)
        .map((window) => `${formatClock(window.opensAt)} – ${formatClock(window.closesAt)}`)
        .join(", ") || "Closed";
    const previous = groups.at(-1);
    if (previous?.hours === hours) previous.last = label;
    else groups.push({ first: label, last: label, hours });
  }
  return groups.map(({ first, last, hours }) => ({ days: first === last ? first : `${first} – ${last}`, hours }));
}

/** Where a café is: "Indiranagar, Koramangala". */
export function listLocalities(cafe: Pick<CafeSummary, "branches">): string {
  return [...new Set(cafe.branches.map((branch) => branch.locality))].join(", ");
}

/** Every locality in these cafés. The API has no list of localities (docs/api-contract.md, gap 6). */
export function collectLocalities(cafes: CafeSummary[]): string[] {
  return [...new Set(cafes.flatMap((cafe) => cafe.branches.map((branch) => branch.locality)))].sort((a, b) =>
    a.localeCompare(b),
  );
}

export function directionsUrl(cafeName: string, branch: Branch): string {
  const query =
    branch.latitude !== null && branch.longitude !== null
      ? `${branch.latitude},${branch.longitude}`
      : `${cafeName}, ${branch.addressLine1}, ${branch.locality}, ${branch.city}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
