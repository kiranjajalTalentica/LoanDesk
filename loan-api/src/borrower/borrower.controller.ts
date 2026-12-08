import { Controller, Post, Body, Get } from '@nestjs/common';
import { BorrowerService } from './borrower.service.js';

@Controller('borrowers')
export class BorrowerController {
    constructor(private readonly borrowerService: BorrowerService) {}

    @Post()
    createBorrower(@Body() body: {name: string, pan: string, mobile: string}) {
        return this.borrowerService.createBorrower(body);
    }

    @Get()
    getAllBorrowers() {
        return this.borrowerService.getAllBorrowers();
    }
}
