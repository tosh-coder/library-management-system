
# Library Management System

This is a library management system I built to manage books and their related information. It has a backend API and a frontend where users can browse the available books.

Users can search for books by title or author, filter them by genre, and view more information about each book.

## Technologies Used

**Backend**
- NestJS
- TypeScript
- Prisma
- PostgreSQL

**Frontend**
- React
- JavaScript
- Vite
- React Router
- CSS

## Project Structure

```text
library-management-system/
├── api/
│   ├── prisma/
│   ├── src/
│   ├── .env.example
│   └── package.json
├── client/
│   ├── src/
│   │   ├── components/
│   │   └── pages/
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

## Running the Project

### 1. Clone the repository

```bash
git clone <repository-url>
cd library-management-system
```

### 2. Set up the backend

Move into the API folder and install the dependencies:

```bash
cd api
npm install
```

Create a local environment file:

```bash
cp .env.example .env
```

Add your PostgreSQL connection string to the `DATABASE_URL` field in the `.env` file.

### 3. Set up the database

Run the database migrations:

```bash
npx prisma migrate dev
```

Generate Prisma Client:

```bash
npx prisma generate
```

Add the sample data:

```bash
npx prisma db seed
```

The seed file adds sample genres and books to the database.

### 4. Start the backend

```bash
npm run start:dev
```

The API will be available at:

`http://localhost:3000`

Leave this terminal running.

### 5. Set up the frontend

Open another terminal and move into the client folder:

```bash
cd ../client
```

Install the dependencies:

```bash
npm install
```

Create the frontend environment file:

```bash
cp .env.example .env
```

Make sure the `.env` file contains:

```env
VITE_API_URL=http://localhost:3000
```

### 6. Start the frontend

```bash
npm run dev
```

Open the local address shown in the terminal, usually:

`http://localhost:5173`

Both the backend and frontend need to be running for the application to work properly.

## Features

- View books in the library.
- Search by book title or author.
- Filter books by genre.
- Sort books by title or author.
- View individual book details.
- Check the total number of copies and their availability.
- Display loading and error messages when needed.

## Database Design

I used separate models for books and genres. Each book is connected to a genre through `genreId`. This allows several books to belong to the same genre without repeating the genre information in every book record.

There is also a Review model that connects books with the users who review them. A review contains a rating, an optional comment, and the date it was added.

## Relational and Document Databases

This project uses PostgreSQL, which is a relational database. Information is stored in tables, and relationships are created using foreign keys.

A document database works differently because it stores information in documents. Related information can be kept together inside a document instead of being connected through separate tables.

