
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http';

import {
  createRequest,
  getRequest,
  updateRequestStatus,
} from './store';

import { sendWebhook } from './webhook';

import type {
  KycRequestInput,
  MandateRequestInput,
  ProviderRequest,
  ProviderStatus,
  ProviderWebhookPayload,
} from './types';

const PORT = Number(process.env.PROVIDER_PORT ?? 4000);

function parseJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];

    req.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const body = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });

    req.on('error', reject);
  });
}

function isObject(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isKycRequestInput(
  value: unknown,
): value is KycRequestInput {
  if (!isObject(value)) {
    return false;
  }

  return (
    typeof value.borrowerId === 'string' &&
    value.borrowerId.trim().length > 0 &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    (value.documentType === 'PAN' ||
      value.documentType === 'AADHAAR')
  );
}

function isMandateRequestInput(
  value: unknown,
): value is MandateRequestInput {
  if (!isObject(value)) {
    return false;
  }

  return (
    typeof value.borrowerId === 'string' &&
    value.borrowerId.trim().length > 0 &&
    typeof value.loanId === 'string' &&
    value.loanId.trim().length > 0 &&
    typeof value.accountNumber === 'string' &&
    value.accountNumber.trim().length > 0 &&
    typeof value.accountHolderName === 'string' &&
    value.accountHolderName.trim().length > 0 &&
    typeof value.ifscCode === 'string' &&
    /^[A-Z]{4}0[A-Z0-9]{6}$/.test(value.ifscCode) &&
    typeof value.amount === 'number' &&
    Number.isFinite(value.amount) &&
    value.amount > 0 &&
    (value.type === 'ENACH' || value.type === 'UPI_AUTOPAY')
  );
}

async function processRequest(requestId: string): Promise<void> {
  const delay = 3000 + Math.floor(Math.random() * 2001);

  await new Promise((resolve) => setTimeout(resolve, delay));

  const status: Exclude<ProviderStatus, 'PENDING'> =
    Math.random() < 0.8 ? 'SUCCESS' : 'FAILED';

  const updatedRequest = updateRequestStatus(
    requestId,
    status,
  );

  if (!updatedRequest) {
    console.error(`Request ${requestId} was not found`);
    return;
  }

  console.log(
    `${updatedRequest.type} request ${requestId}: ${status}`,
  );

  const webhookPayload: ProviderWebhookPayload = {
    event: 'REQUEST_COMPLETED',
    requestId: updatedRequest.requestId,
    type: updatedRequest.type,
    borrowerId: updatedRequest.borrowerId,
    status,
    timestamp: new Date().toISOString(),
  };

  try {
    await sendWebhook(webhookPayload);
  } catch (error) {
    console.error('Failed to send webhook:', error);
  }
}

function startProcessing(request: ProviderRequest): void {
  void processRequest(request.requestId);
}

async function processMandateAuthorization(
  requestId: string,
  status: 'SUCCESS' | 'FAILED',
): Promise<ProviderRequest | undefined> {
  const umrn =
    status === 'SUCCESS'
      ? `UMRN${Date.now()}`
      : undefined;

  const updatedRequest = updateRequestStatus(
    requestId,
    status,
    umrn,
  );

  if (!updatedRequest) {
    return undefined;
  }

  console.log(
    `Mandate ${requestId} authorization: ${status}`,
  );

  const webhookPayload: ProviderWebhookPayload = {
    event: 'REQUEST_COMPLETED',
    requestId: updatedRequest.requestId,
    type: 'MANDATE',
    borrowerId: updatedRequest.borrowerId,
    status,
    timestamp: new Date().toISOString(),
    ...(umrn ? { umrn } : {}),
  };

  try {
    await sendWebhook(webhookPayload);
  } catch (error) {
    console.error('Failed to send mandate webhook:', error);
  }

  return updatedRequest;
}

function sendJson(
  res: ServerResponse,
  statusCode: number,
  data: unknown,
): void {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
  });

  res.end(JSON.stringify(data));
}

const server = createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/kyc/requests') {
    try {
      const body = await parseJsonBody(req);

      if (!isKycRequestInput(body)) {
        sendJson(res, 400, {
          message: 'Invalid KYC request data',
        });
        return;
      }

      const request = createRequest(
        'KYC',
        body.borrowerId,
      );

      startProcessing(request);

      sendJson(res, 202, {
        requestId: request.requestId,
        type: request.type,
        status: request.status,
        message: 'KYC request accepted for processing',
      });
    } catch (error) {
      sendJson(res, 400, {
        message: error instanceof Error
          ? error.message
          : 'Something went wrong',
      });
    }

    return;
  }

  if (req.method === 'POST' && req.url === '/mandates') {
    try {
      const body = await parseJsonBody(req);

      if (!isMandateRequestInput(body)) {
        sendJson(res, 400, {
          message: 'Invalid mandate request data',
        });
        return;
      }

      const request = createRequest(
        'MANDATE',
        body.borrowerId,
        {
          loanId: body.loanId,
          mandateType: body.type,
        },
      );

      const authorizationUrl =
        `http://localhost:${PORT}/authorize/${request.requestId}`;

      request.authorizationUrl = authorizationUrl;

      console.log(
        `Mandate request ${request.requestId} created. Awaiting customer authorization.`,
      );

      sendJson(res, 202, {
        requestId: request.requestId,
        type: request.type,
        status: request.status,
        authorizationUrl,
        message: 'Mandate request created. Customer authorization required.',
      });
    } catch (error) {
      sendJson(res, 400, {
        message: error instanceof Error
          ? error.message
          : 'Something went wrong',
      });
    }

    return;
  }

  if (req.method === 'GET') {
    const authorizationMatch =
      req.url?.match(/^\/authorize\/([^/?]+)(?:\?(.*))?$/);

    if (authorizationMatch) {
      const requestId = decodeURIComponent(
        authorizationMatch[1],
      );

      const query = new URLSearchParams(
        authorizationMatch[2] ?? '',
      );

      const result = query.get('result');

      if (result !== 'SUCCESS' && result !== 'FAILED') {
        sendJson(res, 400, {
          message: 'Provide result=SUCCESS or result=FAILED',
        });
        return;
      }

      const request = getRequest(requestId);

      if (!request || request.type !== 'MANDATE') {
        sendJson(res, 404, {
          message: 'Mandate request not found',
        });
        return;
      }

      if (request.status !== 'PENDING') {
        sendJson(res, 409, {
          message: 'Mandate has already been processed',
          status: request.status,
        });
        return;
      }

      const updatedRequest =
        await processMandateAuthorization(
          requestId,
          result,
        );

      if (!updatedRequest) {
        sendJson(res, 404, {
          message: 'Mandate request not found',
        });
        return;
      }

      sendJson(res, 200, {
        requestId: updatedRequest.requestId,
        status: updatedRequest.status,
        umrn: updatedRequest.umrn ?? null,
        message: 'Mandate authorization processed',
      });

      return;
    }
  }

  const requestMatch = req.url?.match(
    /^\/requests\/([^/?]+)$/,
  );

  if (req.method === 'GET' && requestMatch) {
    const requestId = decodeURIComponent(requestMatch[1]);
    const request = getRequest(requestId);

    if (!request) {
      sendJson(res, 404, {
        message: 'Request not found',
      });
      return;
    }

    sendJson(res, 200, request);
    return;
  }

  sendJson(res, 404, {
    message: 'Route not found',
  });
});

server.listen(PORT, () => {
  console.log(`Mock Provider running on port ${PORT}`);
});
