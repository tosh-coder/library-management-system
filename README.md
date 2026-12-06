
# Library Management System

A library management system I built to make it easier to manage books, borrowing requests, and library space reservations.

The project brings together a React frontend and a NestJS backend, with PostgreSQL handling the data through Prisma ORM.

Users can explore the book catalogue, search for books, manage their reading lists, request books, and reserve library spaces. Librarians have additional access to manage borrowing requests, track returns, calculate fines, and view bookings.

## Technologies Used

**Backend**
- NestJS and TypeScript
- PostgreSQL
- Prisma ORM
- JWT authentication and Passport.js
- Jest for testing

**Frontend**
- React
- JavaScript
- Vite
- React Router
- CSS
- LocalStorage

## What the Application Can Do

### Browse Books
- View books available in the library.
- Search by book title or author.
- Filter books by genre.
- Sort the catalogue by title or author.
- Open individual book pages to see more details.
- Check book availability.

### User Accounts
- Create an account and log in.
- Authenticate users using JWT.
- Protect pages that require login.
- Separate patron and librarian permissions.
- Log out securely from the application.

### Reading Lists
- Add books to a personal reading list.
- Avoid adding the same book more than once.
- Remove individual books or clear the entire list.
- Keep saved books after refreshing the page.
- Use a reading list without logging in.
- Merge a guest reading list with an account after login.

### Borrowing and Returns
- Submit requests for one or more books.
- View personal borrowing requests.
- Let librarians view and manage all requests.
- Update borrowing statuses.
- Automatically assign a 14-day borrowing period when a request is marked as borrowed.
- Record when books are returned.
- Calculate fines for overdue returns.

### Library Space Reservations
- Choose a library space to reserve.
- Select a date and time.
- Check that the end time is later than the start time.
- Prevent overlapping confirmed bookings.
- View personal reservations.
- Allow librarians to see all reservations.
- Return a `409 Conflict` response when someone tries to book an already reserved time slot.

### Librarian Features
- Access pages restricted to librarians.
- Review and update borrowing requests.
- Track return dates and outstanding fines.
- View reservations with patron and space details.

## How Fines Are Calculated

The system uses a daily fine rate of **KES 10**.

- Books returned on or before their due date have no fine.
- Late days are rounded up to whole days.
- The fine is calculated using:

`Fine = Number of late days × KES 10`

For example, returning a book one day late results in a fine of KES 10.

## API Endpoints

The backend runs at:

`http://localhost:3000`

### Borrow Requests

| Method | Endpoint | Access |
|---|---|---|
| POST | `/borrow-requests` | Logged-in users |
| GET | `/borrow-requests/mine` | Logged-in users |
| GET | `/borrow-requests` | Librarians |
| PATCH | `/borrow-requests/:id` | Librarians |

Librarians can filter requests by status:

`GET /borrow-requests?status=PENDING`

Available statuses:

`PENDING`, `APPROVED`, `BORROWED`, `RETURNED`, `OVERDUE`, `REJECTED`

### Space Bookings

| Method | Endpoint | Access |
|---|---|---|
| POST | `/bookings` | Logged-in users |
| GET | `/bookings/mine` | Logged-in users |
| GET | `/bookings` | Librarians |

A booking includes the selected space, date, start time, and end time.

If the requested time overlaps an existing confirmed booking, the API responds with `409 Conflict`.

### Authentication

Protected endpoints require a valid JWT access token in the request header:

`Authorization: Bearer YOUR_ACCESS_TOKEN`

Librarian endpoints also check the user's role on the backend. Hiding a page in the frontend alone does not grant or restrict API access.

## Database Structure

The application uses PostgreSQL, with Prisma ORM managing the database models and relationships.

The main models are:

- **User** – stores account information and user roles.
- **Genre** – organizes books into categories.
- **Book** – stores book details and availability.
- **Review** – stores user reviews for books.
- **BorrowRequest** – tracks borrowing requests, due dates, returns, and fines.
- **Space** – stores information about library spaces.
- **Booking** – records reservations made by users.

These models are connected through database relationships to keep related information organized and consistent.

## Getting Started

Follow these steps to run the project locally.

### 1. Clone the repository

```bash
git clone https://github.com/tosh-coder/library-management-system.git
cd library-management-system
```

### 2. Set up the backend

```bash
cd api
npm install
cp .env.example .env
```

Open `api/.env` and configure your PostgreSQL connection string and JWT secret.

Keep your actual environment variables private. Do not commit your `.env` file.

### 3. Prepare the database

Run the migrations and seed the database:

```bash
npx prisma migrate dev
npx prisma generate
npx prisma db seed
```

The seed script adds sample users, genres, books, and library spaces. It uses upserts so the seed can be run again without unnecessarily duplicating those records.

### 4. Start the backend

```bash
npm run start:dev
```

The API will be available at:

`http://localhost:3000`

### 5. Set up the frontend

Open a second terminal and navigate to the client directory:

```bash
cd client
npm install
cp .env.example .env
```

Set the API address in `client/.env`:

```env
VITE_API_URL=http://localhost:3000
```

### 6. Start the frontend

```bash
npm run dev
```

Open the application in your browser:

`http://localhost:5173`

Keep both the backend and frontend running while using the application.

## Running Tests

### Backend tests

From the `api` directory:

```bash
npm test
```

To run the fine calculator tests separately:

```bash
npm test -- --runInBand src/borrow-requests/fine-calculator.spec.ts
```

### Frontend checks

From the `client` directory:

```bash
npm run lint
npm run build
```

## Postman Collection

The Postman collection is located at:

`api/docs/postman_collection.json`

Import it into Postman to try out the API endpoints.

## Development Progress

I built the system in stages, adding features as the project developed:

- **Week 1:** Set up the backend and database.
- **Week 2:** Added database models, authentication, and backend endpoints.
- **Week 3:** Built the React frontend and connected the book catalogue to the API.
- **Week 4:** Added registration, login, reading lists, protected routes, and the borrowing and space-booking pages.
- **Week 5:** Implemented borrowing requests, return tracking, fine calculation, space-booking APIs, booking conflict checks, and librarian management pages.

---

This project is an ongoing practical exercise in building and connecting a full-stack application, from database design and API development to frontend integration and testing.
