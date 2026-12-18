import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('kyc_records')
@Index(['providerRequestId'], { unique: true })
export class KycEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  borrowerId: string;

    @Column({
    type: 'varchar',
    length: 255,
    unique: true,
    nullable: true,
    })
    providerRequestId: string | null;

  @Column({ default: 'PENDING' })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}