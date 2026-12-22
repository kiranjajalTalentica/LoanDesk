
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
  type: 'ENACH' | 'UPI_AUTOPAY';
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
  loanId?: string;
  mandateType?: 'ENACH' | 'UPI_AUTOPAY';
  authorizationUrl?: string;
  umrn?: string;
}

export interface ProviderWebhookPayload {
  event: 'REQUEST_COMPLETED';
  eventId: string;
  requestId: string;
  type: ProviderRequestType;
  borrowerId: string;
  status: Exclude<ProviderStatus, 'PENDING'>;
  timestamp: string;
  umrn?: string;
}
