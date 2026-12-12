import { BadRequestException } from '@nestjs/common';

const NAIROBI_TIME_ZONE = 'Africa/Nairobi';
const NAIROBI_UTC_OFFSET_MINUTES = 180;

function getNairobiDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: NAIROBI_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}

/**
 * Converts a Kenya local date/time into a UTC Date.
 * Kenya uses East Africa Time (UTC+03:00).
 */
function toNairobiUtcDate(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
): Date {
  const localTimeAsUtc = Date.UTC(
    year,
    month - 1,
    day,
    hour,
    minute,
  );

  return new Date(
    localTimeAsUtc - NAIROBI_UTC_OFFSET_MINUTES * 60_000,
  );
}

export interface BookingTimeWindow {
  date: Date;
  startTime: Date;
  endTime: Date;
}

export function createNairobiBookingWindow(
  dateValue: string,
  startTimeValue: string,
  endTimeValue: string,
  now: Date = new Date(),
): BookingTimeWindow {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue);

  if (!dateMatch) {
    throw new BadRequestException(
      'Booking date must use YYYY-MM-DD format.',
    );
  }

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);

  const calendarDate = new Date(Date.UTC(year, month - 1, day));

  if (
    year < 1000 ||
    calendarDate.getUTCFullYear() !== year ||
    calendarDate.getUTCMonth() !== month - 1 ||
    calendarDate.getUTCDate() !== day
  ) {
    throw new BadRequestException(
      'Please provide a valid calendar date.',
    );
  }

  const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;
  const startMatch = timePattern.exec(startTimeValue);
  const endMatch = timePattern.exec(endTimeValue);

  if (!startMatch || !endMatch) {
    throw new BadRequestException(
      'Booking times must use the HH:mm 24-hour format.',
    );
  }

  if (endTimeValue <= startTimeValue) {
    throw new BadRequestException(
      'End time must be later than start time.',
    );
  }

  const todayInNairobi = getNairobiDateKey(now);

  if (dateValue < todayInNairobi) {
    throw new BadRequestException(
      'The booking date cannot be in the past.',
    );
  }

  const startTime = toNairobiUtcDate(
    year,
    month,
    day,
    Number(startMatch[1]),
    Number(startMatch[2]),
  );

  const endTime = toNairobiUtcDate(
    year,
    month,
    day,
    Number(endMatch[1]),
    Number(endMatch[2]),
  );

  if (startTime.getTime() <= now.getTime()) {
    throw new BadRequestException(
      'The booking start time must be in the future.',
    );
  }

  return {
    date: toNairobiUtcDate(year, month, day),
    startTime,
    endTime,
  };
}
