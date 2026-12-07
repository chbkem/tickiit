const logger = require("../lib/logger");
const customerTicketService = require("./customerTicketService");
const emailService = require("./emailService");
const { DEFAULT_ORG_NAME } = require("../constants/organization");

const issueAndSendLink = async (
  { ticket, to, name, orgName = DEFAULT_ORG_NAME },
  { issue = customerTicketService.issueAccessToken, send, ...deps } = {},
) => {
  try {
    const access = await issue({ ticketId: ticket.id }, deps);
    const sent = await send({
      to,
      name,
      ticket,
      orgName,
      url: access.url,
    });
    return { sent, hashPrefix: access.hashPrefix };
  } catch (error) {
    logger.error("Failed to issue or send customer access link", {
      ticketId: ticket && ticket.id,
      ticketNumber: ticket && ticket.ticketNumber,
      errorMessage: error.message,
    });
    return { sent: false, hashPrefix: null };
  }
};

/**
 * sendFreshCustomerLink — issues one access token and emails its link.
 * A failure here never fails the ticket or comment that triggered it, so the
 * caller can keep its mutation and report success. A raw token is never logged.
 */
const sendFreshCustomerLink = async (args, { send = emailService.sendCustomerAccessLink, ...deps } = {}) =>
  issueAndSendLink(args, { send, ...deps });

/**
 * sendSubmissionConfirmation — issues one access token and sends the combined
 * submission confirmation (receipt + private ticket link) as a single email.
 * Failures are swallowed so the ticket creation still succeeds.
 */
const sendSubmissionConfirmation = async (
  args,
  { send = emailService.sendSubmissionConfirmation, ...deps } = {},
) => issueAndSendLink(args, { send, ...deps });

module.exports = { sendFreshCustomerLink, sendSubmissionConfirmation };
