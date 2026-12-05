import { Routes, Route } from 'react-router-dom';
import { ReadingListProvider } from './context/ReadingListContext';

import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import BookDetail from './pages/BookDetail';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import BorrowPage from './pages/BorrowPage';
import SpaceBookingPage from './pages/SpaceBookingPage';

function App() {
  return (
    <ReadingListProvider>
      <Navbar />

      <Routes>
        <Route path="/" element={<HomePage />} />

        <Route path="/books/:id" element={<BookDetail />} />

        <Route path="/login" element={<LoginPage />} />

        <Route path="/register" element={<RegisterPage />} />

        <Route
          path="/book-space"
          element={
            <ProtectedRoute>
              <SpaceBookingPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/borrow"
          element={
            <ProtectedRoute>
              <BorrowPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </ReadingListProvider>
  );
}

export default App;
