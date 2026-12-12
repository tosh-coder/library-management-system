import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    bookId: number,
    userId: number,
    dto: CreateReviewDto,
  ) {
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: { id: true },
    });

    if (!book) {
      throw new NotFoundException(`Book with ID ${bookId} not found`);
    }

    try {
      return await this.prisma.review.create({
        data: {
          bookId,
          userId,
          rating: dto.rating,
          comment: dto.comment?.trim() || null,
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
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'You have already reviewed this book.',
        );
      }

      throw error;
    }
  }

  async findByBook(bookId: number, page = 1, limit = 10) {
    const book = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: { id: true },
    });

    if (!book) {
      throw new NotFoundException(`Book with ID ${bookId} not found`);
    }

    const where: Prisma.ReviewWhereInput = { bookId };

    const [reviews, aggregate] = await Promise.all([
      this.prisma.review.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.review.aggregate({
        where,
        _avg: {
          rating: true,
        },
        _count: {
          _all: true,
        },
      }),
    ]);

    const totalReviews = aggregate._count._all;
    const average = aggregate._avg.rating;

    return {
      data: reviews,
      summary: {
        averageRating:
          average === null ? null : Number(average.toFixed(1)),
        totalReviews,
      },
      meta: {
        page,
        limit,
        totalPages: Math.ceil(totalReviews / limit),
      },
    };
  }

  async update(
    id: number,
    userId: number,
    dto: UpdateReviewDto,
  ) {
    if (dto.rating === undefined && dto.comment === undefined) {
      throw new BadRequestException(
        'Provide a rating or comment to update.',
      );
    }

    const review = await this.prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      throw new NotFoundException(`Review with ID ${id} not found`);
    }

    if (review.userId !== userId) {
      throw new ForbiddenException(
        'You can only edit your own reviews.',
      );
    }

    return this.prisma.review.update({
      where: { id },
      data: {
        ...(dto.rating !== undefined && { rating: dto.rating }),
        ...(dto.comment !== undefined && {
          comment: dto.comment?.trim() || null,
        }),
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
  }

  async remove(
    id: number,
    userId: number,
    isLibrarian: boolean,
  ) {
    const review = await this.prisma.review.findUnique({
      where: { id },
    });

    if (!review) {
      throw new NotFoundException(`Review with ID ${id} not found`);
    }

    if (!isLibrarian && review.userId !== userId) {
      throw new ForbiddenException(
        'You can only delete your own reviews.',
      );
    }

    return this.prisma.review.delete({
      where: { id },
    });
  }
}
