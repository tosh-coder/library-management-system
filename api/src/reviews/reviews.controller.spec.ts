import { BadRequestException } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';

function getHandlerGuards(methodName: string) {
  const descriptor = Object.getOwnPropertyDescriptor(
    ReviewsController.prototype,
    methodName,
  );

  if (!descriptor) {
    throw new Error(`Handler ${methodName} was not found`);
  }

  return Reflect.getMetadata(GUARDS_METADATA, descriptor.value);
}

describe('ReviewsController', () => {
  let controller: ReviewsController;

  const reviewsService = {
    findByBook: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new ReviewsController(
      reviewsService as unknown as ReviewsService,
    );
  });

  describe('access control', () => {
    it('keeps book reviews publicly accessible', () => {
      expect(getHandlerGuards('findByBook')).toBeUndefined();
    });

    it.each(['create', 'update', 'remove'])(
      '%s requires JWT authentication',
      (methodName) => {
        expect(getHandlerGuards(methodName)).toEqual([
          JwtAuthGuard,
        ]);
      },
    );
  });

  describe('findByBook', () => {
    it('uses default pagination values', async () => {
      await controller.findByBook(10);

      expect(reviewsService.findByBook).toHaveBeenCalledWith(
        10,
        1,
        10,
      );
    });

    it('caps the requested page size at 50', async () => {
      await controller.findByBook(10, 2, 100);

      expect(reviewsService.findByBook).toHaveBeenCalledWith(
        10,
        2,
        50,
      );
    });

    it.each([
      [0, 10],
      [1, 0],
      [-1, 10],
      [1, -5],
    ])('rejects invalid pagination values (%i, %i)', (page, limit) => {
      expect(() =>
        controller.findByBook(10, page, limit),
      ).toThrow(BadRequestException);

      expect(reviewsService.findByBook).not.toHaveBeenCalled();
    });
  });

  describe('create', () => {
    it('uses the authenticated patron ID', async () => {
      const request = {
        user: {
          userId: 7,
          email: 'patron@example.com',
          role: 'PATRON',
        },
      };

      const dto = {
        rating: 5,
        comment: 'Excellent book.',
      };

      await controller.create(10, request as never, dto);

      expect(reviewsService.create).toHaveBeenCalledWith(
        10,
        7,
        dto,
      );
    });
  });

  describe('update', () => {
    it('passes the authenticated user ID to the service', async () => {
      const request = {
        user: {
          userId: 7,
          email: 'patron@example.com',
          role: 'PATRON',
        },
      };

      const dto = { rating: 4 };

      await controller.update(3, request as never, dto);

      expect(reviewsService.update).toHaveBeenCalledWith(
        3,
        7,
        dto,
      );
    });
  });

  describe('remove', () => {
    it('identifies patron-owned deletion requests', async () => {
      const request = {
        user: {
          userId: 7,
          email: 'patron@example.com',
          role: 'PATRON',
        },
      };

      await controller.remove(3, request as never);

      expect(reviewsService.remove).toHaveBeenCalledWith(
        3,
        7,
        false,
      );
    });

    it('passes librarian privileges to the service', async () => {
      const request = {
        user: {
          userId: 2,
          email: 'librarian@example.com',
          role: 'LIBRARIAN',
        },
      };

      await controller.remove(3, request as never);

      expect(reviewsService.remove).toHaveBeenCalledWith(
        3,
        2,
        true,
      );
    });
  });
});
