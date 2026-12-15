import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildEmailAdapter, contactNotifyRecipient, isEmailDeliveryEnabled } from '../../src/lib/email.ts';

describe('email delivery safeguards', () => {
  it('stays disabled when MAIL_PROVIDER is unset', () => {
    assert.equal(isEmailDeliveryEnabled({ SITE_ENV: 'production', SMTP_HOST: 'smtp.example.com' }), false);
    assert.equal(buildEmailAdapter({ SITE_ENV: 'production', SMTP_HOST: 'smtp.example.com' }), undefined);
    assert.equal(contactNotifyRecipient({ SITE_ENV: 'production', CONTACT_NOTIFY_EMAIL: 'info@hadramout.center' }), null);
  });

  it('refuses to send real emails in staging by default', () => {
    const env = { SITE_ENV: 'staging', MAIL_PROVIDER: 'smtp', SMTP_HOST: 'smtp.example.com', CONTACT_NOTIFY_EMAIL: 'info@hadramout.center' };
    assert.equal(isEmailDeliveryEnabled(env), false);
    assert.equal(buildEmailAdapter(env), undefined);
    assert.equal(contactNotifyRecipient(env), null);
  });

  it('enables SMTP adapter and contact notification in production when configured', () => {
    const env = {
      SITE_ENV: 'production',
      MAIL_PROVIDER: 'smtp',
      SMTP_HOST: 'smtp.example.com',
      SMTP_PORT: '587',
      CONTACT_NOTIFY_EMAIL: 'info@hadramout.center',
    };
    assert.equal(isEmailDeliveryEnabled(env), true);
    assert.ok(buildEmailAdapter(env));
    assert.equal(contactNotifyRecipient(env), 'info@hadramout.center');
  });

  it('rejects malformed CONTACT_NOTIFY_EMAIL', () => {
    const env = { SITE_ENV: 'production', MAIL_PROVIDER: 'smtp', SMTP_HOST: 'smtp.example.com', CONTACT_NOTIFY_EMAIL: 'not-an-email' };
    assert.equal(contactNotifyRecipient(env), null);
  });
});
