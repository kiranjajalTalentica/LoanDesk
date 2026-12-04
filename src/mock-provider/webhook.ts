
import { createHmac } from 'node:crypto';
import { request as httpRequest } from 'node:http';

import type { ProviderWebhookPayload } from './types';

const WEBHOOK_URL =
  process.env.WEBHOOK_URL ?? 'http://localhost:5000/webhooks/provider';

const WEBHOOK_SECRET =
  process.env.WEBHOOK_SECRET ?? 'local-development-secret';

// Generate HMAC-SHA256 signature
function generateSignature(payload: string): string {
  return createHmac('sha256', WEBHOOK_SECRET)
    .update(payload)
    .digest('hex');
}

// Send webhook to LoanDesk
export function sendWebhook(
  payload: ProviderWebhookPayload,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const url = new URL(WEBHOOK_URL);

    if (url.protocol !== 'http:') {
      reject(new Error('Only HTTP webhook URLs are supported'));
      return;
    }

    const body = JSON.stringify(payload);
    const signature = generateSignature(body);
    const bodyBuffer = Buffer.from(body);

    const req = httpRequest(
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': bodyBuffer.length,
          'x-provider-signature': signature,
        },
      },
      (res) => {
        res.resume();

        res.on('end', () => {
          const statusCode = res.statusCode ?? 0;

          if (statusCode >= 200 && statusCode < 300) {
            console.log('Webhook delivered successfully');
            resolve();
          } else {
            reject(
              new Error(`Webhook failed with status ${statusCode}`),
            );
          }
        });
      },
    );

    req.on('error', reject);

    req.write(bodyBuffer);
    req.end();
  });
}
