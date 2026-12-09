import { MigrationInterface, QueryRunner } from "typeorm";

export class AddEmiDueDateIndex1796820970596 implements MigrationInterface {
    name = 'AddEmiDueDateIndex1796820970596'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "loanApplications" ALTER COLUMN "annualInterestRate" SET DEFAULT '10.5'`);
        await queryRunner.query(`ALTER TABLE "loans" ALTER COLUMN "interestRate" SET DEFAULT '10.5'`);
        await queryRunner.query(`CREATE INDEX "idx_emi_installments_status_due_date" ON "emi-installments"  ("status", "due_date") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."idx_emi_installments_status_due_date"`);
        await queryRunner.query(`ALTER TABLE "loans" ALTER COLUMN "interestRate" SET DEFAULT 10.5`);
        await queryRunner.query(`ALTER TABLE "loanApplications" ALTER COLUMN "annualInterestRate" SET DEFAULT 10.5`);
    }

}
