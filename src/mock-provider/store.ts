
import { randomUUID } from 'node:crypto';

import type {
  ProviderRequest,
  ProviderRequestType,
  ProviderStatus,
} from './types';

const requests = new Map<string, ProviderRequest>();

export interface CreateRequestOptions {
  loanId?: string;
  mandateType?: 'ENACH' | 'UPI_AUTOPAY';
  authorizationUrl?: string;
}

export function createRequest(
  type: ProviderRequestType,
  borrowerId: string,
  options?: CreateRequestOptions,
): ProviderRequest {
  const now = new Date().toISOString();

  const request: ProviderRequest = {
    requestId: randomUUID(),
    type,
    borrowerId,
    status: 'PENDING',
    createdAt: now,
    updatedAt: now,
    ...options,
  };

  requests.set(request.requestId, request);

  return request;
}

export function getRequest(
  requestId: string,
): ProviderRequest | undefined {
  return requests.get(requestId);
}

export function updateRequestStatus(
  requestId: string,
  status: ProviderStatus,
  umrn?: string,
): ProviderRequest | undefined {
  const request = requests.get(requestId);

  if (!request) {
    return undefined;
  }

  const updatedRequest: ProviderRequest = {
    ...request,
    status,
    ...(umrn ? { umrn } : {}),
    updatedAt: new Date().toISOString(),
  };

  requests.set(requestId, updatedRequest);

  return updatedRequest;
}

export function getAllRequests(): ProviderRequest[] {
  return Array.from(requests.values());
}
