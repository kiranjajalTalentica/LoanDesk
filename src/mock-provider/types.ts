
export interface KycRequestInput {
  borrowerId: string;
  name: string;
  documentType: 'PAN' | 'AADHAAR';
}

export interface MandateRequestInput {
  borrowerId: string;
  loanId: string;
  accountNumber: string;
  accountHolderName: string;
  ifscCode: string;
  amount: number;
}

export type ProviderStatus = 'PENDING' | 'SUCCESS' | 'FAILED';

export type ProviderRequestType = 'KYC' | 'MANDATE';

export interface ProviderRequest {
  requestId: string;
  type: ProviderRequestType;
  borrowerId: string;
  status: ProviderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ProviderWebhookPayload {
  event: 'REQUEST_COMPLETED';
  requestId: string;
  type: ProviderRequestType;
  borrowerId: string;
  status: Exclude<ProviderStatus, 'PENDING'>;
  timestamp: string;
}
