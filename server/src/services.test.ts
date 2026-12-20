import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';

process.env.APP_MODE = 'demo';
process.env.META_APP_SECRET = 'eventwiz-test-secret';

const { sendTemplate, validSignature } = await import('./services.js');

describe('WhatsApp service safety', () => {
  it('accepts only a matching SHA-256 webhook signature', () => {
    const raw = Buffer.from(JSON.stringify({ object: 'whatsapp_business_account' }));
    const digest = createHmac('sha256', process.env.META_APP_SECRET!)
      .update(raw)
      .digest('hex');

    expect(validSignature(raw, `sha256=${digest}`)).toBe(true);
    expect(validSignature(raw, 'sha256=invalid')).toBe(false);
    expect(validSignature(raw, undefined)).toBe(false);
  });

  it('never sends a real message in demo mode', async () => {
    const result = await sendTemplate({
      to: '+919876543210',
      name: 'event_reminder',
      parameters: ['Guest'],
    });

    expect(result.simulated).toBe(true);
    expect(result.status).toBe('simulated_delivered');
    expect(result.providerId).toMatch(/^demo_/);
  });
});
