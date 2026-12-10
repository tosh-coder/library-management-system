import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { BorrowRequestsService } from './borrow-requests.service';

function createTransactionMock() {
  return {
    book: {
      findMany: jest.fn(),
      update: jest.fn(),
    },
    borrowRequest: {
      findMany: jest.fn(),
      groupBy: jest.fn(),
      create: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };
}

function makeBorrowRequest(
  status: BorrowStatus,
  options: {
    dueDate?: Date | null;
    available?: boolean;
    totalCopies?: number;
  } = {},
) {
  return {
    id: 5,
    userId: 7,
    bookId: 1,
    status,
    dueDate: options.dueDate ?? null,
    returnedAt: null,
    fineAmount: 0,
    book: {
      id: 1,
      available: options.available ?? true,
      totalCopies: options.totalCopies ?? 1,
    },
  };
}

describe('BorrowRequestsService', () => {
  let tx: ReturnType<typeof createTransactionMock>;
  let transactionMock: jest.Mock;
  let service: BorrowRequestsService;

  beforeEach(() => {
    tx = createTransactionMock();

    transactionMock = jest.fn(
      async (
        callback: (transaction: typeof tx) => Promise<unknown>,
      ) => callback(tx),
    );

    const prisma = {
      $transaction: transactionMock,
    } as unknown as PrismaService;

    service = new BorrowRequestsService(prisma);
  });

  describe('create', () => {
    it('rejects an empty book selection', async () => {
      await expect(service.create(7, [])).rejects.toBeInstanceOf(
        BadRequestException,
      );

      expect(transactionMock).not.toHaveBeenCalled();
    });

    it('rejects duplicate book IDs in one submission', async () => {
      await expect(
        service.create(7, [1, 1]),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(transactionMock).not.toHaveBeenCalled();
    });

    it('rejects books that do not exist', async () => {
      tx.book.findMany.mockResolvedValue([]);

      await expect(
        service.create(7, [99]),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects a duplicate active request by the same patron', async () => {
      tx.book.findMany.mockResolvedValue([
        { id: 1, available: true, totalCopies: 1 },
      ]);

      tx.borrowRequest.findMany.mockResolvedValue([
        { bookId: 1 },
      ]);

      await expect(
        service.create(7, [1]),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(tx.borrowRequest.create).not.toHaveBeenCalled();
    });

    it('rejects a book marked unavailable', async () => {
      tx.book.findMany.mockResolvedValue([
        { id: 1, available: false, totalCopies: 1 },
      ]);

      tx.borrowRequest.findMany.mockResolvedValue([]);
      tx.borrowRequest.groupBy.mockResolvedValue([]);

      await expect(
        service.create(7, [1]),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(tx.borrowRequest.create).not.toHaveBeenCalled();
    });

    it('rejects a book when all copies are occupied', async () => {
      tx.book.findMany.mockResolvedValue([
        { id: 1, available: true, totalCopies: 1 },
      ]);

      tx.borrowRequest.findMany.mockResolvedValue([]);

      tx.borrowRequest.groupBy.mockResolvedValue([
        {
          bookId: 1,
          _count: { _all: 1 },
        },
      ]);

      await expect(
        service.create(7, [1]),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(tx.borrowRequest.create).not.toHaveBeenCalled();
    });

    it('allows a request when a copy is available', async () => {
      tx.book.findMany.mockResolvedValue([
        { id: 1, available: true, totalCopies: 2 },
      ]);

      tx.borrowRequest.findMany.mockResolvedValue([]);

      tx.borrowRequest.groupBy.mockResolvedValue([
        {
          bookId: 1,
          _count: { _all: 1 },
        },
      ]);

      tx.borrowRequest.create.mockResolvedValue({
        id: 10,
        bookId: 1,
      });

      const result = await service.create(7, [1]);

      expect(result).toEqual([
        {
          id: 10,
          bookId: 1,
        },
      ]);

      expect(tx.borrowRequest.create).toHaveBeenCalledWith({
        data: {
          userId: 7,
          bookId: 1,
        },
        include: {
          book: true,
        },
      });
    });
  });

  describe('updateStatus', () => {
    it('rejects a borrowing request that does not exist', async () => {
      tx.borrowRequest.findUnique.mockResolvedValue(null);

      await expect(
        service.updateStatus(999, BorrowStatus.APPROVED),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('rejects an invalid status transition', async () => {
      tx.borrowRequest.findUnique.mockResolvedValue(
        makeBorrowRequest(BorrowStatus.PENDING),
      );

      await expect(
        service.updateStatus(5, BorrowStatus.RETURNED),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(tx.borrowRequest.update).not.toHaveBeenCalled();
    });

    it('prevents approval when all copies are occupied', async () => {
      tx.borrowRequest.findUnique.mockResolvedValue(
        makeBorrowRequest(BorrowStatus.PENDING),
      );

      tx.borrowRequest.count.mockResolvedValue(1);

      await expect(
        service.updateStatus(5, BorrowStatus.APPROVED),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(tx.borrowRequest.update).not.toHaveBeenCalled();
    });

    it('allocates the final copy when a request is approved', async () => {
      tx.borrowRequest.findUnique.mockResolvedValue(
        makeBorrowRequest(BorrowStatus.PENDING),
      );

      tx.borrowRequest.count.mockResolvedValue(0);
      tx.borrowRequest.findFirst.mockResolvedValue(null);

      tx.borrowRequest.update.mockResolvedValue({
        id: 5,
        status: BorrowStatus.APPROVED,
      });

      tx.book.update.mockResolvedValue({ id: 1 });

      await service.updateStatus(5, BorrowStatus.APPROVED);

      expect(tx.borrowRequest.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 5 },
          data: { status: BorrowStatus.APPROVED },
        }),
      );

      expect(tx.book.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { available: false },
      });
    });

    it('prevents approving another active request for the same patron and book', async () => {
      tx.borrowRequest.findUnique.mockResolvedValue(
        makeBorrowRequest(BorrowStatus.PENDING),
      );

      tx.borrowRequest.count.mockResolvedValue(0);
      tx.borrowRequest.findFirst.mockResolvedValue({
        id: 6,
      });

      await expect(
        service.updateStatus(5, BorrowStatus.APPROVED),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(tx.borrowRequest.update).not.toHaveBeenCalled();
    });

    it('assigns a 14-day due date when a book is marked borrowed', async () => {
      tx.borrowRequest.findUnique.mockResolvedValue(
        makeBorrowRequest(BorrowStatus.APPROVED),
      );

      tx.borrowRequest.update.mockResolvedValue({
        id: 5,
        status: BorrowStatus.BORROWED,
      });

      await service.updateStatus(5, BorrowStatus.BORROWED);

      const updateCall = tx.borrowRequest.update.mock.calls[0][0];

      expect(updateCall.data.status).toBe(BorrowStatus.BORROWED);
      expect(updateCall.data.dueDate).toBeInstanceOf(Date);
    });

    it('rejects marking a book overdue before its due date', async () => {
      const futureDueDate = new Date(
        Date.now() + 24 * 60 * 60 * 1000,
      );

      tx.borrowRequest.findUnique.mockResolvedValue(
        makeBorrowRequest(BorrowStatus.BORROWED, {
          dueDate: futureDueDate,
        }),
      );

      await expect(
        service.updateStatus(5, BorrowStatus.OVERDUE),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(tx.borrowRequest.update).not.toHaveBeenCalled();
    });

    it('records a return, calculates the fine and releases the copy', async () => {
      const overdueDueDate = new Date(
        Date.now() - 25 * 60 * 60 * 1000,
      );

      tx.borrowRequest.findUnique.mockResolvedValue(
        makeBorrowRequest(BorrowStatus.BORROWED, {
          dueDate: overdueDueDate,
          available: false,
        }),
      );

      tx.borrowRequest.count.mockResolvedValue(1);

      tx.borrowRequest.update.mockResolvedValue({
        id: 5,
        status: BorrowStatus.RETURNED,
      });

      tx.book.update.mockResolvedValue({ id: 1 });

      await service.updateStatus(5, BorrowStatus.RETURNED);

      const updateCall = tx.borrowRequest.update.mock.calls[0][0];

      expect(updateCall.data.status).toBe(BorrowStatus.RETURNED);
      expect(updateCall.data.returnedAt).toBeInstanceOf(Date);
      expect(updateCall.data.fineAmount).toBe(20);

      expect(tx.book.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { available: true },
      });
    });
  });

  describe('transaction handling', () => {
    it('converts serialization conflicts into a retryable conflict response', async () => {
      transactionMock.mockRejectedValue({
        code: 'P2034',
      });

      await expect(
        service.create(7, [1]),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });
});
