
import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Min,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from 'class-validator';
import { Type } from 'class-transformer';

@ValidatorConstraint({ name: 'endTimeAfterStartTime', async: false })
class EndTimeAfterStartTime implements ValidatorConstraintInterface {
  validate(endTime: string, args: ValidationArguments) {
    const dto = args.object as CreateBookingDto;

    return Boolean(
      dto.startTime &&
      endTime &&
      endTime > dto.startTime,
    );
  }

  defaultMessage() {
    return 'End time must be later than start time.';
  }
}

@ValidatorConstraint({ name: 'exactlyOneSpaceIdentifier', async: false })
class ExactlyOneSpaceIdentifier implements ValidatorConstraintInterface {
  validate(_value: unknown, args: ValidationArguments) {
    const dto = args.object as CreateBookingDto;

    const hasSpace =
      typeof dto.space === 'string' &&
      dto.space.trim().length > 0;

    const hasSpaceId =
      Number.isInteger(dto.spaceId) &&
      dto.spaceId! > 0;

    return hasSpace !== hasSpaceId;
  }

  defaultMessage() {
    return 'Provide either a space name or a valid spaceId, but not both.';
  }
}

export class CreateBookingDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  space?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  spaceId?: number;

  @Validate(ExactlyOneSpaceIdentifier)
  spaceIdentifier?: string;

  @IsDateString()
  date: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  startTime: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  @Validate(EndTimeAfterStartTime)
  endTime: string;
}

