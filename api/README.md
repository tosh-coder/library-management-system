# Library Management System – Backend

This folder contains the backend I developed for my Library Management System.

I used NestJS and TypeScript to build the API, with PostgreSQL for storing application data and Prisma ORM for database operations.

The backend handles most of the work behind the application, including user authentication, book management, borrowing requests, reviews, fines and library space reservations. It also checks user permissions and makes sure important operations follow the rules defined by the system.

## Technologies Used

These are the main tools and libraries used in the backend:

| Technology | Purpose |
|---|---|
| NestJS | Backend framework |
| TypeScript | Programming language |
| PostgreSQL | Relational database |
| Prisma ORM | Database queries and migrations |
| Passport.js and JWT | Authentication |
| class-validator | Request validation |
| class-transformer | Data transformation |
| Jest | Automated testing |
| Oxlint | Code quality checks |

## Project Structure

I organised the backend into separate modules so that each part of the application has its own controllers, services and related files.

```text
api/
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── auth/
│   ├── bookings/
│   ├── books/
│   ├── borrow-requests/
│   ├── genres/
│   ├── prisma/
│   ├── reviews/
│   ├── users/
│   ├── app.module.ts
│   └── main.ts
├── test/
├── .env.example
└── README.md
```

## Setting Up the Backend

### Requirements

Before running the API, make sure you have:

- Node.js and npm.
- PostgreSQL.
- Git.

### 1. Install Dependencies

From the `api` directory, run:

```bash
npm install
```

### 2. Configure Environment Variables

Create a local environment file:

```bash
cp .env.example .env
```

Open `.env` and configure your database connection and JWT secret.

```env
DATABASE_URL="postgresql://DB_USER:DB_PASSWORD@localhost:5432/library_management?schema=public"
JWT_SECRET="YOUR_OWN_LONG_RANDOM_SECRET"
```

Replace the example database details with your actual PostgreSQL username, password and database name.

You can generate a random JWT secret using:

```bash
openssl rand -hex 32
```

Keep your actual `.env` file private. It should not be uploaded to GitHub.

### 3. Set Up the Database

The database structure is defined in `prisma/schema.prisma`.

To create the database tables and apply the migrations, run:

```bash
npx prisma migrate dev
```

Generate the Prisma client:

```bash
npx prisma generate
```

Add the sample records:

```bash
npx prisma db seed
```

The seed script creates demonstration users, genres, books and library spaces.

### 4. Start the API

For development, run:

```bash
npm run start:dev
```

The API normally runs at:

```text
http://localhost:3000
```

The port can also be configured using the `PORT` environment variable.

For a production build, run:

```bash
npm run build
npm run start:prod
```

## Authentication and User Roles

I used JWT authentication to protect endpoints that require a signed-in user.

Users can register and log in through the authentication controller. After a successful login, the API returns an access token that the frontend sends with protected requests.

The expected request header is:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

The system has two user roles:

| Role | Description |
|---|---|
| PATRON | Can use the regular library services and manage personal records. |
| LIBRARIAN | Has additional permissions for managing library records and activities. |

I used authentication guards and role guards to check these permissions on the backend. This is important because access restrictions should not depend only on whether a button or page is visible in the frontend.

Login requests are also rate limited to five attempts per minute.

## API Endpoints

The following sections describe the main endpoints available in the application.

All endpoints are relative to:

```text
http://localhost:3000
```

### 1. Authentication and User Profile

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Create a user account. |
| POST | `/auth/login` | Public | Sign in and receive an access token. |
| GET | `/users/profile` | Authenticated | Retrieve the signed-in user's profile. |

The profile endpoint returns information about the authenticated user, including their ID, email and role.

### 2. Books

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/books` | Public | Retrieve the book catalogue. |
| GET | `/books/:id` | Public | Retrieve a particular book. |
| POST | `/books` | Librarian | Add a new book. |
| PATCH | `/books/:id` | Librarian | Update book information. |
| DELETE | `/books/:id` | Librarian | Remove a book. |

The catalogue supports several query parameters:

| Parameter | Purpose |
|---|---|
| `search` | Search by title or author. |
| `genreId` | Filter by genre. |
| `page` | Select the results page. |
| `limit` | Set the number of results per page. |

For example:

```http
GET /books?search=things&page=1&limit=12
```

The maximum page size is 100 books.

### 3. Genres

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/genres` | Public | List all genres. |
| GET | `/genres/:id` | Public | Retrieve one genre. |
| POST | `/genres` | Librarian | Create a genre. |
| PATCH | `/genres/:id` | Librarian | Update a genre. |
| DELETE | `/genres/:id` | Librarian | Delete a genre. |

Genres are used to organise the books in the catalogue.

### 4. Reviews and Ratings

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/reviews/books/:bookId` | Public | Retrieve reviews for a book. |
| POST | `/reviews/books/:bookId` | Authenticated | Submit a review. |
| PATCH | `/reviews/:id` | Review owner | Edit a review. |
| DELETE | `/reviews/:id` | Review owner or librarian | Delete a review. |

A review accepts a rating and an optional comment.

Example request:

```json
{
  "rating": 5,
  "comment": "An excellent book."
}
```

Ratings must be whole numbers between 1 and 5.

Each user can review a particular book only once. Attempting to submit another review for the same book results in a conflict response.

The review endpoint supports pagination through the `page` and `limit` query parameters.

For example:

```http
GET /reviews/books/1?page=1&limit=10
```

The response includes the reviews, average rating, total review count and pagination information. The maximum page size is 50.

### 5. Borrowing Requests

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/borrow-requests` | Authenticated | Submit a borrowing request. |
| GET | `/borrow-requests/mine` | Authenticated | View personal borrowing requests. |
| GET | `/borrow-requests` | Librarian | View all borrowing requests. |
| PATCH | `/borrow-requests/:id` | Librarian | Change a borrowing status. |

