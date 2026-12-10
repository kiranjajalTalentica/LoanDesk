
import { IsString, IsNotEmpty, Matches, Length } from 'class-validator';

export class CreateBorrowerDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @Matches(/^[A-Z]{5}[0-9]{4}[A-Z]$/, {
        message: 'PAN must be in valid format (e.g. ABCDE1234F)',
    })
    pan: string;

    @IsString()
    @Length(10, 10)
    @Matches(/^[6-9]\d{9}$/, {
        message: 'Mobile number must be a valid 10-digit Indian mobile number',
    })
    mobile: string;
}
