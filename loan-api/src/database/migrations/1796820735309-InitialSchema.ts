import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1796820735309 implements MigrationInterface {
    name = 'InitialSchema1796820735309'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "loans" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "principalAmount" numeric(12,2) NOT NULL, "tenure" integer NOT NULL, "interestRate" numeric(5,2) NOT NULL DEFAULT '10.5', "outstandingBalance" numeric(12,2) NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'ACTIVE', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "loan_application_id" uuid, CONSTRAINT "REL_153e09f58dc271e6f13acb5916" UNIQUE ("loan_application_id"), CONSTRAINT "PK_5c6942c1e13e4de135c5203ee61" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "emi-installments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "installmentNumber" integer NOT NULL, "due_date" date NOT NULL, "principalAmount" numeric(12,2) NOT NULL, "interestAmount" numeric(12,2) NOT NULL, "totalAmount" numeric(12,2) NOT NULL, "amountPaid" numeric(12,2) NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'PENDING', "paidAt" TIMESTAMP, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "loan_id" uuid, CONSTRAINT "PK_06f3b59d12d7cdb3d9ead739993" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "mandates" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" character varying(20) NOT NULL, "status" character varying(30) NOT NULL DEFAULT 'PENDING', "providerReference" character varying(100), "activatedAt" TIMESTAMP, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "loan_id" uuid, CONSTRAINT "UQ_7de1000b656318335cb4ddcbdb3" UNIQUE ("providerReference"), CONSTRAINT "PK_08c57882cd87cc778f329700004" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "webhook_events" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "provider" character varying(50) NOT NULL, "eventId" character varying(100) NOT NULL, "eventType" character varying(100) NOT NULL, "payload" jsonb NOT NULL, "signatureVerified" boolean NOT NULL DEFAULT false, "status" character varying(20) NOT NULL DEFAULT 'RECEIVED', "processedAt" TIMESTAMP, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_4cba37e6a0acb5e1fc49c34ebfd" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "idx_webhook_events_event_id" ON "webhook_events"  ("eventId") `);
        await queryRunner.query(`CREATE TABLE "audit_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "actor" character varying(100) NOT NULL, "action" character varying(100) NOT NULL, "entityType" character varying(100) NOT NULL, "entityId" character varying(100) NOT NULL, "details" jsonb, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_1bb179d048bbc581caa3b013439" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "idx_audit_logs_entity" ON "audit_logs"  ("entityType", "entityId") `);
        await queryRunner.query(`ALTER TABLE "loanApplications" ALTER COLUMN "annualInterestRate" SET DEFAULT '10.5'`);
        await queryRunner.query(`ALTER TABLE "loans" ADD CONSTRAINT "FK_153e09f58dc271e6f13acb59161" FOREIGN KEY ("loan_application_id") REFERENCES "loanApplications"("loanApplicationId") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "emi-installments" ADD CONSTRAINT "FK_babfb928c91f87c9d34ad101993" FOREIGN KEY ("loan_id") REFERENCES "loans"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "mandates" ADD CONSTRAINT "FK_0921c6e39294145d63079516715" FOREIGN KEY ("loan_id") REFERENCES "loans"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "mandates" DROP CONSTRAINT "FK_0921c6e39294145d63079516715"`);
        await queryRunner.query(`ALTER TABLE "emi-installments" DROP CONSTRAINT "FK_babfb928c91f87c9d34ad101993"`);
        await queryRunner.query(`ALTER TABLE "loans" DROP CONSTRAINT "FK_153e09f58dc271e6f13acb59161"`);
        await queryRunner.query(`ALTER TABLE "loanApplications" ALTER COLUMN "annualInterestRate" SET DEFAULT 10.5`);
        await queryRunner.query(`DROP INDEX "public"."idx_audit_logs_entity"`);
        await queryRunner.query(`DROP TABLE "audit_logs"`);
        await queryRunner.query(`DROP INDEX "public"."idx_webhook_events_event_id"`);
        await queryRunner.query(`DROP TABLE "webhook_events"`);
        await queryRunner.query(`DROP TABLE "mandates"`);
        await queryRunner.query(`DROP TABLE "emi-installments"`);
        await queryRunner.query(`DROP TABLE "loans"`);
    }

}
