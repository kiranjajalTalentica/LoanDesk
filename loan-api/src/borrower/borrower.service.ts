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
        const borrower = this.borrowerRepository.create(data);
        const savedBorrower = await this.borrowerRepository.save(borrower);
        const maskedBorrower = this.maskBorrowerPan(savedBorrower);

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
