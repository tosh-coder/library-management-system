
import { calculateFine } from './fine-calculator';

describe('calculateFine', () => {
  const ratePerDay = 50;

  it('should return zero when a book is returned on time', () => {
    const dueDate = new Date('2026-12-10T10:00:00');
    const returnDate = new Date('2026-12-10T10:00:00');

    expect(
      calculateFine(dueDate, returnDate, ratePerDay),
    ).toBe(0);
  });

  it('should calculate the correct fine for multiple late days', () => {
    const dueDate = new Date('2026-12-10T10:00:00');
    const returnDate = new Date('2026-12-13T10:00:00');

    expect(
      calculateFine(dueDate, returnDate, ratePerDay),
    ).toBe(150);
  });

  it('should return zero when a book is returned earlier on the due date', () => {
    const dueDate = new Date('2026-12-10T10:00:00');
    const returnDate = new Date('2026-12-10T08:00:00');

    expect(
      calculateFine(dueDate, returnDate, ratePerDay),
    ).toBe(0);
  });

  it('should charge one full day for a book returned one day late', () => {
    const dueDate = new Date('2026-12-10T10:00:00');
    const returnDate = new Date('2026-12-11T10:00:00');

    expect(
      calculateFine(dueDate, returnDate, ratePerDay),
    ).toBe(50);
  });
});
