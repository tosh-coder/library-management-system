import { BadRequestException } from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { BorrowRequestsController } from './borrow-requests.controller';
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowStatusDto } from './dto/update-borrow-status.dto';

describe('BorrowRequestsController', () => {
  const borrowRequestsService = {
    create: jest.fn(),
    findMine: jest.fn(),
    findAll: jest.fn(),
    updateStatus: jest.fn(),
  };

  let controller: BorrowRequestsController;

  const patronRequest = {
    user: {
      userId: 21,
      email: 'patron@example.com',
      role: 'PATRON',
    },
  } as unknown as Parameters<BorrowRequestsController['create']>[0];

  beforeEach(() => {
    jest.clearAllMocks();

    controller = new BorrowRequestsController(
      borrowRequestsService as unknown as BorrowRequestsService,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('creates a request using a single book ID', async () => {
    const result = [{ id: 1, status: BorrowStatus.PENDING }];
    borrowRequestsService.create.mockResolvedValue(result);

    const dto = { bookId: 101 } as CreateBorrowRequestDto;

    await expect(controller.create(patronRequest, dto)).resolves.toEqual(
      result,
    );

    expect(borrowRequestsService.create).toHaveBeenCalledWith(21, [101]);
  });

  it('creates a request using multiple book IDs', async () => {
    borrowRequestsService.create.mockResolvedValue([]);

    const dto = { bookIds: [101, 102] } as CreateBorrowRequestDto;

    await controller.create(patronRequest, dto);

    expect(borrowRequestsService.create).toHaveBeenCalledWith(
      21,
      [101, 102],
    );
  });

  it('returns the authenticated patron requests', async () => {
    const requests = [{ id: 1 }];
    borrowRequestsService.findMine.mockResolvedValue(requests);

    await expect(controller.findMine(patronRequest)).resolves.toEqual(
      requests,
    );

    expect(borrowRequestsService.findMine).toHaveBeenCalledWith(21);
  });

  it('returns all requests without a status filter', async () => {
    borrowRequestsService.findAll.mockResolvedValue([]);

    await controller.findAll();

    expect(borrowRequestsService.findAll).toHaveBeenCalledWith(undefined);
  });

  it('forwards a valid borrowing status filter', async () => {
    borrowRequestsService.findAll.mockResolvedValue([]);

    await controller.findAll(BorrowStatus.PENDING);

    expect(borrowRequestsService.findAll).toHaveBeenCalledWith(
      BorrowStatus.PENDING,
    );
  });

  it('rejects an invalid borrowing status filter', () => {
    expect(() => controller.findAll('NOT_A_STATUS')).toThrow(
      BadRequestException,
    );

    expect(borrowRequestsService.findAll).not.toHaveBeenCalled();
  });

  it('updates a request status through the service', async () => {
    const updatedRequest = {
      id: 5,
      status: BorrowStatus.APPROVED,
    };

    borrowRequestsService.updateStatus.mockResolvedValue(updatedRequest);

    const dto = {
      status: BorrowStatus.APPROVED,
    } as UpdateBorrowStatusDto;

    await expect(controller.updateStatus(5, dto)).resolves.toEqual(
      updatedRequest,
    );

    expect(borrowRequestsService.updateStatus).toHaveBeenCalledWith(
      5,
      BorrowStatus.APPROVED,
    );
  });
});
