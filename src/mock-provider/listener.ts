
import { createServer, type IncomingMessage } from 'node:http';

import {
  createHmac,
  timingSafeEqual,
} from 'node:crypto';

import type { ProviderWebhookPayload } from './types';

const PORT = Number(process.env.WEBHOOK_PORT ?? 5000);

const WEBHOOK_SECRET =
  process.env.WEBHOOK_SECRET ?? 'local-development-secret';

// Read the raw request body
function readRawBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];

    req.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });

    req.on('end', () => {
      resolve(Buffer.concat(chunks));
    });

    req.on('error', reject);
  });
}

// Verify webhook signature
function verifySignature(
  rawBody: Buffer,
  signature: string,
): boolean {
  const expectedSignature = createHmac(
    'sha256',
    WEBHOOK_SECRET,
  )
    .update(rawBody)
    .digest();

  let receivedSignature: Buffer;

  try {
    receivedSignature = Buffer.from(signature, 'hex');
  } catch {
    return false;
  }

  if (
    receivedSignature.length !== expectedSignature.length ||
    !/^[a-fA-F0-9]{64}$/.test(signature)
  ) {
    return false;
  }

  return timingSafeEqual(
    expectedSignature,
    receivedSignature,
  );
}

// Validate webhook payload
function isValidWebhookPayload(
  value: unknown,
): value is ProviderWebhookPayload {
  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value)
  ) {
    return false;
  }

  const payload = value as Record<string, unknown>;

  return (
    payload.event === 'REQUEST_COMPLETED' &&
    typeof payload.requestId === 'string' &&
    typeof payload.borrowerId === 'string' &&
    (payload.type === 'KYC' || payload.type === 'MANDATE') &&
    (payload.status === 'SUCCESS' || payload.status === 'FAILED') &&
    typeof payload.timestamp === 'string'
  );
}

// Create webhook listener
const server = createServer(async (req, res) => {
  if (
    req.method !== 'POST' ||
    req.url !== '/webhooks/provider'
  ) {
    res.writeHead(404, {
      'Content-Type': 'application/json',
    });

    res.end(JSON.stringify({
      message: 'Route not found',
    }));

    return;
  }

  try {
    const rawBody = await readRawBody(req);

    const signature = req.headers['x-provider-signature'];

    if (
      typeof signature !== 'string' ||
      !verifySignature(rawBody, signature)
    ) {
      res.writeHead(401, {
        'Content-Type': 'application/json',
      });

      res.end(JSON.stringify({
        message: 'Invalid webhook signature',
      }));

      return;
    }

    let payload: unknown;

    try {
      payload = JSON.parse(rawBody.toString('utf8'));
    } catch {
      res.writeHead(400, {
        'Content-Type': 'application/json',
      });

      res.end(JSON.stringify({
        message: 'Invalid JSON payload',
      }));

      return;
    }

    if (!isValidWebhookPayload(payload)) {
      res.writeHead(400, {
        'Content-Type': 'application/json',
      });

      res.end(JSON.stringify({
        message: 'Invalid webhook payload',
      }));

      return;
    }

    console.log('Verified webhook received:');
    console.log(JSON.stringify(payload, null, 2));

    res.writeHead(200, {
      'Content-Type': 'application/json',
    });

    res.end(JSON.stringify({
      message: 'Webhook received successfully',
    }));
  } catch (error) {
    console.error('Webhook listener error:', error);

    if (!res.headersSent) {
      res.writeHead(500, {
        'Content-Type': 'application/json',
      });

      res.end(JSON.stringify({
        message: 'Internal server error',
      }));
    }
  }
});

server.listen(PORT, () => {
  console.log(`Webhook Listener running on port ${PORT}`);
});
