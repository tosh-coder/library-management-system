import { BorrowStatus } from '@prisma/client';

import {
  canTransitionBorrowStatus,
  hasAvailableCopies,
  COPY_HOLDING_STATUSES,
} from './borrow-rules';

describe('Borrow status transitions', () => {
  it.each([
    [BorrowStatus.PENDING, BorrowStatus.APPROVED, true],
    [BorrowStatus.PENDING, BorrowStatus.REJECTED, true],
    [BorrowStatus.PENDING, BorrowStatus.BORROWED, false],
    [BorrowStatus.APPROVED, BorrowStatus.BORROWED, true],
    [BorrowStatus.APPROVED, BorrowStatus.REJECTED, true],
    [BorrowStatus.BORROWED, BorrowStatus.OVERDUE, true],
    [BorrowStatus.BORROWED, BorrowStatus.RETURNED, true],
    [BorrowStatus.OVERDUE, BorrowStatus.RETURNED, true],
    [BorrowStatus.RETURNED, BorrowStatus.BORROWED, false],
    [BorrowStatus.REJECTED, BorrowStatus.APPROVED, false],
    [BorrowStatus.RETURNED, BorrowStatus.RETURNED, false],
  ])('allows transition from %s to %s: %s', (current, next, expected) => {
    expect(canTransitionBorrowStatus(current, next)).toBe(expected);
  });
});

describe('Copy availability', () => {
  it('allows borrowing when one copy is free', () => {
    expect(hasAvailableCopies(1, 0)).toBe(true);
  });

  it('prevents borrowing when all copies are occupied', () => {
    expect(hasAvailableCopies(1, 1)).toBe(false);
  });

  it('allows borrowing when a multiple-copy book has free copies', () => {
    expect(hasAvailableCopies(3, 2)).toBe(true);
  });

  it('prevents borrowing when there are no copies', () => {
    expect(hasAvailableCopies(0, 0)).toBe(false);
  });

  it('rejects invalid inventory counts', () => {
    expect(hasAvailableCopies(-1, 0)).toBe(false);
    expect(hasAvailableCopies(2, -1)).toBe(false);
    expect(hasAvailableCopies(1.5, 0)).toBe(false);
  });

  it('identifies statuses that occupy copies', () => {
    expect(COPY_HOLDING_STATUSES).toEqual([
      BorrowStatus.APPROVED,
      BorrowStatus.BORROWED,
      BorrowStatus.OVERDUE,
    ]);
  });
});
