const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

const label = (date: Date, timeZone: string) =>
  `${date.toLocaleDateString("en-GB", { day: "numeric", timeZone })} ${date.toLocaleDateString("en-US", { month: "short", timeZone })} ${date.toLocaleDateString("en-US", { year: "numeric", timeZone })}`;

/** Prescription sheet date: the day in the call time, or today in India if no date is given there. */
export function sheetDate(callTime: string, now = new Date()) {
  const name = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*";
  const dayFirst = callTime.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${name}\\b(?:,?\\s+(20\\d{2})\\b)?`, "i"));
  const monthFirst = callTime.match(new RegExp(`\\b${name}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(20\\d{2})\\b)?`, "i"));
  const [day, month, year] = dayFirst
    ? [dayFirst[1], dayFirst[2], dayFirst[3]]
    : monthFirst
      ? [monthFirst[2], monthFirst[1], monthFirst[3]]
      : [];
  if (day && month) {
    const at = (y: number) => new Date(Date.UTC(y, MONTHS.indexOf(month.toLowerCase()), Number(day)));
    const thisYear = now.getUTCFullYear();
    // Call times usually have no year, so take the closest one. This keeps late December and early January right.
    const options = year ? [at(Number(year))] : [thisYear - 1, thisYear, thisYear + 1].map(at);
    const date = options.sort((a, b) => Math.abs(+a - +now) - Math.abs(+b - +now))[0];
    if (date.getUTCDate() === Number(day)) return label(date, "UTC");
  }
  return label(now, "Asia/Kolkata");
}
