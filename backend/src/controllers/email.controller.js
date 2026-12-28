import { aiEmailService } from '../services/claudeService.js';
import { emailService } from '../services/emailService.js';

const emailCounts = new Map();
const RATE_LIMIT = 10;
const RATE_WINDOW = 60 * 60 * 1000;

setInterval(() => {
  for (const [key, r] of emailCounts) if (r.resetAt < Date.now()) emailCounts.delete(key);
}, RATE_WINDOW).unref();
function checkRateLimit(userId) {
  const now = Date.now();
  const userRecord = emailCounts.get(userId) || { count: 0, resetAt: now + RATE_WINDOW };

  if (now > userRecord.resetAt) {
    userRecord.count = 0;
    userRecord.resetAt = now + RATE_WINDOW;
  }

  if (userRecord.count >= RATE_LIMIT) {
    return false;
  }

  userRecord.count++;
  emailCounts.set(userId, userRecord);
  return true;
}

export const generateEmail = async (req, res) => {
  try {
    const { context } = req.body;

    if (typeof context !== 'string' || context.length > 6000 || context.trim().length === 0) {
      return res.status(400).json({ message: 'Context is required' });
    }

    if (!checkRateLimit(req.userId)) {
      return res.status(429).json({
        message: 'Rate limit exceeded. Maximum 10 emails per hour.',
      });
    }

    const emailData = await aiEmailService.generateEmail(context);

    res.json({
      recipient: emailData.recipient,
      subject: emailData.subject,
      body: emailData.body,
    });
  } catch (error) {
    res.status(500).json({
      message: 'Failed to generate email',
    });
  }
};

export const sendEmail = async (req, res) => {
  try {
    const { recipient, subject, body } = req.body;

    if (
      ![recipient, subject, body].every((x) => typeof x === 'string' && x.trim()) ||
      !/^[^\s,;<>@]+@[^\s,;<>@]+\.[^\s,;<>@]+$/.test(recipient) ||
      /[\r\n]/.test(subject) ||
      subject.length > 250 ||
      body.length > 20000
    ) {
      return res.status(400).json({
        message: 'Recipient, subject, and body are required',
      });
    }

    if (!checkRateLimit('send:' + req.userId))
      return res.status(429).json({ message: 'Hourly send limit reached.' });

    const result = await emailService.sendEmail(recipient, subject, body);

    res.json({
      success: true,
      sentAt: result.sentAt,
      messageId: result.messageId,
    });
  } catch (error) {
    res.status(500).json({
      message: 'Failed to send email',
    });
  }
};
