import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateKycRecords1797500676493 implements MigrationInterface {
    name = 'CreateKycRecords1797500676493'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "kyc_records" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "borrowerId" character varying NOT NULL, "providerRequestId" character varying NOT NULL, "status" character varying NOT NULL DEFAULT 'PENDING', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_57a3fa864cda15ae0b184b9e347" UNIQUE ("providerRequestId"), CONSTRAINT "PK_116991f893d637ee173b9de8ed0" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "kyc_records"`);
    }

}