A user can request a single book:

```json
{
  "bookId": 1
}
```

Or submit several books together:

```json
{
  "bookIds": [1, 2, 3]
}
```

Librarians can filter requests by status:

```http
GET /borrow-requests?status=PENDING
```

The borrowing process uses the following statuses:

- `PENDING`
- `APPROVED`
- `BORROWED`
- `OVERDUE`
- `RETURNED`
- `REJECTED`

The backend does not allow arbitrary changes between these statuses.

| Current status | Allowed next statuses |
|---|---|
| PENDING | APPROVED, REJECTED |
| APPROVED | BORROWED, REJECTED |
| BORROWED | OVERDUE, RETURNED |
| OVERDUE | RETURNED |
| RETURNED | No further changes |
| REJECTED | No further changes |

When a request becomes `BORROWED`, the system assigns a due date 14 days from the borrowing date.

The service also checks available book copies before allowing a request to acquire a copy.

#### Fine Calculation

The application uses a daily fine rate of KES 10.

```text
Fine = Number of late days × KES 10
```

Late days are rounded up to whole days. When a book is returned, the backend calculates the applicable fine using its due date and return date.

### 6. Library Space Bookings

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/bookings` | Authenticated | Create a space reservation. |
| GET | `/bookings/mine` | Authenticated | View personal reservations. |
| GET | `/bookings` | Librarian | View all reservations. |
| PATCH | `/bookings/:id/cancel` | Booking owner or librarian | Cancel a confirmed reservation. |

A booking can be submitted using a space name:

```json
{
  "space": "Study Room A",
  "date": "YYYY-MM-DD",
  "startTime": "09:00",
  "endTime": "10:00"
}
```

Alternatively, the request can use `spaceId` instead of `space`. Exactly one of these identifiers must be supplied.

The date uses the `YYYY-MM-DD` format, while times use the 24-hour `HH:mm` format.

The backend checks that:

- The selected space exists.
- The date is valid and not in the past.
- The start time is in the future.
- The end time is later than the start time.
- The requested period does not overlap another confirmed booking.

Booking dates and times are converted using the `Africa/Nairobi` time zone.

I used PostgreSQL transaction-scoped advisory locks when checking and creating bookings. This helps prevent two simultaneous requests for the same space from both being accepted.

When another confirmed booking occupies the requested time, the API returns `409 Conflict`.

#### Cancelling a Booking

A patron can cancel their own confirmed reservation. A librarian can cancel a confirmed reservation belonging to any patron.

Example:

```http
PATCH /bookings/1/cancel
Authorization: Bearer YOUR_ACCESS_TOKEN
```

No request body is required.

Bookings use two statuses:

- `CONFIRMED`
- `CANCELLED`

A cancelled booking cannot be cancelled again.

## Database Structure

The main Prisma models used in this project are:

| Model | Description |
|---|---|
| User | Stores user accounts and roles. |
| Genre | Stores book categories. |
| Book | Contains book information and inventory details. |
| Review | Stores book ratings and comments. |
| BorrowRequest | Tracks borrowing requests, due dates, returns and fines. |
| Space | Stores information about library spaces. |
| Booking | Stores reservations made by patrons. |

The database also has constraints to help maintain data consistency. These include unique email addresses, unique ISBNs, one review per user for each book, and a rating range between 1 and 5.

## Request Validation and Error Responses

I configured a global NestJS `ValidationPipe` to validate incoming request data.

It also rejects properties that are not part of the expected DTO, helping prevent unexpected input from reaching the application services.

Some common HTTP response codes used by the API are:

| Code | Meaning |
|---|---|
| 400 | Invalid input or validation error. |
| 401 | Authentication is missing or invalid. |
| 403 | The user does not have permission. |
| 404 | The requested record was not found. |
| 409 | A conflict occurred, such as an occupied booking slot or invalid status transition. |

These responses allow the frontend to display useful messages when an operation cannot be completed.

## Running the Tests

I used Jest to test the backend services, controllers and business rules.

To run the test suite:

```bash
npm test -- --runInBand
```

To run linting:

```bash
npm run lint
```

To compile the backend:

```bash
npm run build
```

To validate the Prisma schema:

```bash
npx prisma validate
```

To check the migration status:

```bash
npx prisma migrate status
```

End-to-end tests can be run using:

```bash
npm run test:e2e
```

The automated tests cover authentication, books, genres, reviews, borrowing rules, fine calculation, booking operations and booking-time validation.

## A Note About Development

I worked on the backend in separate modules so that authentication, books, borrowing, reviews and reservations could be developed and tested independently.

As the application grew, I added database constraints, validation rules and transaction handling to protect important operations, especially borrowing and space reservations.

The backend is connected to the React client through REST API endpoints. Its main purpose is to keep the application's data and business rules in one place rather than relying on frontend checks alone.

For an overview of the entire project and instructions for running both the frontend and backend, see the main `README.md` in the repository root.
