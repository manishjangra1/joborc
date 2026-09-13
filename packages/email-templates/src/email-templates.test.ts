import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  renderMagicLinkEmail,
  renderInvitationEmail,
  renderSpendLimitEmail,
  emailThemes,
  EMAIL_ASSET_PATHS,
} from './index.js';

describe('@joborc/email-templates', () => {
  it('renders magic link with dual theme logos and token brand color', () => {
    const rendered = renderMagicLinkEmail(
      { appBaseUrl: 'https://app.joborc.dev' },
      { magicLinkUrl: 'https://app.joborc.dev/auth/magic?token=abc' },
    );

    assert.match(rendered.subject, /sign-in/i);
    assert.match(rendered.html, /cid:joborc-logo-light@joborc/);
    assert.match(rendered.html, /cid:joborc-logo-dark@joborc/);
    assert.match(rendered.html, /prefers-color-scheme:\s*dark/);
    assert.match(rendered.html, new RegExp(emailThemes.light.brand.replace('#', '#')));
    assert.match(rendered.text, /https:\/\/app\.joborc\.dev\/auth\/magic\?token=abc/);
    assert.equal(EMAIL_ASSET_PATHS.logoLight, '/email/logo-light.png');
    assert.equal(rendered.attachments.length, 2);
    assert.ok(rendered.attachments[0]!.content.length > 100);
  });

  it('escapes org name in invitation html', () => {
    const rendered = renderInvitationEmail(
      { appBaseUrl: 'https://app.joborc.dev' },
      {
        orgName: `<script>alert("x")</script>`,
        inviteUrl: 'https://app.joborc.dev/invite/1',
      },
    );
    assert.doesNotMatch(rendered.html, /<script>/);
    assert.match(rendered.html, /&lt;script&gt;/);
  });

  it('renders notification detail rows without raw JSON dump', () => {
    const rendered = renderSpendLimitEmail(
      { appBaseUrl: 'https://app.joborc.dev' },
      { data: { limitCents: 5000, dimension: 'compute' } },
    );
    assert.match(rendered.html, /Spend limit/);
    assert.match(rendered.html, /limitCents/);
    assert.doesNotMatch(rendered.text, /\{"limitCents"/);
  });
});
