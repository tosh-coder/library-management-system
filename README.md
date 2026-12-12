# Library Management System

This is a full-stack Library Management System that I developed to make it easier to manage the day-to-day activities of a library.

The idea behind the project was to bring several library operations into one application. Patrons can browse books, save titles they are interested in, submit borrowing requests, write reviews and reserve study spaces. Librarians have their own section where they can manage books, handle borrowing requests, record returns and keep track of library reservations.

I built the frontend with React and the backend with NestJS and TypeScript. PostgreSQL is used to store the application data, while Prisma ORM handles communication with the database.

Working on this project has given me practical experience with both frontend and backend development, from designing database relationships and writing API endpoints to connecting everything through a working user interface.

## Technologies Used

These are the main technologies I used to build the application.

| Area | Technologies |
|---|---|
| Frontend | React, JavaScript, Vite |
| Routing | React Router |
| Styling | CSS |
| Backend | NestJS, TypeScript, Node.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT, Passport.js |
| Validation | class-validator, class-transformer |
| Automated testing | Jest |
| Frontend linting | ESLint |
| Backend linting | Oxlint |
| Version control | Git and GitHub |

## What the Application Does

### Book Catalogue

The catalogue allows patrons to explore the books available in the library. They can search by title or author, filter books by genre, sort the results and browse through different pages of the catalogue.

Each book also has its own details page where users can find more information, check availability and read reviews from other users.

Librarians can add new books, update existing information and remove books when necessary.

### User Accounts and Authentication

The application supports two account roles: **PATRON** and **LIBRARIAN**.

Users can register and sign in using their email and password. After a successful login, the backend issues a JWT access token, which is used when accessing protected features.

I also implemented role-based permissions so that certain operations, such as managing books and borrowing requests, are restricted to librarians. These permissions are checked by the backend rather than relying only on what the frontend displays.

Login requests are rate limited to reduce repeated authentication attempts.

### Reading Lists

Patrons can save books they are interested in borrowing to their personal reading list.

They can remove individual books or clear the entire list when they no longer need it. The application also checks for duplicate entries.

I used browser LocalStorage to keep saved books available after refreshing the page. Visitors can start a reading list without signing in, and their saved books are merged into their account after they log in.

### Book Reviews and Ratings

Each book has a review section where readers can give it a rating and leave a comment.

Users can submit a rating between 1 and 5 stars, add an optional comment, edit their own reviews and delete them. Librarians can also remove reviews when moderation is necessary.

The book details page displays the average rating and total number of reviews. Reviews are retrieved through a paginated API endpoint.

The system also prevents a user from submitting multiple reviews for the same book.

### Borrowing and Returns

Patrons can select books from their reading list and submit a borrowing request. They can request one book or several books in a single submission.

Librarians can review incoming requests and decide whether to approve or reject them. Once a request has been approved, it can be marked as borrowed when the book is issued to the patron.

The application tracks borrowing periods, due dates and return information. It also checks the available copies before allowing a book to be borrowed.

The borrowing process uses the following statuses:

| Status | Meaning |
|---|---|
| PENDING | Waiting for librarian review |
| APPROVED | Request has been approved |
| BORROWED | Book has been issued to the patron |
| OVERDUE | Book has passed its due date |
| RETURNED | Book has been returned |
| REJECTED | Request has been declined |

The backend controls which status changes are allowed, so a request cannot move directly from one status to an unrelated stage.

### Returns and Fines

When a book is marked as borrowed, the system assigns a borrowing period of 14 days.

When the book is returned, the backend calculates whether a fine is due. The daily fine rate is KES 10.

The calculation is:

`Fine = Number of late days × KES 10`

Late days are rounded up to whole days. A book returned on or before its due date does not attract a late fine.

### Library Space Reservations

Apart from managing books, I included a feature that allows patrons to reserve spaces within the library.

The seeded library spaces are:

- Study Room A
- Study Room B
- Quiet Zone
- Computer Lab

A patron selects a space, chooses a date and enters the preferred start and end times. They can also view their previous reservations and cancel their own confirmed bookings.

Librarians can view all reservations and cancel confirmed bookings when necessary.

One of the important parts of this feature was preventing overlapping reservations. Before accepting a booking, the backend checks whether another confirmed reservation already occupies the requested time slot.

I also used PostgreSQL transaction-scoped advisory locks to help prevent two users from successfully booking the same space at the same time.

Booking dates and times are handled using the Africa/Nairobi time zone.

### Librarian Features

Librarians have access to additional management pages where they can:

- Add, update and remove books.
- Create and manage book genres.
- View and manage borrowing requests.
- Approve or reject borrowing requests.
- Record issued and returned books.
- Monitor overdue books and fines.
- Moderate book reviews.
- View all library space reservations.
- Cancel confirmed reservations.

The backend checks librarian permissions before allowing these operations.

## How the Application Is Organised

The project has two main parts: the React frontend and the NestJS backend.

