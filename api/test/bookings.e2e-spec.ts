import { randomUUID } from 'node:crypto';
import {
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';

import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

function getFutureNairobiDate(daysAhead = 7): string {
  const target = new Date(
    Date.now() + daysAhead * 24 * 60 * 60 * 1000,
  );

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(target);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
}

describe('Bookings API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  let patronToken: string;
  let secondPatronToken: string;
  let librarianToken: string;

  let patronId: number;
  let secondPatronId: number;
  let librarianId: number;

  let spaceId: number;
  let bookingDate: string;

  let firstBookingId: number;
  let secondBookingId: number;

  const createdUserIds: number[] = [];
  const createdSpaceIds: number[] = [];

  const password = 'E2EBookingPassword123!';

  function bookingPayload(
    startTime: string,
    endTime: string,
  ) {
    return {
      spaceId,
      date: bookingDate,
      startTime,
      endTime,
    };
  }

  function authHeader(token: string) {
    return {
      Authorization: `Bearer ${token}`,
    };
  }

  async function registerUser(
    email: string,
    name: string,
  ): Promise<number> {
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email,
        name,
        password,
      })
      .expect(201);

    const userId = response.body.id as number;
    createdUserIds.push(userId);

    return userId;
  }

  async function loginUser(email: string): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email,
        password,
      })
      .expect(201);

    return response.body.access_token as string;
  }

  beforeAll(async () => {
    // Refuse to run against the normal development database.
    const databaseUrl = process.env.DATABASE_URL;

    if (
      !databaseUrl ||
      new URL(databaseUrl).pathname !== '/library_management_test'
    ) {
      throw new Error(
        'Refusing to run booking E2E tests. ' +
        'DATABASE_URL must point to library_management_test.',
      );
    }

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    prisma = app.get(PrismaService);

    const uniqueId = randomUUID();

    const patronEmail = `e2e-patron-${uniqueId}@example.test`;
    const secondPatronEmail = `e2e-patron-two-${uniqueId}@example.test`;
    const librarianEmail = `e2e-librarian-${uniqueId}@example.test`;

    patronId = await registerUser(
      patronEmail,
      'E2E Test Patron',
    );

    secondPatronId = await registerUser(
      secondPatronEmail,
      'E2E Second Patron',
    );

    librarianId = await registerUser(
      librarianEmail,
      'E2E Test Librarian',
    );

    // Registration creates patrons by default.
    // Promote only this test account to librarian.
    await prisma.user.update({
      where: { id: librarianId },
      data: { role: 'LIBRARIAN' },
    });

    patronToken = await loginUser(patronEmail);
    secondPatronToken = await loginUser(secondPatronEmail);
    librarianToken = await loginUser(librarianEmail);

    const space = await prisma.space.create({
      data: {
        name: `E2E Study Space ${uniqueId}`,
        capacity: 4,
      },
    });

    spaceId = space.id;
    createdSpaceIds.push(spaceId);

    bookingDate = getFutureNairobiDate();
  }, 30000);

  afterAll(async () => {
    try {
      // Delete only the records created by this test suite.
      if (prisma && createdSpaceIds.length > 0) {
        await prisma.booking.deleteMany({
          where: {
            spaceId: {
              in: createdSpaceIds,
            },
          },
        });
      }

      if (prisma && createdUserIds.length > 0) {
        await prisma.user.deleteMany({
          where: {
            id: {
              in: createdUserIds,
            },
          },
        });
      }

      if (prisma && createdSpaceIds.length > 0) {
        await prisma.space.deleteMany({
          where: {
            id: {
              in: createdSpaceIds,
            },
          },
        });
      }
    } finally {
      if (prisma) {
        await prisma.$disconnect();
      }

      if (app) {
        await app.close();
      }
    }
  }, 30000);

  it('rejects access to personal bookings without authentication', async () => {
    await request(app.getHttpServer())
      .get('/bookings/mine')
      .expect(401);
  });

  it('prevents patrons from viewing all bookings', async () => {
    await request(app.getHttpServer())
      .get('/bookings')
      .set(authHeader(patronToken))
      .expect(403);
  });

  it('creates a confirmed booking for an authenticated patron', async () => {
    const response = await request(app.getHttpServer())
      .post('/bookings')
      .set(authHeader(patronToken))
      .send(bookingPayload('09:00', '10:00'))
      .expect(201);

    firstBookingId = response.body.id;

    expect(response.body).toMatchObject({
      userId: patronId,
      spaceId,
      status: 'CONFIRMED',
    });

    expect(response.body.space.name).toContain('E2E Study Space');
  });

  it('returns only the signed-in patron’s own bookings', async () => {
    const patronResponse = await request(app.getHttpServer())
      .get('/bookings/mine')
      .set(authHeader(patronToken))
      .expect(200);

    expect(
      patronResponse.body.some(
        (booking: { id: number }) => booking.id === firstBookingId,
      ),
    ).toBe(true);

    const secondPatronResponse = await request(app.getHttpServer())
      .get('/bookings/mine')
      .set(authHeader(secondPatronToken))
      .expect(200);

    expect(
      secondPatronResponse.body.some(
        (booking: { id: number }) => booking.id === firstBookingId,
      ),
    ).toBe(false);
  });

  it('rejects an overlapping confirmed booking', async () => {
    await request(app.getHttpServer())
      .post('/bookings')
      .set(authHeader(secondPatronToken))
      .send(bookingPayload('09:30', '10:30'))
      .expect(409);
  });

  it('rejects a booking whose end time is earlier than its start time', async () => {
    await request(app.getHttpServer())
      .post('/bookings')
      .set(authHeader(patronToken))
      .send(bookingPayload('11:00', '10:00'))
      .expect(400);
  });

  it('allows a patron to cancel their own confirmed booking', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/bookings/${firstBookingId}/cancel`)
      .set(authHeader(patronToken))
      .expect(200);

    expect(response.body.status).toBe('CANCELLED');
    expect(response.body.id).toBe(firstBookingId);
  });

  it('prevents a cancelled booking from being cancelled again', async () => {
    await request(app.getHttpServer())
      .patch(`/bookings/${firstBookingId}/cancel`)
      .set(authHeader(patronToken))
      .expect(409);
  });

  it('creates another booking for a different patron', async () => {
    const response = await request(app.getHttpServer())
      .post('/bookings')
      .set(authHeader(secondPatronToken))
      .send(bookingPayload('11:00', '12:00'))
      .expect(201);

    secondBookingId = response.body.id;

    expect(response.body).toMatchObject({
      userId: secondPatronId,
      spaceId,
      status: 'CONFIRMED',
    });
  });

  it('prevents a patron from cancelling another patron’s booking', async () => {
    await request(app.getHttpServer())
      .patch(`/bookings/${secondBookingId}/cancel`)
      .set(authHeader(patronToken))
      .expect(403);
  });

  it('allows a librarian to cancel another patron’s confirmed booking', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/bookings/${secondBookingId}/cancel`)
      .set(authHeader(librarianToken))
      .expect(200);

    expect(response.body.status).toBe('CANCELLED');
    expect(response.body.id).toBe(secondBookingId);
  });

  it('allows librarians to view all bookings', async () => {
    const response = await request(app.getHttpServer())
      .get('/bookings')
      .set(authHeader(librarianToken))
      .expect(200);

    expect(
      response.body.some(
        (booking: { id: number }) => booking.id === firstBookingId,
      ),
    ).toBe(true);

    expect(
      response.body.some(
        (booking: { id: number }) => booking.id === secondBookingId,
      ),
    ).toBe(true);
  });

  it('allows only one of two simultaneous overlapping bookings', async () => {
    const responses = await Promise.all([
      request(app.getHttpServer())
        .post('/bookings')
        .set(authHeader(patronToken))
        .send(bookingPayload('14:00', '15:00')),

      request(app.getHttpServer())
        .post('/bookings')
        .set(authHeader(secondPatronToken))
        .send(bookingPayload('14:30', '15:30')),
    ]);

    const statuses = responses.map((response) => response.status).sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);
  });
});
