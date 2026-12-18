import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { KycAdapter, CreateKycRequestInput } from './kyc.adapter.js';
import { KycEntity } from './kyc.entity.js';
import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  GatewayTimeoutException,
  ConflictException
} from '@nestjs/common';

@Injectable()
export class KycService {
  constructor(
    private readonly kycAdapter: KycAdapter,

    @InjectRepository(KycEntity)
    private readonly kycRepository: Repository<KycEntity>,
  ) {}

  async initiateKyc(input: CreateKycRequestInput) {
    const kycRecord = this.kycRepository.create({
        borrowerId: input.borrowerId,
        providerRequestId: null,
        status: 'PENDING',
    });

    await this.kycRepository.save(kycRecord);

    try {
        const providerResponse =
        await this.kycAdapter.createKycRequest(input);

        kycRecord.providerRequestId = providerResponse.requestId;

        return await this.kycRepository.save(kycRecord);

    } catch (error) {
        if (
        error instanceof ServiceUnavailableException ||
        error instanceof GatewayTimeoutException
        ) {
        kycRecord.status = 'KYC_FAILED_TECHNICAL';
        await this.kycRepository.save(kycRecord);
        }

        throw error;
    }
    }

  async updateKycStatus(
    providerRequestId: string,
    status: 'SUCCESS' | 'FAILED',
    ) {
    const kycRecord = await this.kycRepository.findOne({
        where: { providerRequestId },
    });

    if (!kycRecord) {
        throw new NotFoundException('KYC record not found');
    }

    if (kycRecord.status !== 'PENDING') {
        throw new ConflictException(
        `Cannot update KYC status from ${kycRecord.status}`,
        );
    }

    kycRecord.status = status === 'SUCCESS'
        ? 'KYC_VERIFIED'
        : 'REJECTED';

    return this.kycRepository.save(kycRecord);
    }
}
