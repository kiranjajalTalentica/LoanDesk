import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, CreateDateColumn, UpdateDateColumn, JoinColumn, Index } from 'typeorm'
import { LoanEntity } from './loan.entity'

@Entity('emi-installments')
@Index('idx_emi_installments_status_due_date', ['status', 'dueDate'])
export class EmiInstallmentEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ManyToOne(() => LoanEntity)
    @JoinColumn({ name: 'loan_id'})
    loan: LoanEntity;

    @Column({ type: 'int' })
    installmentNumber: number;

    @Column({ name: 'due_date', type: 'date' })
    dueDate: Date;

    @Column({ type: 'decimal', precision: 12, scale: 2 })
    principalAmount: number;

    @Column({ type: 'decimal', precision: 12, scale: 2})
    interestAmount: number;

    @Column({ type: 'decimal', precision: 12, scale: 2})
    totalAmount: number;

    @Column({ type: 'decimal', precision: 12, scale: 2})
    amountPaid: number;

    @Column({ length: 20, default: 'PENDING'})
    status: string;

    @Column({ type: 'timestamp', nullable: true })
    paidAt: Date;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}