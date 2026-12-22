
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

import { LoanEntity } from '../loan/loan.entity.js';

@Entity('mandates')
export class MandateEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => LoanEntity)
  @JoinColumn({ name: 'loan_id' })
  loan: LoanEntity;

  @Column({ length: 20 })
  type: string;

  @Column({ length: 30, default: 'PENDING' })
  status: string;

  @Column({
    type: 'varchar',
    length: 100,
    unique: true,
    nullable: true,
  })
  providerReference: string | null;

  @Column({
    type: 'varchar',
    length: 100,
    unique: true,
    nullable: true,
  })
  umrn: string | null;

  @Column({ type: 'timestamp', nullable: true })
  activatedAt: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  lastProviderEventAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
