# Library Management System

This is a library management system I built using NestJS, React, Prisma and PostgreSQL. It allows users to browse books, search for specific titles or authors, filter books by genre and view details about individual books.

I have also added user registration and login, protected pages and a reading list where users can save books they are interested in.

## Technologies Used

**Backend**
- NestJS
- TypeScript
- Prisma
- PostgreSQL
- JWT Authentication

**Frontend**
- React
- JavaScript
- Vite
- React Router
- CSS
- LocalStorage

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
│   │   ├── context/
│   │   ├── pages/
│   │   └── api.js
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

## Features

### Book Catalogue
- View the books available in the library.
- Search for books by title or author.
- Filter books by genre.
- Sort books by title or author.
- Open a book to see more details.
- Check the availability of books.
- Show loading messages and errors when something goes wrong.

### User Accounts
- Create a new account.
- Log in using an email and password.
- Save the login token in LocalStorage.
- Restrict certain pages to logged-in users.
- Redirect users to the login page when they try to access protected pages without logging in.
- Log out of an account.

### Reading List
- Add books to a reading list.
- Prevent the same book from being added more than once.
- Remove books from the list.
- Clear the entire list.
- Show the number of saved books in the navigation bar.
- Keep saved books after refreshing the page.
- Allow guests to create a reading list before logging in.
- Merge a guest's reading list with their account list after login.

### Space Booking and Borrowing
- A form for booking library spaces.
- A page for viewing and managing saved books before making a borrow request.
- Form validation and messages for unavailable backend services.

**Current limitation:** The frontend pages for space booking and borrowing are in place, but their backend API endpoints have not yet been developed. These requests cannot be completed until the backend functionality is added.

## How to Run the Project

### 1. Clone the repository

```bash
git clone https://github.com/tosh-coder/library-management-system.git
cd library-management-system
```

### 2. Set up the backend

Go into the API folder and install the required packages:

```bash
cd api
npm install
```

Create your local environment file:

```bash
cp .env.example .env
```

Open the `.env` file and add your PostgreSQL connection string to `DATABASE_URL`. Also check the example file for any other required environment variables.

### 3. Set up the database

Run the migrations:

```bash
npx prisma migrate dev
```

Generate Prisma Client:

```bash
npx prisma generate
```

Add the sample books and genres:

```bash
npx prisma db seed
```

### 4. Run the backend

```bash
npm run start:dev
```

The backend runs at:

`http://localhost:3000`

Keep this terminal open.

### 5. Set up the frontend

Open a second terminal and go to the client folder:

```bash
cd ~/Projects/library-management-system/client
```

Install the packages:

```bash
npm install
```

Create the frontend environment file:

```bash
cp .env.example .env
```

Make sure it contains:

```env
VITE_API_URL=http://localhost:3000
```

### 6. Run the frontend

```bash
npm run dev
```

Open the address shown in your terminal, usually:

`http://localhost:5173`

Remember to keep both the backend and frontend running while using the application.

## Testing

To check the frontend for linting errors, run:

```bash
npm run lint
```

To check whether the frontend builds successfully, run:

```bash
npm run build
```

Both commands should be run from the `client` directory.

## Database Design

I used PostgreSQL to store the project data.

Books and genres are stored separately, with each book linked to a genre using `genreId`. This makes it easier to organise books without having to repeat genre information for every record.

The database also has a Review model that connects books with users. Reviews can contain a rating, an optional comment and the date the review was added.

## Relational and Document Databases

This project uses a relational database called PostgreSQL. Data is organised into tables, and the tables are connected through relationships and foreign keys.

A document database stores data differently. Instead of using related tables, it stores information in documents, where related details can be kept together.

## Development Progress

I worked on the project in stages:

- **Week 1:** Set up the backend and database.
- **Week 2:** Worked on the database models, authentication and API endpoints.
- **Week 3:** Built the React frontend and connected it to the book catalogue API.
- **Week 4:** Added the reading list, login and registration pages, protected routes, navigation and the frontend for space booking and borrowing.
