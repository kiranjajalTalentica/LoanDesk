
import { randomUUID } from 'node:crypto';

import type {
  ProviderRequest,
  ProviderRequestType,
  ProviderStatus,
} from './types';

// In-memory storage
const requests = new Map<string, ProviderRequest>();

// Create a new provider request
export function createRequest(
  type: ProviderRequestType,
  borrowerId: string,
): ProviderRequest {
  const now = new Date().toISOString();

  const request: ProviderRequest = {
    requestId: randomUUID(),
    type,
    borrowerId,
    status: 'PENDING',
    createdAt: now,
    updatedAt: now,
  };

  requests.set(request.requestId, request);

  return request;
}

// Get request using ID
export function getRequest(
  requestId: string,
): ProviderRequest | undefined {
  return requests.get(requestId);
}

// Update request status
export function updateRequestStatus(
  requestId: string,
  status: ProviderStatus,
): ProviderRequest | undefined {
  const request = requests.get(requestId);

  if (!request) {
    return undefined;
  }

  const updatedRequest: ProviderRequest = {
    ...request,
    status,
    updatedAt: new Date().toISOString(),
  };

  requests.set(requestId, updatedRequest);

  return updatedRequest;
}

// Get all requests
export function getAllRequests(): ProviderRequest[] {
  return Array.from(requests.values());
}
