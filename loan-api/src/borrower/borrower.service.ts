import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BorrowerEntity } from './borrower.entity.js';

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

    async createBorrower(data: Partial<Borrower>): Promise<Borrower> {
        const borrower = this.borrowerRepository.create(data);
        return this.borrowerRepository.save(borrower);
    }

    async findBorrowerById(id: string): Promise<Borrower | null> {
        return this.borrowerRepository.findOne({ where: { id } });
    }

    async getAllBorrowers(): Promise<Borrower[]> {
        return this.borrowerRepository.find();
    }

}
