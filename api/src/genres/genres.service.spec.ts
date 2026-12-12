import { Test, TestingModule } from '@nestjs/testing';
import { GenresService } from './genres.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';

describe('GenresService', () => {
  let service: GenresService;
  let prisma: {
    genre: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };

  const genre = {
    id: 1,
    name: 'Science Fiction',
    books: [],
  };

  beforeEach(async () => {
    prisma = {
      genre: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GenresService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<GenresService>(GenresService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('creates a genre', async () => {
      const input = { name: 'Science Fiction' };
      prisma.genre.create.mockResolvedValue(genre);

      const result = await service.create(input);

      expect(prisma.genre.create).toHaveBeenCalledWith({
        data: input,
      });
      expect(result).toEqual(genre);
    });
  });

  describe('findAll', () => {
    it('returns genres with their book counts', async () => {
      const genres = [
        {
          id: 1,
          name: 'Science Fiction',
          _count: { books: 4 },
        },
      ];

      prisma.genre.findMany.mockResolvedValue(genres);

      const result = await service.findAll();

      expect(prisma.genre.findMany).toHaveBeenCalledWith({
        include: {
          _count: {
            select: { books: true },
          },
        },
      });
      expect(result).toEqual(genres);
    });
  });

  describe('findOne', () => {
    it('returns a genre with its books', async () => {
      prisma.genre.findUnique.mockResolvedValue(genre);

      const result = await service.findOne(1);

      expect(prisma.genre.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: { books: true },
      });
      expect(result).toEqual(genre);
    });

    it('throws when the genre does not exist', async () => {
      prisma.genre.findUnique.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('updates an existing genre', async () => {
      const updatedGenre = { ...genre, name: 'Updated Genre' };
      const input = { name: 'Updated Genre' };

      prisma.genre.findUnique.mockResolvedValue(genre);
      prisma.genre.update.mockResolvedValue(updatedGenre);

      const result = await service.update(1, input);

      expect(prisma.genre.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: input,
      });
      expect(result).toEqual(updatedGenre);
    });

    it('does not update a genre that does not exist', async () => {
      prisma.genre.findUnique.mockResolvedValue(null);

      await expect(
        service.update(99, { name: 'Updated Genre' }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(prisma.genre.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('deletes an existing genre', async () => {
      prisma.genre.findUnique.mockResolvedValue(genre);
      prisma.genre.delete.mockResolvedValue(genre);

      const result = await service.remove(1);

      expect(prisma.genre.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
      expect(result).toEqual(genre);
    });

    it('does not delete a genre that does not exist', async () => {
      prisma.genre.findUnique.mockResolvedValue(null);

      await expect(service.remove(99)).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(prisma.genre.delete).not.toHaveBeenCalled();
    });
  });
});
