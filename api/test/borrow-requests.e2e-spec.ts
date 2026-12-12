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

describe('Borrow Requests API (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  let patronToken: string;
  let secondPatronToken: string;
  let librarianToken: string;

  let patronId: number;
  let secondPatronId: number;
  let librarianId: number;

  let genreId: number;

  let mainBookId: number;
  let overdueBookId: number;
  let batchBookOneId: number;
  let batchBookTwoId: number;

  let firstRequestId: number;
  let overdueRequestId: number;
  let batchRequestIds: number[] = [];

  const createdUserIds: number[] = [];
  const createdBookIds: number[] = [];

  const password = 'E2EBorrowPassword123!';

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

  function authHeader(token: string) {
    return {
      Authorization: `Bearer ${token}`,
    };
  }

  async function createTestBook(
    title: string,
    totalCopies = 1,
  ): Promise<number> {
    const isbn =
      `9${Date.now()}${String(createdBookIds.length + 1).padStart(2, '0')}`
        .slice(-13);

    const book = await prisma.book.create({
      data: {
        title,
        author: 'E2E Test Author',
        isbn,
        publishedYear: 2025,
        totalCopies,
        available: true,
        genreId,
      },
    });

    createdBookIds.push(book.id);
    return book.id;
  }

  beforeAll(async () => {
    const databaseUrl = process.env.DATABASE_URL;

    if (
      !databaseUrl ||
      new URL(databaseUrl).pathname !== '/library_management_test'
    ) {
      throw new Error(
        'Refusing to run borrowing E2E tests. ' +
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

    const patronEmail = `e2e-borrow-patron-${uniqueId}@example.test`;
    const secondPatronEmail = `e2e-borrow-patron-two-${uniqueId}@example.test`;
    const librarianEmail = `e2e-borrow-librarian-${uniqueId}@example.test`;

    patronId = await registerUser(
      patronEmail,
      'E2E Borrowing Patron',
    );

    secondPatronId = await registerUser(
      secondPatronEmail,
      'E2E Second Borrowing Patron',
    );

    librarianId = await registerUser(
      librarianEmail,
      'E2E Borrowing Librarian',
    );

    await prisma.user.update({
      where: { id: librarianId },
      data: { role: 'LIBRARIAN' },
    });

    patronToken = await loginUser(patronEmail);
    secondPatronToken = await loginUser(secondPatronEmail);
    librarianToken = await loginUser(librarianEmail);

    const genre = await prisma.genre.create({
      data: {
        name: `E2E Borrowing Genre ${uniqueId}`,
      },
    });

    genreId = genre.id;

    mainBookId = await createTestBook('E2E Main Borrowing Book');
    overdueBookId = await createTestBook('E2E Overdue Test Book');
    batchBookOneId = await createTestBook('E2E Batch Book One');
    batchBookTwoId = await createTestBook('E2E Batch Book Two');
  }, 30000);

  afterAll(async () => {
    try {
      // Remove only borrowing requests belonging to these test users
      // or referring to books created by this test suite.
      if (
        prisma &&
        (createdUserIds.length > 0 || createdBookIds.length > 0)
      ) {
        await prisma.borrowRequest.deleteMany({
          where: {
            OR: [
              ...(createdUserIds.length > 0
                ? [{ userId: { in: createdUserIds } }]
                : []),
              ...(createdBookIds.length > 0
                ? [{ bookId: { in: createdBookIds } }]
                : []),
            ],
          },
        });
      }

      if (prisma && createdBookIds.length > 0) {
        await prisma.book.deleteMany({
          where: {
            id: { in: createdBookIds },
          },
        });
      }

      if (prisma && genreId) {
        await prisma.genre.delete({
          where: { id: genreId },
        });
      }

      if (prisma && createdUserIds.length > 0) {
        await prisma.user.deleteMany({
          where: {
            id: { in: createdUserIds },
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

  it('requires authentication to submit a borrowing request', async () => {
    await request(app.getHttpServer())
      .post('/borrow-requests')
      .send({ bookId: mainBookId })
      .expect(401);
  });

  it('prevents patrons from viewing all borrowing requests', async () => {
    await request(app.getHttpServer())
      .get('/borrow-requests')
      .set(authHeader(patronToken))
      .expect(403);
  });

  it('creates a pending borrowing request for a patron', async () => {
    const response = await request(app.getHttpServer())
      .post('/borrow-requests')
      .set(authHeader(patronToken))
      .send({ bookId: mainBookId })
      .expect(201);

    expect(response.body).toHaveLength(1);

    firstRequestId = response.body[0].id;

    expect(response.body[0]).toMatchObject({
      userId: patronId,
      bookId: mainBookId,
      status: 'PENDING',
    });
  });

  it('returns only borrowing requests belonging to the signed-in patron', async () => {
    const patronResponse = await request(app.getHttpServer())
      .get('/borrow-requests/mine')
      .set(authHeader(patronToken))
      .expect(200);

    expect(
      patronResponse.body.some(
        (item: { id: number }) => item.id === firstRequestId,
      ),
    ).toBe(true);

    const secondPatronResponse = await request(app.getHttpServer())
      .get('/borrow-requests/mine')
      .set(authHeader(secondPatronToken))
      .expect(200);

    expect(
      secondPatronResponse.body.some(
        (item: { id: number }) => item.id === firstRequestId,
      ),
    ).toBe(false);
  });

  it('rejects a duplicate active request for the same book', async () => {
    await request(app.getHttpServer())
      .post('/borrow-requests')
      .set(authHeader(patronToken))
      .send({ bookId: mainBookId })
      .expect(409);
  });

  it('rejects duplicate book IDs in one submission', async () => {
    await request(app.getHttpServer())
      .post('/borrow-requests')
      .set(authHeader(patronToken))
      .send({
        bookIds: [batchBookOneId, batchBookOneId],
      })
      .expect(400);
  });

  it('allows librarians to filter borrowing requests by status', async () => {
    const response = await request(app.getHttpServer())
      .get('/borrow-requests?status=PENDING')
      .set(authHeader(librarianToken))
      .expect(200);

    expect(
      response.body.some(
        (item: { id: number }) => item.id === firstRequestId,
      ),
    ).toBe(true);
  });

  it('prevents patrons from changing borrowing statuses', async () => {
    await request(app.getHttpServer())
      .patch(`/borrow-requests/${firstRequestId}`)
      .set(authHeader(patronToken))
      .send({ status: 'APPROVED' })
      .expect(403);
  });

  it('rejects an invalid borrowing status transition', async () => {
    await request(app.getHttpServer())
      .patch(`/borrow-requests/${firstRequestId}`)
      .set(authHeader(librarianToken))
      .send({ status: 'BORROWED' })
      .expect(409);
  });

  it('allows a librarian to approve a pending request', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/borrow-requests/${firstRequestId}`)
      .set(authHeader(librarianToken))
      .send({ status: 'APPROVED' })
      .expect(200);

    expect(response.body.status).toBe('APPROVED');

    const book = await prisma.book.findUniqueOrThrow({
      where: { id: mainBookId },
    });

    expect(book.available).toBe(false);
  });

  it('prevents another patron from requesting a book with no available copies', async () => {
    await request(app.getHttpServer())
      .post('/borrow-requests')
      .set(authHeader(secondPatronToken))
      .send({ bookId: mainBookId })
      .expect(409);
  });

  it('marks an approved request as borrowed and assigns a 14-day due date', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/borrow-requests/${firstRequestId}`)
      .set(authHeader(librarianToken))
      .send({ status: 'BORROWED' })
      .expect(200);

    expect(response.body.status).toBe('BORROWED');
    expect(response.body.dueDate).toBeTruthy();

    const dueDate = new Date(response.body.dueDate).getTime();
    const remainingTime = dueDate - Date.now();

    const fourteenDays = 14 * 24 * 60 * 60 * 1000;

    expect(remainingTime).toBeGreaterThan(13 * 24 * 60 * 60 * 1000);
    expect(remainingTime).toBeLessThanOrEqual(fourteenDays + 5000);
  });

  it('does not allow a request to be marked overdue before its due date', async () => {
    await request(app.getHttpServer())
      .patch(`/borrow-requests/${firstRequestId}`)
      .set(authHeader(librarianToken))
      .send({ status: 'OVERDUE' })
      .expect(409);
  });

  it('allows a librarian to return a borrowed book and releases its copy', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/borrow-requests/${firstRequestId}`)
      .set(authHeader(librarianToken))
      .send({ status: 'RETURNED' })
      .expect(200);

    expect(response.body.status).toBe('RETURNED');
    expect(response.body.returnedAt).toBeTruthy();
    expect(response.body.fineAmount).toBe(0);

    const book = await prisma.book.findUniqueOrThrow({
      where: { id: mainBookId },
    });

    expect(book.available).toBe(true);
  });

  it('allows another patron to request the book after it has been returned', async () => {
    const response = await request(app.getHttpServer())
      .post('/borrow-requests')
      .set(authHeader(secondPatronToken))
      .send({ bookId: mainBookId })
      .expect(201);

    expect(response.body[0].status).toBe('PENDING');
    expect(response.body[0].userId).toBe(secondPatronId);
  });

  it('supports submitting multiple distinct books in one request', async () => {
    const response = await request(app.getHttpServer())
      .post('/borrow-requests')
      .set(authHeader(patronToken))
      .send({
        bookIds: [batchBookOneId, batchBookTwoId],
      })
      .expect(201);

    expect(response.body).toHaveLength(2);

    expect(
      response.body.map((item: { bookId: number }) => item.bookId).sort(
        (a: number, b: number) => a - b,
      ),
    ).toEqual([batchBookOneId, batchBookTwoId].sort((a, b) => a - b));

    batchRequestIds = response.body.map(
      (item: { id: number }) => item.id,
    );
  });

  it('allows a librarian to reject a pending request', async () => {
    const response = await request(app.getHttpServer())
      .patch(`/borrow-requests/${batchRequestIds[0]}`)
      .set(authHeader(librarianToken))
      .send({ status: 'REJECTED' })
      .expect(200);

    expect(response.body.status).toBe('REJECTED');

    const book = await prisma.book.findUniqueOrThrow({
      where: { id: batchBookOneId },
    });

    expect(book.available).toBe(true);
  });

  it('does not allow a rejected request to be approved later', async () => {
    await request(app.getHttpServer())
      .patch(`/borrow-requests/${batchRequestIds[0]}`)
      .set(authHeader(librarianToken))
      .send({ status: 'APPROVED' })
      .expect(409);
  });

  it('calculates late fines when an overdue book is returned', async () => {
    const createResponse = await request(app.getHttpServer())
      .post('/borrow-requests')
      .set(authHeader(secondPatronToken))
      .send({ bookId: overdueBookId })
      .expect(201);

    overdueRequestId = createResponse.body[0].id;

    await request(app.getHttpServer())
      .patch(`/borrow-requests/${overdueRequestId}`)
      .set(authHeader(librarianToken))
      .send({ status: 'APPROVED' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/borrow-requests/${overdueRequestId}`)
      .set(authHeader(librarianToken))
      .send({ status: 'BORROWED' })
      .expect(200);

    // Move only this test request's due date into the past.
    await prisma.borrowRequest.update({
      where: { id: overdueRequestId },
      data: {
        dueDate: new Date(Date.now() - 26 * 60 * 60 * 1000),
      },
    });

    const overdueResponse = await request(app.getHttpServer())
      .patch(`/borrow-requests/${overdueRequestId}`)
      .set(authHeader(librarianToken))
      .send({ status: 'OVERDUE' })
      .expect(200);

    expect(overdueResponse.body.status).toBe('OVERDUE');

    const returnedResponse = await request(app.getHttpServer())
      .patch(`/borrow-requests/${overdueRequestId}`)
      .set(authHeader(librarianToken))
      .send({ status: 'RETURNED' })
      .expect(200);

    expect(returnedResponse.body.status).toBe('RETURNED');
    expect(returnedResponse.body.fineAmount).toBe(20);
    expect(returnedResponse.body.returnedAt).toBeTruthy();
  });
});
