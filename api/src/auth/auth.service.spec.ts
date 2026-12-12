import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: {
      findUnique: jest.Mock;
      create: jest.Mock;
    };
  };
  let jwtService: {
    signAsync: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    };

    jwtService = {
      signAsync: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    it('creates a user and stores a hashed password', async () => {
      const input = {
        email: 'reader@example.com',
        name: 'Test Reader',
        password: 'StrongPassword123!',
      };

      const createdUser = {
        id: 1,
        email: input.email,
        name: input.name,
        role: 'PATRON',
        createdAt: new Date(),
      };

      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue(createdUser);

      const result = await service.register(input);

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: input.email },
      });

      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          email: input.email,
          name: input.name,
          password: expect.any(String),
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          createdAt: true,
        },
      });

      const createCall = prisma.user.create.mock.calls[0][0] as {
        data: { password: string };
      };

      expect(createCall.data.password).not.toBe(input.password);
      expect(
        await bcrypt.compare(input.password, createCall.data.password),
      ).toBe(true);
      expect(result).toEqual(createdUser);
    });

    it('rejects registration when the email is already registered', async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'reader@example.com',
      });

      await expect(
        service.register({
          email: 'reader@example.com',
          name: 'Test Reader',
          password: 'StrongPassword123!',
        }),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('rejects an email that does not belong to an existing user', async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({
          email: 'missing@example.com',
          password: 'StrongPassword123!',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('rejects an incorrect password', async () => {
      const passwordHash = await bcrypt.hash('CorrectPassword123!', 10);

      prisma.user.findUnique.mockResolvedValue({
        id: 1,
        email: 'reader@example.com',
        role: 'PATRON',
        password: passwordHash,
      });

      await expect(
        service.login({
          email: 'reader@example.com',
          password: 'WrongPassword123!',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('returns a signed access token for valid credentials', async () => {
      const passwordHash = await bcrypt.hash('CorrectPassword123!', 10);

      prisma.user.findUnique.mockResolvedValue({
        id: 7,
        email: 'reader@example.com',
        role: 'PATRON',
        password: passwordHash,
      });

      jwtService.signAsync.mockResolvedValue('test-access-token');

      const result = await service.login({
        email: 'reader@example.com',
        password: 'CorrectPassword123!',
      });

      expect(jwtService.signAsync).toHaveBeenCalledWith({
        sub: 7,
        email: 'reader@example.com',
        role: 'PATRON',
      });

      expect(result).toEqual({
        access_token: 'test-access-token',
      });
    });
  });
});
