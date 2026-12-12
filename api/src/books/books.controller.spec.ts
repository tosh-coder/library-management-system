import { BadRequestException } from '@nestjs/common';
import { BooksController } from './books.controller';
import { BooksService } from './books.service';

describe('BooksController', () => {
  const booksService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  let controller: BooksController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new BooksController(
      booksService as unknown as BooksService,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('creates a book through the service', async () => {
    const dto = {
      title: 'Test Book',
      author: 'Test Author',
      isbn: '9781234567890',
      publishedYear: 2024,
      totalCopies: 2,
      genreId: 1,
    };

    booksService.create.mockResolvedValue({ id: 10, ...dto });

    await expect(controller.create(dto)).resolves.toEqual({
      id: 10,
      ...dto,
    });

    expect(booksService.create).toHaveBeenCalledWith(dto);
  });

  it('uses default pagination when listing books', async () => {
    booksService.findAll.mockResolvedValue({ data: [], meta: {} });

    await controller.findAll();

    expect(booksService.findAll).toHaveBeenCalledWith(
      undefined,
      undefined,
      1,
      10,
    );
  });

  it('forwards genre, search and pagination filters', async () => {
    booksService.findAll.mockResolvedValue({ data: [], meta: {} });

    await controller.findAll('3', 'ocean', 2, 20);

    expect(booksService.findAll).toHaveBeenCalledWith(
      3,
      'ocean',
      2,
      20,
    );
  });

  it('clamps page and limit to permitted values', async () => {
    booksService.findAll.mockResolvedValue({ data: [], meta: {} });

    await controller.findAll(undefined, undefined, 0, 150);

    expect(booksService.findAll).toHaveBeenCalledWith(
      undefined,
      undefined,
      1,
      100,
    );

    await controller.findAll(undefined, undefined, 1, 0);

    expect(booksService.findAll).toHaveBeenLastCalledWith(
      undefined,
      undefined,
      1,
      1,
    );
  });

  it.each(['abc', '1.5', '0', '-2'])(
    'rejects invalid genre ID %s',
    (genreId) => {
      expect(() => controller.findAll(genreId)).toThrow(
        BadRequestException,
      );

      expect(booksService.findAll).not.toHaveBeenCalled();
    },
  );

  it('finds a book by ID', async () => {
    const book = { id: 5, title: 'Test Book' };
    booksService.findOne.mockResolvedValue(book);

    await expect(controller.findOne(5)).resolves.toEqual(book);

    expect(booksService.findOne).toHaveBeenCalledWith(5);
  });

  it('updates a book through the service', async () => {
    const dto = { title: 'Updated Book' };
    booksService.update.mockResolvedValue({ id: 5, ...dto });

    await expect(controller.update(5, dto)).resolves.toEqual({
      id: 5,
      ...dto,
    });

    expect(booksService.update).toHaveBeenCalledWith(5, dto);
  });

  it('removes a book through the service', async () => {
    booksService.remove.mockResolvedValue({ id: 5 });

    await expect(controller.remove(5)).resolves.toEqual({ id: 5 });

    expect(booksService.remove).toHaveBeenCalledWith(5);
  });
});
