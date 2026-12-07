const nodemailer = require("nodemailer");
const logger = require("../lib/logger");

let transporter = null;

const smtpPort = () => {
  const port = Number(process.env.SMTP_PORT);
  return Number.isFinite(port) && port > 0 ? port : 587;
};

const smtpSecure = () => {
  const configured = process.env.SMTP_SECURE;
  if (configured !== undefined && configured !== "") {
    return String(configured).toLowerCase() === "true";
  }
  return smtpPort() === 465;
};

const isEmailConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);

const getTransporter = () => {
  if (transporter) return transporter;

  const user = process.env.SMTP_USER;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: smtpPort(),
    secure: smtpSecure(),
    auth: user ? { user, pass: process.env.SMTP_PASS } : undefined,
  });
  return transporter;
};

const safeHeaderValue = (value) => String(value ?? "").replace(/[\r\n]+/g, " ").trim();

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const fromAddress = (orgName) => {
  const fromName = safeHeaderValue(process.env.SMTP_FROM_NAME || orgName);
  return process.env.SMTP_FROM_NAME
    ? { name: fromName, address: process.env.SMTP_FROM }
    : process.env.SMTP_FROM;
};

const buildSubmissionEmailText = ({ name, ticket, orgName, url }) =>
  [
    `Hello ${safeHeaderValue(name)},`,
    "",
    `Thanks for contacting ${safeHeaderValue(orgName)}. We received your request and opened ticket ${safeHeaderValue(ticket.ticketNumber)}.`,
    "",
    `Subject: ${safeHeaderValue(ticket.subject)}`,
    "Status: Open",
    "",
    "View your ticket and reply here:",
    String(url || ""),
    "",
    "This private link works for 7 days. A member of our team will follow up as soon as possible.",
    "If you need to add more details, you can reply to this email or use the link above.",
    "",
    `— ${safeHeaderValue(orgName)}`,
  ].join("\n");

const buildSubmissionEmailHtml = ({ name, ticket, orgName, url }) => {
  const safeName = escapeHtml(safeHeaderValue(name));
  const safeOrg = escapeHtml(safeHeaderValue(orgName));
  const safeNumber = escapeHtml(safeHeaderValue(ticket.ticketNumber));
  const safeSubject = escapeHtml(safeHeaderValue(ticket.subject));
  const safeUrl = escapeHtml(String(url || ""));
  const preheader = `We received your request (${safeHeaderValue(ticket.ticketNumber)}). View your ticket and reply online.`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="x-apple-disable-message-reformatting" />
    <title>We received your request</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f6f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2937;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f8;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">
            <tr>
              <td style="background-color:#111827;padding:24px 32px;">
                <p style="margin:0;font-size:14px;letter-spacing:0.04em;text-transform:uppercase;color:#9ca3af;">${safeOrg}</p>
                <h1 style="margin:8px 0 0;font-size:24px;line-height:1.3;font-weight:600;color:#ffffff;">We received your request</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#374151;">Hello ${safeName},</p>
                <p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#374151;">
                  Thanks for contacting <strong>${safeOrg}</strong>. Your request has been received and a ticket has been opened.
                  A member of our team will follow up as soon as possible.
                </p>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;margin:0 0 24px;">
                  <tr>
                    <td style="padding:20px 24px;">
                      <p style="margin:0 0 12px;font-size:12px;letter-spacing:0.05em;text-transform:uppercase;color:#6b7280;font-weight:600;">Ticket details</p>
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:15px;line-height:1.6;">
                        <tr>
                          <td style="padding:4px 0;color:#6b7280;width:90px;vertical-align:top;">Ticket</td>
                          <td style="padding:4px 0;color:#111827;font-weight:600;vertical-align:top;">${safeNumber}</td>
                        </tr>
                        <tr>
                          <td style="padding:4px 0;color:#6b7280;vertical-align:top;">Subject</td>
                          <td style="padding:4px 0;color:#111827;vertical-align:top;">${safeSubject}</td>
                        </tr>
                        <tr>
                          <td style="padding:4px 0;color:#6b7280;vertical-align:top;">Status</td>
                          <td style="padding:4px 0;vertical-align:top;">
                            <span style="display:inline-block;padding:2px 10px;border-radius:999px;background-color:#ecfdf5;color:#047857;font-size:13px;font-weight:600;">Open</span>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 20px;font-size:16px;line-height:1.6;color:#374151;">
                  You can view your ticket and send replies using the private link below:
                </p>

                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
                  <tr>
                    <td align="center" style="border-radius:8px;background-color:#2563eb;">
                      <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">
                        View your ticket
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#6b7280;">
                  If the button doesn't work, copy and paste this link into your browser:
                </p>
                <p style="margin:0 0 24px;font-size:13px;line-height:1.6;word-break:break-all;">
                  <a href="${safeUrl}" style="color:#2563eb;text-decoration:underline;">${safeUrl}</a>
                </p>

                <hr style="border:none;border-top:1px solid #e5e7eb;margin:0 0 20px;" />
                <p style="margin:0;font-size:13px;line-height:1.6;color:#6b7280;">
                  This link is private to you and works for 7 days. If you need to add more details, reply to this email or use the link above.
                </p>
              </td>
            </tr>
            <tr>
              <td style="background-color:#f9fafb;padding:20px 32px;border-top:1px solid #e5e7eb;">
                <p style="margin:0;font-size:13px;line-height:1.6;color:#6b7280;">&mdash; ${safeOrg}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
};

