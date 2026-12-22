import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  IsUUID,
  Matches,
} from 'class-validator';

export enum MandateType {
  ENACH = 'ENACH',
  UPI_AUTOPAY = 'UPI_AUTOPAY',
}

export class RegisterMandateDto {
  @IsUUID()
  loanId: string;

  @IsEnum(MandateType)
  type: MandateType;

  @IsString()
  @IsNotEmpty()
  accountNumber: string;

  @IsString()
  @IsNotEmpty()
  accountHolderName: string;

  @Matches(/^[A-Z]{4}0[A-Z0-9]{6}$/)
  ifscCode: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount: number;
}