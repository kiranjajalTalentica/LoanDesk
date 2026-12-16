import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BorrowerEntity } from './borrower.entity.js';
import { maskPan } from '../common/utils/mask-pan.util.js';

export interface Borrower {
  id: string;
  name: string;
  pan: string;
  mobile: string;
}

@Injectable()
export class BorrowerService {
    constructor(
        @InjectRepository(BorrowerEntity)
        private readonly borrowerRepository: Repository<BorrowerEntity>
    ) {}

    private maskBorrowerPan(borrower: BorrowerEntity): Borrower {
    return {
        ...borrower,
        pan: maskPan(borrower.pan),
    };
}

    async createBorrower(data: Partial<Borrower>): Promise<Borrower> {
        console.log('1. Incoming borrower data:', data);

        const borrower = this.borrowerRepository.create(data);
        console.log('2. Entity created:', borrower);

        const savedBorrower = await this.borrowerRepository.save(borrower);
        console.log('3. Borrower saved:', savedBorrower);

        const maskedBorrower = this.maskBorrowerPan(savedBorrower);
        console.log('4. Masked borrower:', maskedBorrower);

        return maskedBorrower;
    }

    async findBorrowerById(id: string): Promise<Borrower | null> {
        const borrower = await this.borrowerRepository.findOne({ where: { id } });

        return borrower ? this.maskBorrowerPan(borrower) : null;
    }

    async getAllBorrowers(): Promise<Borrower[]> {
        const borrowers = await this.borrowerRepository.find();

        return borrowers.map((borrower) => this.maskBorrowerPan(borrower));
    }

}
