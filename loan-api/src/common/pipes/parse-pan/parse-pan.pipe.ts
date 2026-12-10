import {
    PipeTransform,
    Injectable,
    BadRequestException,
} from '@nestjs/common';

@Injectable()
export class ParsePanPipe implements PipeTransform {
    transform(value: string): string {
        if (typeof value !== 'string') {
            throw new BadRequestException('PAN must be a string');
        }

        const pan = value.trim().toUpperCase();

        const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

        if (!panRegex.test(pan)) {
            throw new BadRequestException('Invalid PAN format');
        }

        return pan;
    }
}