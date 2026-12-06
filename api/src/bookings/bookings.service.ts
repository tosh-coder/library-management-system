
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, dto: CreateBookingDto) {
    const space = dto.spaceId !== undefined
      ? await this.prisma.space.findUnique({
          where: { id: dto.spaceId },
        })
      : await this.prisma.space.findUnique({
          where: { name: dto.space! },
        });

    if (!space) {
      throw new NotFoundException(
        `Space "${dto.space ?? dto.spaceId}" not found`,
      );
    }

    const [year, month, day] = dto.date.split('-').map(Number);
    const [startHour, startMinute] = dto.startTime.split(':').map(Number);
    const [endHour, endMinute] = dto.endTime.split(':').map(Number);

    const date = new Date(year, month - 1, day);
    const startTime = new Date(
      year,
      month - 1,
      day,
      startHour,
      startMinute,
    );
    const endTime = new Date(
      year,
      month - 1,
      day,
      endHour,
      endMinute,
    );

    if (date < new Date(new Date().setHours(0, 0, 0, 0))) {
      throw new ConflictException('The booking date cannot be in the past.');
    }

    const existingBooking = await this.prisma.booking.findFirst({
      where: {
        spaceId: space.id,
        status: BookingStatus.CONFIRMED,
        startTime: { lt: endTime },
        endTime: { gt: startTime },
      },
    });

    if (existingBooking) {
      throw new ConflictException('That slot is already booked');
    }

    return this.prisma.booking.create({
      data: {
        userId,
        spaceId: space.id,
        date,
        startTime,
        endTime,
      },
      include: { space: true },
    });
  }

  async findAll() {
    return this.prisma.booking.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        space: true,
      },
      orderBy: { date: 'asc' },
    });
  }

  async findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: { space: true },
      orderBy: { date: 'asc' },
    });
  }
}

