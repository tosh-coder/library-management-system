import { useContext } from 'react';
import { ReadingListContext } from './ReadingList';

export function useReadingList() {
  const context = useContext(ReadingListContext);

  if (!context) {
    throw new Error(
      'useReadingList must be used inside a ReadingListProvider'
    );
  }

  return context;
}
