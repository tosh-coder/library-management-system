import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { BorrowStatus, Prisma } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { calculateFine } from './fine-calculator';

import {
  COPY_HOLDING_STATUSES,
  canTransitionBorrowStatus,
  hasAvailableCopies,
} from './borrow-rules';

const FINE_RATE_PER_DAY = 10;
const BORROW_PERIOD_DAYS = 14;

function isSerializationConflict(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2034'
  );
}

@Injectable()
export class BorrowRequestsService {
  constructor(private prisma: PrismaService) {}

  private async runSerializableTransaction<T>(
    operation: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.prisma.$transaction(operation, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      if (isSerializationConflict(error)) {
        throw new ConflictException(
          'The borrowing information changed during this operation. Please retry.',
        );
      }

      throw error;
    }
  }

  async create(userId: number, bookIds: number[]) {
    if (bookIds.length === 0) {
      throw new BadRequestException(
        'At least one book must be selected.',
      );
    }

    if (new Set(bookIds).size !== bookIds.length) {
      throw new BadRequestException(
        'The same book cannot be requested more than once in one submission.',
      );
    }

    return this.runSerializableTransaction(async (tx) => {
      const books = await tx.book.findMany({
        where: {
          id: { in: bookIds },
        },
        select: {
          id: true,
          available: true,
          totalCopies: true,
        },
      });

      const foundIds = new Set(books.map((book) => book.id));

      const missingIds = bookIds.filter(
        (id) => !foundIds.has(id),
      );

      if (missingIds.length > 0) {
        throw new NotFoundException(
          `Books not found: ${missingIds.join(', ')}`,
        );
      }

      const existingRequests = await tx.borrowRequest.findMany({
        where: {
          userId,
          bookId: { in: bookIds },
          status: {
            notIn: [
              BorrowStatus.RETURNED,
              BorrowStatus.REJECTED,
            ],
          },
        },
        select: {
          bookId: true,
        },
      });

      if (existingRequests.length > 0) {
        const duplicateIds = [
          ...new Set(existingRequests.map((item) => item.bookId)),
        ];

        throw new ConflictException(
          `You already have an active request for book(s): ${duplicateIds.join(', ')}`,
        );
      }

      const occupiedCopies = await tx.borrowRequest.groupBy({
        by: ['bookId'],
        where: {
          bookId: { in: bookIds },
          status: {
            in: COPY_HOLDING_STATUSES,
          },
        },
        _count: {
          _all: true,
        },
      });

      const occupiedCounts = new Map(
        occupiedCopies.map((item) => [
          item.bookId,
          item._count._all,
        ]),
      );

      for (const book of books) {
        const occupied = occupiedCounts.get(book.id) ?? 0;

        if (
          !book.available ||
          !hasAvailableCopies(book.totalCopies, occupied)
        ) {
          throw new ConflictException(
            `Book with ID ${book.id} has no available copies.`,
          );
        }
      }

      const createdRequests = [];

      for (const bookId of bookIds) {
        const request = await tx.borrowRequest.create({
          data: {
            userId,
            bookId,
          },
          include: {
            book: true,
          },
        });

        createdRequests.push(request);
      }

      return createdRequests;
    });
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
    return this.runSerializableTransaction(async (tx) => {
      const request = await tx.borrowRequest.findUnique({
        where: { id },
        include: {
          book: true,
        },
      });

      if (!request) {
        throw new NotFoundException(
          `Borrow request with ID ${id} not found`,
        );
      }

      if (!canTransitionBorrowStatus(request.status, status)) {
        throw new ConflictException(
          `Cannot change borrowing status from ${request.status} to ${status}.`,
        );
      }

      const wasHoldingCopy = COPY_HOLDING_STATUSES.includes(
        request.status,
      );

      const willHoldCopy = COPY_HOLDING_STATUSES.includes(status);

      const acquiringCopy = !wasHoldingCopy && willHoldCopy;
      const releasingCopy = wasHoldingCopy && !willHoldCopy;

      let occupiedCount = 0;

      if (acquiringCopy || releasingCopy) {
        if (acquiringCopy && !request.book.available) {
          throw new ConflictException(
            'This book is currently unavailable.',
          );
        }

        occupiedCount = await tx.borrowRequest.count({
          where: {
            bookId: request.bookId,
            status: {
              in: COPY_HOLDING_STATUSES,
            },
          },
        });

        if (
          acquiringCopy &&
          !hasAvailableCopies(
            request.book.totalCopies,
            occupiedCount,
          )
        ) {
          throw new ConflictException(
            'No copies of this book are currently available.',
          );
        }
      }

      if (acquiringCopy) {
        const anotherActiveRequest =
          await tx.borrowRequest.findFirst({
            where: {
              id: { not: id },
              userId: request.userId,
              bookId: request.bookId,
              status: {
                in: COPY_HOLDING_STATUSES,
              },
            },
            select: {
              id: true,
            },
          });

        if (anotherActiveRequest) {
          throw new ConflictException(
            'This patron already has an active borrowing request for this book.',
          );
        }
      }

      const data: Prisma.BorrowRequestUpdateInput = {
        status,
      };

      if (status === BorrowStatus.BORROWED) {
        const dueDate = new Date();
        dueDate.setDate(
          dueDate.getDate() + BORROW_PERIOD_DAYS,
        );

        data.dueDate = dueDate;
      }

      if (status === BorrowStatus.OVERDUE) {
        if (
          !request.dueDate ||
          request.dueDate.getTime() >= Date.now()
        ) {
          throw new ConflictException(
            'A book can only be marked overdue after its due date.',
          );
        }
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

      if (acquiringCopy) {
        await tx.book.update({
          where: {
            id: request.bookId,
          },
          data: {
            available:
              occupiedCount + 1 < request.book.totalCopies,
          },
        });
      }

      if (releasingCopy) {
        await tx.book.update({
          where: {
            id: request.bookId,
          },
          data: {
            available:
              occupiedCount - 1 < request.book.totalCopies,
          },
        });
      }

      const updatedRequest = await tx.borrowRequest.update({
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

      return updatedRequest;
    });
  }
}
