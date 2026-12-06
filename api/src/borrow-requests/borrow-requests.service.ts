
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { calculateFine } from './fine-calculator';

const FINE_RATE_PER_DAY = 10;
const BORROW_PERIOD_DAYS = 14;

@Injectable()
export class BorrowRequestsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, bookIds: number[]) {
    const books = await this.prisma.book.findMany({
      where: {
        id: { in: bookIds },
      },
      select: {
        id: true,
      },
    });

    const foundIds = new Set(books.map((book) => book.id));
    const missingIds = bookIds.filter((id) => !foundIds.has(id));

    if (missingIds.length > 0) {
      throw new NotFoundException(
        `Books not found: ${missingIds.join(', ')}`,
      );
    }

    return this.prisma.$transaction(
      bookIds.map((bookId) =>
        this.prisma.borrowRequest.create({
          data: {
            userId,
            bookId,
          },
          include: {
            book: true,
          },
        }),
      ),
    );
  }

  async findAll(status?: BorrowStatus) {
    const where: Prisma.BorrowRequestWhereInput = {
      ...(status && { status }),
    };

    return this.prisma.borrowRequest.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        book: true,
      },
      orderBy: {
        requestedAt: 'desc',
      },
    });
  }

  async findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      include: {
        book: true,
      },
      orderBy: {
        requestedAt: 'desc',
      },
    });
  }

  async updateStatus(id: number, status: BorrowStatus) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id },
    });

    if (!request) {
      throw new NotFoundException(
        `Borrow request with ID ${id} not found`,
      );
    }

    const data: Prisma.BorrowRequestUpdateInput = {
      status,
    };

    if (status === BorrowStatus.BORROWED && !request.dueDate) {
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + BORROW_PERIOD_DAYS);
      data.dueDate = dueDate;
    }

    if (status === BorrowStatus.RETURNED) {
      const returnedAt = new Date();
      data.returnedAt = returnedAt;

      data.fineAmount = request.dueDate
        ? calculateFine(
            request.dueDate,
            returnedAt,
            FINE_RATE_PER_DAY,
          )
        : 0;
    }

    return this.prisma.borrowRequest.update({
      where: { id },
      data,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        book: true,
      },
    });
  }
}
