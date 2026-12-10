import { GUARDS_METADATA } from '@nestjs/common/constants';

import { GenresController } from './genres.controller';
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
      expect(getHandlerMetadata(methodName, GUARDS_METADATA)).toBeUndefined();
      expect(getHandlerMetadata(methodName, ROLES_KEY)).toBeUndefined();
    },
  );
});
