import test from 'node:test';
import assert from 'node:assert/strict';
import { isEmailDeliveryEnabled, contactNotifyRecipient } from '../../src/lib/email.ts';

test('isEmailDeliveryEnabled requires smtp, host, and production (or explicit staging opt-in)', () => {
  assert.equal(isEmailDeliveryEnabled({}), false);
  assert.equal(isEmailDeliveryEnabled({ MAIL_PROVIDER: 'smtp', SITE_ENV: 'production' }), false);
  assert.equal(isEmailDeliveryEnabled({ MAIL_PROVIDER: 'smtp', SMTP_HOST: 'smtp.gmail.com', SITE_ENV: 'staging' }), false);
  assert.equal(isEmailDeliveryEnabled({ MAIL_PROVIDER: 'smtp', SMTP_HOST: 'smtp.gmail.com', SITE_ENV: 'production' }), true);
  assert.equal(
    isEmailDeliveryEnabled({ MAIL_PROVIDER: 'smtp', SMTP_HOST: 'smtp.gmail.com', SITE_ENV: 'staging', MAIL_ALLOW_STAGING: '1' }),
    true,
  );
});

test('contactNotifyRecipient returns valid email only when delivery is active', () => {
  assert.equal(contactNotifyRecipient({ CONTACT_NOTIFY_EMAIL: 'info@hadramout.center' }), null);
  assert.equal(
    contactNotifyRecipient({
      MAIL_PROVIDER: 'smtp',
      SMTP_HOST: 'smtp.gmail.com',
      SITE_ENV: 'production',
      CONTACT_NOTIFY_EMAIL: 'not-an-email',
    }),
    null,
  );
  assert.equal(
    contactNotifyRecipient({
      MAIL_PROVIDER: 'smtp',
      SMTP_HOST: 'smtp.gmail.com',
      SITE_ENV: 'production',
      CONTACT_NOTIFY_EMAIL: 'info@hadramout.center',
    }),
    'info@hadramout.center',
  );
});
