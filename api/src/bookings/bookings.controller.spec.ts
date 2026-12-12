import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';

describe('BookingsController', () => {
  const bookingsService = {
    create: jest.fn(),
    findMine: jest.fn(),
    cancel: jest.fn(),
    findAll: jest.fn(),
  };

  let controller: BookingsController;

  const patronRequest = {
    user: {
      userId: 21,
      email: 'patron@example.com',
      role: 'PATRON',
    },
  } as unknown as Parameters<BookingsController['create']>[0];

  const librarianRequest = {
    user: {
      userId: 7,
      email: 'librarian@example.com',
      role: 'LIBRARIAN',
    },
  } as unknown as Parameters<BookingsController['create']>[0];

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new BookingsController(
      bookingsService as unknown as BookingsService,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('creates a booking for the authenticated user', async () => {
    const dto = {} as CreateBookingDto;
    const booking = { id: 1, status: 'CONFIRMED' };

    bookingsService.create.mockResolvedValue(booking);

    await expect(controller.create(patronRequest, dto)).resolves.toEqual(
      booking,
    );

    expect(bookingsService.create).toHaveBeenCalledWith(21, dto);
  });

  it('returns the authenticated patron bookings', async () => {
    const bookings = [{ id: 1 }];
    bookingsService.findMine.mockResolvedValue(bookings);

    await expect(controller.findMine(patronRequest)).resolves.toEqual(
      bookings,
    );

    expect(bookingsService.findMine).toHaveBeenCalledWith(21);
  });

  it('cancels a booking as a patron', async () => {
    bookingsService.cancel.mockResolvedValue({ id: 4 });

    await controller.cancel(4, patronRequest);

    expect(bookingsService.cancel).toHaveBeenCalledWith(4, 21, false);
  });

  it('passes librarian privileges when cancelling a booking', async () => {
    bookingsService.cancel.mockResolvedValue({ id: 4 });

    await controller.cancel(4, librarianRequest);

    expect(bookingsService.cancel).toHaveBeenCalledWith(4, 7, true);
  });

  it('returns all bookings through the service', async () => {
    const bookings = [{ id: 1 }];
    bookingsService.findAll.mockResolvedValue(bookings);

    await expect(controller.findAll()).resolves.toEqual(bookings);

    expect(bookingsService.findAll).toHaveBeenCalledTimes(1);
  });
});
