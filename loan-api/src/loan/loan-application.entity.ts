import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { BorrowerEntity } from "../borrower/borrower.entity";

@Entity('loanApplications')
export class LoanApplicationEntity {
    @PrimaryGeneratedColumn('uuid')
    loanApplicationId: string;

    @ManyToOne(() => BorrowerEntity)
    @JoinColumn({ name: 'borrower_id' })
    borrower: BorrowerEntity;

    @Column({ type: 'decimal', precision: 12, scale: 2 })
    loanAmount: number;

    @Column({ type: 'int'})
    tenure: number;

    @Column({length: 20, default: 'PENDING'})
    status: string;

    @Column({ type: 'decimal', precision: 5, scale: 2, default: 10.5 })
    annualInterestRate: number;
}