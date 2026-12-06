import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsInt,
  IsOptional,
  Min,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateBorrowRequestDto {
  @ValidateIf((dto) => dto.bookIds === undefined)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  bookId?: number;

  @ValidateIf((dto) => dto.bookId === undefined)
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  bookIds?: number[];
}
