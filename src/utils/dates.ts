export function currentMonthBounds(now = new Date()) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  return { start, end };
}

export function monthBoundsFromValue(month?: string, now = new Date()) {
  if (!month) {
    return currentMonthBounds(now);
  }

  const match = /^(\d{4})-(\d{2})$/.exec(month);

  if (!match) {
    throw new Error("Ay filtresi YYYY-MM formatinda olmalidir.");
  }

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;

  if (monthIndex < 0 || monthIndex > 11) {
    throw new Error("Ay filtresi gecersiz.");
  }

  return {
    start: new Date(Date.UTC(year, monthIndex, 1)),
    end: new Date(Date.UTC(year, monthIndex + 1, 1))
  };
}

export function formatDateOnly(date: Date) {
  return date.toISOString().slice(0, 10);
}
