
import { Type } from 'class-transformer';
import { IsInt, IsNumber, IsUUID, Max, Min } from 'class-validator';

export class CreateLoanApplicationDto {
    @IsUUID()
    borrowerId: string;

    @Type(() => Number)
    @IsNumber()
    @Min(10000)
    @Max(500000)
    loanAmount: number;

    @Type(() => Number)
    @IsInt()
    @Min(3)
    @Max(36)
    tenure: number;
}
