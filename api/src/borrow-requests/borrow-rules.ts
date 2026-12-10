import { BorrowStatus } from '@prisma/client';

export const COPY_HOLDING_STATUSES: BorrowStatus[] = [
  BorrowStatus.APPROVED,
  BorrowStatus.BORROWED,
  BorrowStatus.OVERDUE,
];

const ALLOWED_TRANSITIONS: Record<BorrowStatus, BorrowStatus[]> = {
  [BorrowStatus.PENDING]: [
    BorrowStatus.APPROVED,
    BorrowStatus.REJECTED,
  ],
  [BorrowStatus.APPROVED]: [
    BorrowStatus.BORROWED,
    BorrowStatus.REJECTED,
  ],
  [BorrowStatus.BORROWED]: [
    BorrowStatus.OVERDUE,
    BorrowStatus.RETURNED,
  ],
  [BorrowStatus.OVERDUE]: [
    BorrowStatus.RETURNED,
  ],
  [BorrowStatus.RETURNED]: [],
  [BorrowStatus.REJECTED]: [],
};

export function canTransitionBorrowStatus(
  currentStatus: BorrowStatus,
  nextStatus: BorrowStatus,
): boolean {
  return ALLOWED_TRANSITIONS[currentStatus].includes(nextStatus);
}

export function hasAvailableCopies(
  totalCopies: number,
  occupiedCopies: number,
): boolean {
  if (
    !Number.isInteger(totalCopies) ||
    !Number.isInteger(occupiedCopies) ||
    totalCopies <= 0 ||
    occupiedCopies < 0
  ) {
    return false;
  }

  return occupiedCopies < totalCopies;
}
