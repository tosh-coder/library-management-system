
export function calculateFine(
  dueDate: Date,
  returnDate: Date,
  ratePerDay: number,
): number {
  if (ratePerDay < 0) {
    throw new Error('Fine rate cannot be negative.');
  }

  const millisecondsPerDay = 1000 * 60 * 60 * 24;

  const lateMilliseconds =
    returnDate.getTime() - dueDate.getTime();

  if (lateMilliseconds <= 0) {
    return 0;
  }

  const lateDays = Math.ceil(
    lateMilliseconds / millisecondsPerDay,
  );

  return lateDays * ratePerDay;
}
