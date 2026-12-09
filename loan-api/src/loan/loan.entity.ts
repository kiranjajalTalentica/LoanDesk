import { Column, Entity, OneToOne, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, JoinColumn } from 'typeorm';
import { LoanApplicationEntity } from './loan-application.entity';

@Entity('loans')
export class LoanEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @OneToOne(() => LoanApplicationEntity)
    @JoinColumn({ name: 'loan_application_id' })
    application: LoanApplicationEntity;

    @Column({ type: 'decimal', precision: 12, scale: 2 })
    principalAmount: number;

    @Column({ type: 'int'})
    tenure: number;

    @Column({ type: 'decimal', precision: 5, scale: 2, default: 10.5 })
    interestRate: number;

    @Column({ type: 'decimal', precision: 12, scale: 2 })
    outstandingBalance: number;

    @Column({ type: 'varchar', length: 20, default: 'ACTIVE' })
    status: string;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}