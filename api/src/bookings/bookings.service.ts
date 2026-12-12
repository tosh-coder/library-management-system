import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { BookingStatus, Prisma } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { createNairobiBookingWindow } from './booking-time';

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  private async acquireSpaceLock(
    tx: Prisma.TransactionClient,
    spaceId: number,
  ): Promise<void> {
    await tx.$queryRaw<{ locked: boolean }[]>`
      WITH acquired AS MATERIALIZED (
        SELECT pg_advisory_xact_lock(
          hashtext('library-booking'),
          ${spaceId}::int4
        )
      )
      SELECT TRUE AS locked
      FROM acquired
    `;
  }

  async create(userId: number, dto: CreateBookingDto) {
    const window = createNairobiBookingWindow(
      dto.date,
      dto.startTime,
      dto.endTime,
    );

    const space =
      dto.spaceId !== undefined
        ? await this.prisma.space.findUnique({
            where: { id: dto.spaceId },
          })
        : await this.prisma.space.findUnique({
            where: { name: dto.space!.trim() },
          });

    if (!space) {
      throw new NotFoundException(
        `Space "${dto.space ?? dto.spaceId}" not found`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      // Serialize booking operations for this particular space.
      await this.acquireSpaceLock(tx, space.id);

      const existingBooking = await tx.booking.findFirst({
        where: {
          spaceId: space.id,
          status: BookingStatus.CONFIRMED,
          startTime: { lt: window.endTime },
          endTime: { gt: window.startTime },
        },
      });

      if (existingBooking) {
        throw new ConflictException(
          'That slot is already booked. Please choose another time.',
        );
      }

      return tx.booking.create({
        data: {
          userId,
          spaceId: space.id,
          date: window.date,
          startTime: window.startTime,
          endTime: window.endTime,
        },
        include: {
          space: true,
        },
      });
    });
  }

  async cancel(
    id: number,
    userId: number,
    isLibrarian: boolean,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const initialBooking = await tx.booking.findUnique({
        where: { id },
      });

      if (!initialBooking) {
        throw new NotFoundException(
          `Booking with ID ${id} not found`,
        );
      }

      if (
        !isLibrarian &&
        initialBooking.userId !== userId
      ) {
        throw new ForbiddenException(
          'You can only cancel your own bookings.',
        );
      }

      await this.acquireSpaceLock(
        tx,
        initialBooking.spaceId,
      );

      // Read again after obtaining the lock.
      const booking = await tx.booking.findUnique({
        where: { id },
      });

      if (!booking) {
        throw new NotFoundException(
          `Booking with ID ${id} not found`,
        );
      }

      if (booking.status !== BookingStatus.CONFIRMED) {
        throw new ConflictException(
          'Only confirmed bookings can be cancelled.',
        );
      }

      return tx.booking.update({
        where: { id },
        data: {
          status: BookingStatus.CANCELLED,
        },
        include: {
          space: true,
        },
      });
    });
  }

  async findAll() {
    return this.prisma.booking.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        space: true,
      },
      orderBy: {
        date: 'asc',
      },
    });
  }

  async findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: {
        space: true,
      },
      orderBy: {
        date: 'asc',
      },
    });
  }
}
