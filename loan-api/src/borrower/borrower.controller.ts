import { Controller, Post, Body, Get } from '@nestjs/common';
import { BorrowerService } from './borrower.service.js';
import { CreateBorrowerDto } from './dto/create-borrower.dto';
import { ParsePanPipe } from '../common/pipes/parse-pan/parse-pan.pipe';

@Controller('borrowers')
export class BorrowerController {
    constructor(private readonly borrowerService: BorrowerService) {}

    @Post()
    createBorrower(@Body() body: CreateBorrowerDto, @Body('pan', ParsePanPipe) pan: string,) {
        return this.borrowerService.createBorrower({
            ...body,
            pan
        });
    }

    @Get()
    getAllBorrowers() {
        return this.borrowerService.getAllBorrowers();
    }
}
