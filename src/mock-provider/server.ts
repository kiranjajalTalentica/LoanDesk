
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

import { randomUUID } from 'node:crypto';
import { sendWebhook } from './webhook';

import type {
  KycRequestInput,
  MandateRequestInput,
  ProviderWebhookPayload,
} from './types';

function sendJson(
  response: ServerResponse,
  statusCode: number,
  data: unknown,
): void {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json',
  });

  response.end(JSON.stringify(data));
}

async function readBody<T>(request: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];

  for await (const chunk of request) {
    chunks.push(Buffer.from(chunk));
  }

  const body = Buffer.concat(chunks).toString('utf-8');

  return JSON.parse(body) as T;
}

async function processRequest(requestId: string): Promise<void> {
  const existingRequest = getRequest(requestId);

  if (!existingRequest || existingRequest.status !== 'PENDING') {
    return;
  }

  const status = Math.random() > 0.1 ? 'SUCCESS' : 'FAILED';

  const updatedRequest = updateRequestStatus(requestId, status);

  if (!updatedRequest) {
    return;
  }

  const webhookPayload: ProviderWebhookPayload = {
    event: 'REQUEST_COMPLETED',
    eventId: randomUUID(),
    requestId: updatedRequest.requestId,
    type: updatedRequest.type,
    borrowerId: updatedRequest.borrowerId,
    status,
    timestamp: new Date().toISOString(),
  };

  await sendWebhook(webhookPayload);
}

async function processMandateAuthorization(
  requestId: string,
  status: 'SUCCESS' | 'FAILED',
): Promise<void> {
  const existingRequest = getRequest(requestId);

  if (!existingRequest || existingRequest.status !== 'PENDING') {
    return;
  }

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
    return;
  }

  const webhookPayload: ProviderWebhookPayload = {
    event: 'REQUEST_COMPLETED',
    eventId: randomUUID(),
    requestId: updatedRequest.requestId,
    type: 'MANDATE',
    borrowerId: updatedRequest.borrowerId,
    status,
    timestamp: new Date().toISOString(),
    ...(umrn ? { umrn } : {}),
  };

  await sendWebhook(webhookPayload);
}

const server = createServer(
  async (request: IncomingMessage, response: ServerResponse) => {
    try {
      const method = request.method;
      const url = new URL(
        request.url ?? '/',
        'http://localhost:4000',
      );

      // Create KYC request
      if (method === 'POST' && url.pathname === '/kyc/requests') {
        const body = await readBody<KycRequestInput>(request);

        const providerRequest = createRequest(
          'KYC',
          body.borrowerId,
        );

        setTimeout(() => {
          void processRequest(providerRequest.requestId);
        }, 3000);

        sendJson(response, 202, {
          requestId: providerRequest.requestId,
          status: providerRequest.status,
          message: 'KYC request created successfully',
        });

        return;
      }

      // Create mandate request
      if (method === 'POST' && url.pathname === '/mandates') {
        const body = await readBody<MandateRequestInput>(request);

        const providerRequest = createRequest(
          'MANDATE',
          body.borrowerId,
          {
            loanId: body.loanId,
            mandateType: body.type,
          },
        );

        const authorizationUrl =
          `http://localhost:4000/authorize/${providerRequest.requestId}`;

        sendJson(response, 202, {
          requestId: providerRequest.requestId,
          status: providerRequest.status,
          authorizationUrl,
          message: 'Mandate authorization initiated',
        });

        return;
      }

      // Simulate customer authorization
      if (
        method === 'GET' &&
        url.pathname.startsWith('/authorize/')
      ) {
        const requestId = url.pathname.split('/')[2];
        const result = url.searchParams.get('result');

        if (result !== 'SUCCESS' && result !== 'FAILED') {
          sendJson(response, 400, {
            message: 'Provide result=SUCCESS or result=FAILED',
          });
          return;
        }

        const providerRequest = getRequest(requestId);

        if (!providerRequest) {
          sendJson(response, 404, {
            message: 'Provider request not found',
          });
          return;
        }

        if (providerRequest.type !== 'MANDATE') {
          sendJson(response, 400, {
            message: 'This endpoint is only for mandate authorization',
          });
          return;
        }

        if (providerRequest.status !== 'PENDING') {
          sendJson(response, 409, {
            message: 'Mandate request has already been processed',
          });
          return;
        }

        await processMandateAuthorization(
          requestId,
          result,
        );

        sendJson(response, 200, {
          requestId,
          status: result,
          message: 'Mandate authorization processed',
        });

        return;
      }

      // Get provider request status
      if (
        method === 'GET' &&
        url.pathname.startsWith('/requests/')
      ) {
        const requestId = url.pathname.split('/')[2];
        const providerRequest = getRequest(requestId);

        if (!providerRequest) {
          sendJson(response, 404, {
            message: 'Provider request not found',
          });
          return;
        }

        sendJson(response, 200, providerRequest);
        return;
      }


      // Test out-of-order mandate webhooks
      if (
        method === 'POST' &&
        url.pathname === '/test/mandate-out-of-order'
      ) {
        const body = await readBody<{ requestId: string }>(request);

        const providerRequest = getRequest(body.requestId);

        if (!providerRequest) {
          sendJson(response, 404, {
            message: 'Provider request not found',
          });
          return;
        }

        if (providerRequest.type !== 'MANDATE') {
          sendJson(response, 400, {
            message: 'Request must be a mandate',
          });
          return;
        }

        const now = Date.now();

        // Newer SUCCESS event
        const successPayload: ProviderWebhookPayload = {
          event: 'REQUEST_COMPLETED',
          eventId: randomUUID(),
          requestId: providerRequest.requestId,
          type: 'MANDATE',
          borrowerId: providerRequest.borrowerId,
          status: 'SUCCESS',
          timestamp: new Date(now - 60_000).toISOString(),
          umrn: `UMRN-TEST-${now}`,
        };

        // Older FAILED event
        const failedPayload: ProviderWebhookPayload = {
          event: 'REQUEST_COMPLETED',
          eventId: randomUUID(),
          requestId: providerRequest.requestId,
          type: 'MANDATE',
          borrowerId: providerRequest.borrowerId,
          status: 'FAILED',
          timestamp: new Date(now - 120_000).toISOString(),
        };

        await sendWebhook(successPayload);
        await sendWebhook(failedPayload);

        sendJson(response, 200, {
          message: 'Both test webhooks sent successfully',
          events: [
            {
              status: 'SUCCESS',
              timestamp: successPayload.timestamp,
            },
            {
              status: 'FAILED',
              timestamp: failedPayload.timestamp,
            },
          ],
        });

        return;
      }


      sendJson(response, 404, {
        message: 'Route not found',
      });
    } catch (error) {
      console.error('Mock provider error:', error);

      sendJson(response, 500, {
        message: 'Internal server error',
      });
    }
  },
);

server.listen(4000, () => {
  console.log('Mock Provider running on port 4000');
});
