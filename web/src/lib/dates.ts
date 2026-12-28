// Date as "YYYY-MM-DD" in Pakistan time, `days` from today (0 = today).
export function pkDate(days = 0): string {
  return new Date(Date.now() + days * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
}
