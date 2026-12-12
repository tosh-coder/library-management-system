import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { BookingStatus } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { BookingsService } from './bookings.service';

function futureNairobiDate(daysAhead = 2): string {
  const target = new Date(
    Date.now() + daysAhead * 24 * 60 * 60 * 1000,
  );

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(target);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function makeBooking(overrides = {}) {
  return {
    id: 12,
    userId: 7,
    spaceId: 3,
    date: new Date('2026-12-12T21:00:00.000Z'),
    startTime: new Date('2026-12-13T06:00:00.000Z'),
    endTime: new Date('2026-12-13T08:00:00.000Z'),
    status: BookingStatus.CONFIRMED,
    createdAt: new Date(),
    ...overrides,
  };
}

describe('BookingsService', () => {
  let service: BookingsService;
  let tx: {
    $queryRaw: jest.Mock;
    booking: {
      findFirst: jest.Mock;
      create: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      findMany: jest.Mock;
    };
  };
  let prisma: {
    space: {
      findUnique: jest.Mock;
    };
    booking: {
      findMany: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  beforeEach(() => {
    tx = {
      $queryRaw: jest.fn().mockResolvedValue([]),
      booking: {
        findFirst: jest.fn(),
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        findMany: jest.fn(),
      },
    };

    prisma = {
      space: {
        findUnique: jest.fn(),
      },
      booking: {
        findMany: jest.fn(),
      },
      $transaction: jest.fn(
        async (callback: (transaction: typeof tx) => Promise<unknown>) =>
          callback(tx),
      ),
    };

    service = new BookingsService(
      prisma as unknown as PrismaService,
    );
  });

  describe('create', () => {
    const dto = () => ({
      space: 'Study Room A',
      date: futureNairobiDate(),
      startTime: '09:00',
      endTime: '11:00',
    });

    beforeEach(() => {
      prisma.space.findUnique.mockResolvedValue({
        id: 4,
        name: 'Study Room A',
      });
    });

    it('rejects a booking for a space that does not exist', async () => {
      prisma.space.findUnique.mockResolvedValue(null);

      await expect(
        service.create(7, dto()),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('rejects a booking in the past', async () => {
      await expect(
        service.create(7, {
          ...dto(),
          date: '2020-01-01',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(prisma.space.findUnique).not.toHaveBeenCalled();
    });

    it('creates a booking when the requested slot is free', async () => {
      const expectedBooking = makeBooking();

      tx.booking.findFirst.mockResolvedValue(null);
      tx.booking.create.mockResolvedValue(expectedBooking);

      const result = await service.create(7, dto());

      expect(result).toEqual(expectedBooking);

      expect(tx.$queryRaw).toHaveBeenCalledTimes(1);

      expect(tx.booking.findFirst).toHaveBeenCalledWith({
        where: {
          spaceId: 4,
          status: BookingStatus.CONFIRMED,
          startTime: expect.objectContaining({
            lt: expect.any(Date),
          }),
          endTime: expect.objectContaining({
            gt: expect.any(Date),
          }),
        },
      });

      expect(tx.booking.create).toHaveBeenCalledTimes(1);
    });

    it('rejects an overlapping confirmed booking', async () => {
      tx.booking.findFirst.mockResolvedValue(
        makeBooking(),
      );

      await expect(
        service.create(7, dto()),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(tx.booking.create).not.toHaveBeenCalled();
    });

    it('uses the space identifier to acquire a transaction lock', async () => {
      tx.booking.findFirst.mockResolvedValue(null);
      tx.booking.create.mockResolvedValue(makeBooking());

      await service.create(7, dto());

      expect(tx.$queryRaw).toHaveBeenCalledTimes(1);

      const [queryParts, lockedSpaceId] = tx.$queryRaw.mock.calls[0] as [
        TemplateStringsArray,
        number,
      ];

      expect(queryParts.join(' ')).toContain(
        "hashtext('library-booking')",
      );
      expect(queryParts.join(' ')).toContain('::int4');
      expect(lockedSpaceId).toBe(4);
    });

    it('allows a slot immediately after an existing booking', async () => {
      // The database overlap query uses strict < and > boundaries.
      // Adjacent bookings therefore do not conflict.
      tx.booking.findFirst.mockResolvedValue(null);
      tx.booking.create.mockResolvedValue(makeBooking());

      await expect(
        service.create(7, {
          ...dto(),
          startTime: '11:00',
          endTime: '12:00',
        }),
      ).resolves.toMatchObject({
        id: 12,
        userId: 7,
        spaceId: 3,
        status: BookingStatus.CONFIRMED,
      });

      expect(tx.booking.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('cancel', () => {
    it('rejects cancellation when the booking does not exist', async () => {
      tx.booking.findUnique.mockResolvedValue(null);

      await expect(
        service.cancel(99, 7, false),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(tx.booking.update).not.toHaveBeenCalled();
    });

    it('prevents a patron from cancelling another patron booking', async () => {
      tx.booking.findUnique.mockResolvedValue(
        makeBooking({ userId: 8 }),
      );

      await expect(
        service.cancel(12, 7, false),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(tx.$queryRaw).not.toHaveBeenCalled();
      expect(tx.booking.update).not.toHaveBeenCalled();
    });

    it('allows a patron to cancel their own confirmed booking', async () => {
      const booking = makeBooking();
      const cancelledBooking = makeBooking({
        status: BookingStatus.CANCELLED,
      });

      tx.booking.findUnique
        .mockResolvedValueOnce(booking)
        .mockResolvedValueOnce(booking);

      tx.booking.update.mockResolvedValue(cancelledBooking);

      const result = await service.cancel(12, 7, false);

      expect(result.status).toBe(BookingStatus.CANCELLED);
      expect(tx.$queryRaw).toHaveBeenCalledTimes(1);

      expect(tx.booking.update).toHaveBeenCalledWith({
        where: { id: 12 },
        data: { status: BookingStatus.CANCELLED },
        include: { space: true },
      });
    });

    it('allows a librarian to cancel another patron booking', async () => {
      const booking = makeBooking({ userId: 8 });

      tx.booking.findUnique
        .mockResolvedValueOnce(booking)
        .mockResolvedValueOnce(booking);

      tx.booking.update.mockResolvedValue(
        makeBooking({ status: BookingStatus.CANCELLED }),
      );

      const result = await service.cancel(12, 7, true);

      expect(result.status).toBe(BookingStatus.CANCELLED);
      expect(tx.booking.update).toHaveBeenCalledTimes(1);
    });

    it('does not allow a cancelled booking to be cancelled again', async () => {
      const cancelled = makeBooking({
        status: BookingStatus.CANCELLED,
      });

      tx.booking.findUnique
        .mockResolvedValueOnce(cancelled)
        .mockResolvedValueOnce(cancelled);

      await expect(
        service.cancel(12, 7, false),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(tx.booking.update).not.toHaveBeenCalled();
    });
  });
});