/**
 * sendSubmissionConfirmation — delivers one combined email for a public form
 * submission: the receipt (ticket number/subject/status) plus the private
 * customer portal link. Returns false when SMTP is not configured so callers
 * can keep the ticket and report confirmationSent accurately. Real send
 * failures are thrown and handled (logged) by the caller.
 */
const sendSubmissionConfirmation = async ({ to, name, ticket, orgName, url }) => {
  if (!isEmailConfigured()) {
    logger.warn("SMTP is not configured; skipping submission confirmation email", {
      ticketNumber: ticket.ticketNumber,
    });
    return false;
  }

  await getTransporter().sendMail({
    from: fromAddress(orgName),
    to,
    subject: `[${safeHeaderValue(ticket.ticketNumber)}] We received your request`,
    text: buildSubmissionEmailText({ name, ticket, orgName, url }),
    html: buildSubmissionEmailHtml({ name, ticket, orgName, url }),
  });

  return true;
};

const buildCustomerLinkText = ({ name, ticket, orgName, url }) =>
  [
    `Hello ${safeHeaderValue(name)},`,
    "",
    `You can follow ticket ${safeHeaderValue(ticket.ticketNumber)} from ${safeHeaderValue(orgName)} online.`,
    "",
    "View the ticket and reply here:",
    String(url || ""),
    "",
    "This link is private to you and works for 7 days.",
    "",
    `— ${safeHeaderValue(orgName)}`,
  ].join("\n");

/**
 * sendCustomerAccessLink — emails the private customer link. Returns false
 * when SMTP is not configured. Real send failures are thrown for the caller
 * to log so the ticket and comment stay saved.
 */
const sendCustomerAccessLink = async ({ to, name, ticket, orgName, url }) => {
  if (!isEmailConfigured()) {
    logger.warn("SMTP is not configured; skipping customer access link email", {
      ticketNumber: ticket.ticketNumber,
    });
    return false;
  }

  await getTransporter().sendMail({
    from: fromAddress(orgName),
    to,
    subject: `[${safeHeaderValue(ticket.ticketNumber)}] View your support ticket`,
    text: buildCustomerLinkText({ name, ticket, orgName, url }),
  });

  return true;
};

module.exports = {
  isEmailConfigured,
  buildSubmissionEmailText,
  buildSubmissionEmailHtml,
  sendSubmissionConfirmation,
  buildCustomerLinkText,
  sendCustomerAccessLink,
};