The frontend handles the pages and interactions that patrons and librarians use. It communicates with the backend through HTTP requests.

The backend handles the application logic, validates incoming data, checks permissions and communicates with the PostgreSQL database through Prisma.

### Main Database Models

| Model | Purpose |
|---|---|
| User | Stores user accounts and roles. |
| Genre | Organises books into categories. |
| Book | Stores book information and copy availability. |
| Review | Stores book ratings and comments. |
| BorrowRequest | Tracks borrowing requests, due dates, returns and fines. |
| Space | Stores information about library study spaces. |
| Booking | Records reservations made by users. |

### Project Structure

```text
library-management-system/
├── api/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src/
│   │   ├── auth/
│   │   ├── books/
│   │   ├── bookings/
│   │   ├── borrow-requests/
│   │   ├── genres/
│   │   ├── prisma/
│   │   ├── reviews/
│   │   ├── users/
│   │   └── app.module.ts
│   ├── test/
│   └── README.md
│
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── styles/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── .env.example
│
└── README.md
```

## Getting Started

These are the steps to set up the project on a local machine.

### Requirements

Before running the application, make sure you have installed:

- Node.js and npm.
- PostgreSQL.
- Git.

### 1. Clone the Repository

```bash
git clone https://github.com/tosh-coder/library-management-system.git
cd library-management-system
```

### 2. Set Up the Backend

Navigate to the API directory:

```bash
cd api
npm install
```

Create a local environment file:

```bash
cp .env.example .env
```

Open `api/.env` and configure your database connection and JWT secret.

For example:

```env
DATABASE_URL="postgresql://DB_USER:DB_PASSWORD@localhost:5432/library_management?schema=public"
JWT_SECRET="YOUR_OWN_LONG_RANDOM_SECRET"
```

Replace the example database credentials with your actual PostgreSQL details.

You can generate a random JWT secret using:

```bash
openssl rand -hex 32
```

Keep your actual `.env` file and secret values private. They should never be committed to GitHub.

### 3. Prepare the Database

From the `api` directory, run:

```bash
npx prisma migrate dev
npx prisma generate
npx prisma db seed
```

The migration command creates the database structure, while the seed script adds sample users, genres, books and library spaces.

The seed script uses upserts for its main records, making it possible to run the seed again without unnecessarily duplicating them.

### 4. Start the Backend

Still inside the `api` directory, run:

```bash
npm run start:dev
```

The API normally runs at:

```text
http://localhost:3000
```

Keep this terminal running while using the application.

### 5. Set Up the Frontend

Open a second terminal and navigate to the client directory:

```bash
cd library-management-system/client
npm install
```

Create the frontend environment file:

```bash
cp .env.example .env
```

Set the backend API address in `client/.env`:

```env
VITE_API_URL=http://localhost:3000
```

### 6. Start the Frontend

From the `client` directory, run:

```bash
npm run dev
```

Vite will display the local address for the application. It is normally:

```text
http://localhost:5173
```

Open that address in your browser.

Both the frontend and backend development servers must remain running while using the application.

## Running Tests

I used automated tests and code-quality checks to verify different parts of the application.

### Frontend Checks

Run these commands from the `client` directory:

```bash
npm run lint
npm run build
```

### Backend Tests

Run the backend test suite from the `api` directory:

```bash
npm test -- --runInBand
```

The tests cover areas such as authentication, book management, genres, reviews, borrowing rules, fine calculation and space bookings.

### Other Backend Checks

From the `api` directory:

```bash
npm run lint
npm run build
npx prisma validate
npx prisma migrate status
```

These commands check the backend code, compile the application, validate the Prisma schema and check whether the database migrations have been applied.

## API Documentation

The backend has its own README file inside the `api` directory.

It contains information about the available API endpoints, authentication requirements, user permissions, request formats and the rules used when processing borrowing requests and space reservations.

The main API address during local development is:

```text
http://localhost:3000
```

Protected endpoints require a valid JWT access token in the request header:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Librarian operations are also protected by backend role checks.

## Development Progress

I built the application in stages, starting with the backend and database before connecting the frontend.

During development, I worked on:

- Setting up the NestJS backend and PostgreSQL database.
- Creating database models and managing migrations with Prisma.
- Implementing registration, login and JWT authentication.
- Building the React frontend and connecting it to the API.
- Adding the book catalogue and individual book pages.
- Implementing reading lists and protected routes.
- Building the borrowing and returns workflow.
- Adding borrowing status rules and fine calculation.
- Implementing book reviews and ratings.
- Building library space reservations and conflict prevention.
- Adding booking history and cancellation for patrons and librarians.
- Testing the main application workflows and improving the interface.

## Project Repository

The source code and development history are available on GitHub:

https://github.com/tosh-coder/library-management-system

## Final Note

This project has been a good opportunity to put together the different parts of full-stack development in one application. I worked on the database, backend API, frontend, authentication, application logic and testing, while gradually adding features and improving the system as the project developed.
