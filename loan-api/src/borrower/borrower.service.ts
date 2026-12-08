import { Injectable } from '@nestjs/common';

export interface Borrower {
  id: string;
  name: string;
  pan: string;
  mobile: string;
}

@Injectable()
export class BorrowerService {
    private borrowers: Borrower[] = [];

    createBorrower(data: Omit<Borrower, 'id'>): Borrower {
        const borrower: Borrower = { id: `${this.borrowers.length + 1}`, ...data };
        this.borrowers.push(borrower);
        return borrower;
    }

    findBorrowerById(id: string): Borrower | undefined {
        return this.borrowers.find(borrower => borrower.id === id);
    }

    getAllBorrowers(): Borrower[] {
        return this.borrowers;
    }

}
