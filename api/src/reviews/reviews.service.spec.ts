import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { ReviewsService } from './reviews.service';

describe('ReviewsService', () => {
  let service: ReviewsService;

  let prisma: {
    book: {
      findUnique: jest.Mock;
    };
    review: {
      create: jest.Mock;
      findMany: jest.Mock;
      aggregate: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };

  const sampleReview = {
    id: 1,
    bookId: 10,
    userId: 7,
    rating: 5,
    comment: 'Excellent book.',
    createdAt: new Date('2026-12-12T09:00:00.000Z'),
    user: {
      id: 7,
      name: 'Test Patron',
    },
  };

  beforeEach(() => {
    prisma = {
      book: {
        findUnique: jest.fn(),
      },
      review: {
        create: jest.fn(),
        findMany: jest.fn(),
        aggregate: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    service = new ReviewsService(
      prisma as unknown as PrismaService,
    );
  });

  describe('create', () => {
    it('creates a review for an existing book', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 10 });
      prisma.review.create.mockResolvedValue(sampleReview);

      const result = await service.create(10, 7, {
        rating: 5,
        comment: '  Excellent book.  ',
      });

      expect(result).toEqual(sampleReview);

      expect(prisma.review.create).toHaveBeenCalledWith({
        data: {
          bookId: 10,
          userId: 7,
          rating: 5,
          comment: 'Excellent book.',
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });
    });

    it('allows a review without a comment', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 10 });
      prisma.review.create.mockResolvedValue({
        ...sampleReview,
        comment: null,
      });

      await service.create(10, 7, { rating: 4 });

      expect(prisma.review.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            comment: null,
          }),
        }),
      );
    });

    it('rejects reviews for nonexistent books', async () => {
      prisma.book.findUnique.mockResolvedValue(null);

      await expect(
        service.create(999, 7, { rating: 4 }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(prisma.review.create).not.toHaveBeenCalled();
    });

    it('rejects duplicate reviews for the same book', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 10 });

      prisma.review.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError(
          'Unique constraint failed',
          {
            code: 'P2002',
            clientVersion: '6.19.3',
          },
        ),
      );

      await expect(
        service.create(10, 7, { rating: 5 }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('findByBook', () => {
    it('returns reviews, average rating and pagination metadata', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 10 });
      prisma.review.findMany.mockResolvedValue([sampleReview]);
      prisma.review.aggregate.mockResolvedValue({
        _avg: { rating: 4.5 },
        _count: { _all: 2 },
      });

      const result = await service.findByBook(10, 2, 5);

      expect(result).toEqual({
        data: [sampleReview],
        summary: {
          averageRating: 4.5,
          totalReviews: 2,
        },
        meta: {
          page: 2,
          limit: 5,
          totalPages: 1,
        },
      });

      expect(prisma.review.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { bookId: 10 },
          skip: 5,
          take: 5,
          orderBy: { createdAt: 'desc' },
        }),
      );
    });

    it('returns a null average when a book has no reviews', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 10 });
      prisma.review.findMany.mockResolvedValue([]);
      prisma.review.aggregate.mockResolvedValue({
        _avg: { rating: null },
        _count: { _all: 0 },
      });

      const result = await service.findByBook(10);

      expect(result.summary).toEqual({
        averageRating: null,
        totalReviews: 0,
      });

      expect(result.meta.totalPages).toBe(0);
    });

    it('rejects review lookup for a nonexistent book', async () => {
      prisma.book.findUnique.mockResolvedValue(null);

      await expect(
        service.findByBook(999),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(prisma.review.findMany).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('rejects updates without any fields', async () => {
      await expect(
        service.update(1, 7, {}),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(prisma.review.findUnique).not.toHaveBeenCalled();
    });

    it('rejects updates for nonexistent reviews', async () => {
      prisma.review.findUnique.mockResolvedValue(null);

      await expect(
        service.update(999, 7, { rating: 4 }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(prisma.review.update).not.toHaveBeenCalled();
    });

    it('prevents patrons from editing another patron review', async () => {
      prisma.review.findUnique.mockResolvedValue(
        sampleReview,
      );

      await expect(
        service.update(1, 99, { rating: 3 }),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(prisma.review.update).not.toHaveBeenCalled();
    });

    it('allows the owner to update their review', async () => {
      prisma.review.findUnique.mockResolvedValue(sampleReview);

      prisma.review.update.mockResolvedValue({
        ...sampleReview,
        rating: 4,
        comment: 'Updated comment.',
      });

      const result = await service.update(1, 7, {
        rating: 4,
        comment: '  Updated comment.  ',
      });

      expect(result.rating).toBe(4);
      expect(prisma.review.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          rating: 4,
          comment: 'Updated comment.',
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });
    });

    it('allows an owner to clear an existing comment', async () => {
      prisma.review.findUnique.mockResolvedValue(sampleReview);
      prisma.review.update.mockResolvedValue({
        ...sampleReview,
        comment: null,
      });

      await service.update(1, 7, { comment: '   ' });

      expect(prisma.review.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { comment: null },
        }),
      );
    });
  });

  describe('remove', () => {
    it('rejects deletion of nonexistent reviews', async () => {
      prisma.review.findUnique.mockResolvedValue(null);

      await expect(
        service.remove(999, 7, false),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(prisma.review.delete).not.toHaveBeenCalled();
    });

    it('prevents a patron from deleting another patron review', async () => {
      prisma.review.findUnique.mockResolvedValue(sampleReview);

      await expect(
        service.remove(1, 99, false),
      ).rejects.toBeInstanceOf(ForbiddenException);

      expect(prisma.review.delete).not.toHaveBeenCalled();
    });

    it('allows the owner to delete their review', async () => {
      prisma.review.findUnique.mockResolvedValue(sampleReview);
      prisma.review.delete.mockResolvedValue(sampleReview);

      await service.remove(1, 7, false);

      expect(prisma.review.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('allows a librarian to delete another patron review', async () => {
      prisma.review.findUnique.mockResolvedValue(sampleReview);
      prisma.review.delete.mockResolvedValue(sampleReview);

      await service.remove(1, 99, true);

      expect(prisma.review.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });
  });
});
