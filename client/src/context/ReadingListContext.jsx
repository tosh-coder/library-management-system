import { useEffect, useReducer, useState } from 'react';
import { ReadingListContext } from './ReadingList';

const GUEST_STORAGE_KEY = 'readingList:guest';

function getStorageKey(userId) {
  return userId ? `readingList:user:${userId}` : GUEST_STORAGE_KEY;
}

function loadReadingList(key) {
  try {
    const savedBooks = localStorage.getItem(key);

    if (!savedBooks) {
      return [];
    }

    const parsedBooks = JSON.parse(savedBooks);

    return Array.isArray(parsedBooks) ? parsedBooks : [];
  } catch (error) {
    console.error('Unable to load reading list:', error);
    return [];
  }
}

function readingListReducer(state, action) {
  switch (action.type) {
    case 'ADD_BOOK': {
      const alreadyExists = state.some(
        (book) => book.id === action.payload.id
      );

      if (alreadyExists) {
        return state;
      }

      return [...state, action.payload];
    }

    case 'REMOVE_BOOK':
      return state.filter((book) => book.id !== action.payload);

    case 'CLEAR_LIST':
      return [];

    default:
      return state;
  }
}

export function ReadingListProvider({ children }) {
  const [storageKey, setStorageKey] = useState(GUEST_STORAGE_KEY);

  const [books, dispatch] = useReducer(
    readingListReducer,
    storageKey,
    loadReadingList
  );

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(books));
    } catch (error) {
      console.error('Unable to save reading list:', error);
    }
  }, [books, storageKey]);

  function addBook(book) {
    dispatch({ type: 'ADD_BOOK', payload: book });
  }

  function removeBook(bookId) {
    dispatch({ type: 'REMOVE_BOOK', payload: bookId });
  }

  function clearList() {
    dispatch({ type: 'CLEAR_LIST' });
  }

  function setAccount(userId) {
    const accountKey = getStorageKey(userId);
    const guestBooks = loadReadingList(GUEST_STORAGE_KEY);
    const accountBooks = loadReadingList(accountKey);

    const mergedBooks = [...accountBooks];

    guestBooks.forEach((book) => {
      const alreadyExists = mergedBooks.some(
        (savedBook) => savedBook.id === book.id
      );

      if (!alreadyExists) {
        mergedBooks.push(book);
      }
    });

    try {
      localStorage.setItem(accountKey, JSON.stringify(mergedBooks));
      localStorage.removeItem(GUEST_STORAGE_KEY);
    } catch (error) {
      console.error('Unable to merge reading lists:', error);
    }

    dispatch({ type: 'CLEAR_LIST' });

    mergedBooks.forEach((book) => {
      dispatch({ type: 'ADD_BOOK', payload: book });
    });

    setStorageKey(accountKey);
  }

  function setGuestAccount() {
    const guestBooks = loadReadingList(GUEST_STORAGE_KEY);

    dispatch({ type: 'CLEAR_LIST' });

    guestBooks.forEach((book) => {
      dispatch({ type: 'ADD_BOOK', payload: book });
    });

    setStorageKey(GUEST_STORAGE_KEY);
  }

  const value = {
    books,
    count: books.length,
    addBook,
    removeBook,
    clearList,
    setAccount,
    setGuestAccount,
  };

  return (
    <ReadingListContext.Provider value={value}>
      {children}
    </ReadingListContext.Provider>
  );
}
