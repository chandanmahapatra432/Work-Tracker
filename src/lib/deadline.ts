export type DeadlineStatus = "overdue" | "soon" | "ok" | "done";

const SOON_DAYS = 7;

/** Today as YYYY-MM-DD in India time, so "due today" flips at local midnight. */
export function todayInIndia(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

function daysBetween(from: string, to: string): number {
  const ms = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export function deadlineStatus(
  deadline: string | null,
  progress: string,
  today: string
): DeadlineStatus | null {
  if (!deadline) return null;
  if (progress === "Completed" || progress === "Paid") return "done";
  const daysLeft = daysBetween(today, deadline);
  if (daysLeft < 0) return "overdue";
  if (daysLeft <= SOON_DAYS) return "soon";
  return "ok";
}

export function describeDeadline(deadline: string, today: string): string {
  const daysLeft = daysBetween(today, deadline);
  if (daysLeft < 0) return `${-daysLeft} day${daysLeft === -1 ? "" : "s"} overdue`;
  if (daysLeft === 0) return "due today";
  if (daysLeft === 1) return "due tomorrow";
  return `${daysLeft} days left`;
}
