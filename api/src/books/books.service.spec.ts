import { Test, TestingModule } from '@nestjs/testing';
import { BooksService } from './books.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('BooksService', () => {
  let service: BooksService;
  let prisma: {
    book: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
    };
  };

  const book = {
    id: 1,
    title: 'The Ocean Between Us',
    author: 'Test Author',
    isbn: '9781234567890',
    publishedYear: 2024,
    totalCopies: 2,
    available: true,
    genreId: 3,
    genre: { id: 3, name: 'Fiction' },
  };

  beforeEach(async () => {
    prisma = {
      book: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BooksService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<BooksService>(BooksService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('creates a book and includes its genre', async () => {
      const input = {
        title: 'The Ocean Between Us',
        author: 'Test Author',
        isbn: '9781234567890',
        publishedYear: 2024,
        totalCopies: 2,
        genreId: 3,
      };

      prisma.book.create.mockResolvedValue(book);

      const result = await service.create(input);

      expect(prisma.book.create).toHaveBeenCalledWith({
        data: input,
        include: { genre: true },
      });
      expect(result).toEqual(book);
    });
  });

  describe('findAll', () => {
    it('filters by genre and search term and applies pagination', async () => {
      prisma.book.findMany.mockResolvedValue([book]);
      prisma.book.count.mockResolvedValue(11);

      const result = await service.findAll(3, 'ocean', 2, 5);

      expect(prisma.book.findMany).toHaveBeenCalledWith({
        where: {
          genreId: 3,
          OR: [
            {
              title: {
                contains: 'ocean',
                mode: 'insensitive',
              },
            },
            {
              author: {
                contains: 'ocean',
                mode: 'insensitive',
              },
            },
          ],
        },
        include: { genre: true },
        skip: 5,
        take: 5,
        orderBy: { id: 'asc' },
      });

      expect(prisma.book.count).toHaveBeenCalledWith({
        where: {
          genreId: 3,
          OR: [
            {
              title: {
                contains: 'ocean',
                mode: 'insensitive',
              },
            },
            {
              author: {
                contains: 'ocean',
                mode: 'insensitive',
              },
            },
          ],
        },
      });

      expect(result).toEqual({
        data: [book],
        meta: {
          total: 11,
          page: 2,
          limit: 5,
          totalPages: 3,
        },
      });
    });

    it('uses default pagination when no filters are supplied', async () => {
      prisma.book.findMany.mockResolvedValue([]);
      prisma.book.count.mockResolvedValue(0);

      const result = await service.findAll();

      expect(prisma.book.findMany).toHaveBeenCalledWith({
        where: {},
        include: { genre: true },
        skip: 0,
        take: 10,
        orderBy: { id: 'asc' },
      });

      expect(result.meta).toEqual({
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });
    });
  });

  describe('findOne', () => {
    it('returns a book with its genre', async () => {
      prisma.book.findUnique.mockResolvedValue(book);

      const result = await service.findOne(1);

      expect(prisma.book.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: { genre: true },
      });
      expect(result).toEqual(book);
    });

    it('throws when the book does not exist', async () => {
      prisma.book.findUnique.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('updates an existing book', async () => {
      const updatedBook = { ...book, title: 'Updated Book Title' };
      const input = { title: 'Updated Book Title' };

      prisma.book.findUnique.mockResolvedValue(book);
      prisma.book.update.mockResolvedValue(updatedBook);

      const result = await service.update(1, input);

      expect(prisma.book.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: input,
        include: { genre: true },
      });
      expect(result).toEqual(updatedBook);
    });

    it('does not update a book that does not exist', async () => {
      prisma.book.findUnique.mockResolvedValue(null);

      await expect(
        service.update(99, { title: 'Updated Book Title' }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(prisma.book.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('deletes an existing book', async () => {
      prisma.book.findUnique.mockResolvedValue(book);
      prisma.book.delete.mockResolvedValue(book);

      const result = await service.remove(1);

      expect(prisma.book.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
      expect(result).toEqual(book);
    });

    it('does not delete a book that does not exist', async () => {
      prisma.book.findUnique.mockResolvedValue(null);

      await expect(service.remove(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(prisma.book.delete).not.toHaveBeenCalled();
    });
  });
});
