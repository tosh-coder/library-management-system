import { GUARDS_METADATA } from '@nestjs/common/constants';
import { GenresController } from './genres.controller';
import { GenresService } from './genres.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { ROLES_KEY } from '../auth/decorators/roles.decorator';

function getHandlerMetadata(methodName: string, metadataKey: string) {
  const descriptor = Object.getOwnPropertyDescriptor(
    GenresController.prototype,
    methodName,
  );

  if (!descriptor) {
    throw new Error(`Handler ${methodName} was not found`);
  }

  return Reflect.getMetadata(metadataKey, descriptor.value);
}

describe('GenresController', () => {
  const genresService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  let controller: GenresController;

  beforeEach(() => {
    jest.clearAllMocks();

    controller = new GenresController(
      genresService as unknown as GenresService,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('creates a genre through the service', async () => {
    const dto = { name: 'Science Fiction' };
    genresService.create.mockResolvedValue({ id: 1, ...dto });

    await expect(controller.create(dto)).resolves.toEqual({
      id: 1,
      ...dto,
    });

    expect(genresService.create).toHaveBeenCalledWith(dto);
  });

  it('returns all genres', async () => {
    const genres = [{ id: 1, name: 'Science Fiction' }];
    genresService.findAll.mockResolvedValue(genres);

    await expect(controller.findAll()).resolves.toEqual(genres);

    expect(genresService.findAll).toHaveBeenCalledTimes(1);
  });

  it('finds a genre by ID', async () => {
    const genre = { id: 2, name: 'History' };
    genresService.findOne.mockResolvedValue(genre);

    await expect(controller.findOne(2)).resolves.toEqual(genre);

    expect(genresService.findOne).toHaveBeenCalledWith(2);
  });

  it('updates a genre through the service', async () => {
    const dto = { name: 'Updated Genre' };
    const updatedGenre = { id: 2, ...dto };

    genresService.update.mockResolvedValue(updatedGenre);

    await expect(controller.update(2, dto)).resolves.toEqual(updatedGenre);

    expect(genresService.update).toHaveBeenCalledWith(2, dto);
  });

  it('removes a genre through the service', async () => {
    genresService.remove.mockResolvedValue({ id: 2 });

    await expect(controller.remove(2)).resolves.toEqual({ id: 2 });

    expect(genresService.remove).toHaveBeenCalledWith(2);
  });
});

describe('GenresController access control', () => {
  const protectedHandlers = ['create', 'update', 'remove'];
  const publicHandlers = ['findAll', 'findOne'];

  it.each(protectedHandlers)(
    '%s requires JWT authentication and librarian role',
    (methodName) => {
      expect(getHandlerMetadata(methodName, GUARDS_METADATA)).toEqual([
        JwtAuthGuard,
        RolesGuard,
      ]);

      expect(getHandlerMetadata(methodName, ROLES_KEY)).toEqual([
        'LIBRARIAN',
      ]);
    },
  );

  it.each(publicHandlers)(
    '%s remains publicly accessible',
    (methodName) => {
      expect(
        getHandlerMetadata(methodName, GUARDS_METADATA),
      ).toBeUndefined();

      expect(
        getHandlerMetadata(methodName, ROLES_KEY),
      ).toBeUndefined();
    },
  );
});
