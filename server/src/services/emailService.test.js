const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const {
  buildSubmissionEmailText,
  buildSubmissionEmailHtml,
  buildCustomerLinkText,
  isEmailConfigured,
} = require("./emailService");

describe("emailService", () => {
  test("builds a combined submission text email with receipt and ticket link", () => {
    const text = buildSubmissionEmailText({
      name: "Ada",
      orgName: "Acme Support",
      ticket: { ticketNumber: "#0042", subject: "Cannot sign in" },
      url: "https://support.example.com/t/abc123",
    });

    assert.match(text, /Hello Ada,/);
    assert.match(text, /Acme Support/);
    assert.match(text, /#0042/);
    assert.match(text, /Subject: Cannot sign in/);
    assert.match(text, /Status: Open/);
    assert.match(text, /https:\/\/support\.example\.com\/t\/abc123/);
    assert.match(text, /private link works for 7 days/i);
  });

  test("strips header-breaking newlines from reflected values in the submission email", () => {
    const text = buildSubmissionEmailText({
      name: "Ada\r\nBcc: attacker@example.com",
      orgName: "Acme",
      ticket: { ticketNumber: "#0001", subject: "Hello\nWorld" },
      url: "https://support.example.com/t/token",
    });

    assert.doesNotMatch(text, /\r/);
    assert.match(text, /Hello Ada Bcc: attacker@example.com,/);
    assert.match(text, /Subject: Hello World/);
  });

  test("builds a submission HTML email with escaped values and the ticket link", () => {
    const html = buildSubmissionEmailHtml({
      name: "Ada <Admin>",
      orgName: "Acme & Co",
      ticket: { ticketNumber: "#0042", subject: "Need help <now>" },
      url: "https://support.example.com/t/abc123?x=1&y=2",
    });

    assert.match(html, /Hello Ada &lt;Admin&gt;,/);
    assert.match(html, /Acme &amp; Co/);
    assert.match(html, /#0042/);
    assert.match(html, /Need help &lt;now&gt;/);
    assert.match(html, /https:\/\/support\.example\.com\/t\/abc123\?x=1&amp;y=2/);
    assert.match(html, /View your ticket/);
    assert.doesNotMatch(html, /<Admin>/);
  });

  test("keeps the customer link text builder for comment notifications", () => {
    const text = buildCustomerLinkText({
      name: "Ada",
      orgName: "Acme Support",
      ticket: { ticketNumber: "#0042", subject: "Cannot sign in" },
      url: "https://support.example.com/t/abc123",
    });

    assert.match(text, /#0042/);
    assert.match(text, /https:\/\/support\.example\.com\/t\/abc123/);
  });

  test("reports SMTP as unconfigured when host/from are absent", () => {
    const previousHost = process.env.SMTP_HOST;
    const previousFrom = process.env.SMTP_FROM;
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_FROM;
    try {
      assert.equal(isEmailConfigured(), false);
    } finally {
      if (previousHost !== undefined) process.env.SMTP_HOST = previousHost;
      if (previousFrom !== undefined) process.env.SMTP_FROM = previousFrom;
    }
  });
});
