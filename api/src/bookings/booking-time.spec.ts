import { BadRequestException } from '@nestjs/common';

import { createNairobiBookingWindow } from './booking-time';

describe('createNairobiBookingWindow', () => {
  // 10 December 2026, 7:00 PM in Nairobi (4:00 PM UTC).
  const now = new Date('2026-12-10T16:00:00.000Z');

  it('converts Nairobi midnight to the correct UTC instant', () => {
    const result = createNairobiBookingWindow(
      '2026-12-11',
      '09:00',
      '11:00',
      now,
    );

    expect(result.date.toISOString()).toBe(
      '2026-12-10T21:00:00.000Z',
    );

    expect(result.startTime.toISOString()).toBe(
      '2026-12-11T06:00:00.000Z',
    );

    expect(result.endTime.toISOString()).toBe(
      '2026-12-11T08:00:00.000Z',
    );
  });

  it('rejects a past calendar date', () => {
    expect(() =>
      createNairobiBookingWindow(
        '2026-12-09',
        '09:00',
        '10:00',
        now,
      ),
    ).toThrow(BadRequestException);
  });

  it('rejects an invalid calendar date', () => {
    expect(() =>
      createNairobiBookingWindow(
        '2026-02-30',
        '09:00',
        '10:00',
        now,
      ),
    ).toThrow(BadRequestException);
  });

  it('rejects dates that do not use YYYY-MM-DD', () => {
    expect(() =>
      createNairobiBookingWindow(
        '11/12/2026',
        '09:00',
        '10:00',
        now,
      ),
    ).toThrow(BadRequestException);
  });

  it('rejects malformed booking times', () => {
    expect(() =>
      createNairobiBookingWindow(
        '2026-12-11',
        '9:00',
        '10:00',
        now,
      ),
    ).toThrow(BadRequestException);
  });

  it('rejects an end time that is not later than the start time', () => {
    expect(() =>
      createNairobiBookingWindow(
        '2026-12-11',
        '11:00',
        '09:00',
        now,
      ),
    ).toThrow(BadRequestException);
  });

  it('rejects an earlier time on the current Nairobi date', () => {
    expect(() =>
      createNairobiBookingWindow(
        '2026-12-10',
        '09:00',
        '10:00',
        now,
      ),
    ).toThrow(BadRequestException);
  });

  it('allows a future time on the current Nairobi date', () => {
    const result = createNairobiBookingWindow(
      '2026-12-10',
      '20:00',
      '21:00',
      now,
    );

    expect(result.startTime.toISOString()).toBe(
      '2026-12-10T17:00:00.000Z',
    );
  });
});
