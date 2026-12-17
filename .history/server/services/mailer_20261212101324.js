import nodemailer from 'nodemailer';
import { getDb } from '../config/db.js';

function getSmtpConfig() {
  const host = (process.env.SMTP_HOST || '').trim();
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const from = (process.env.SMTP_FROM || user || 'noreply@rewildsrilanka.org').trim();

  if (!host || !user || !pass) return null;
  return {
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    from,
  };
}

function logEmail(recipient, subject, text, status) {
  try {
    const db = getDb();
    db.prepare(
      'INSERT INTO email_logs (channel, recipient, subject, body_preview, status) VALUES (?, ?, ?, ?, ?)'
    ).run('email', recipient, subject, String(text || '').slice(0, 400), status);
  } catch (err) {
    console.error('[mailer] Failed to persist email log:', err.message);
  }
}

export async function sendNotificationEmail({ to, subject, text }) {
  const recipient = String(to || '').trim();
  if (!recipient) return { sent: false, status: 'Skipped (No recipient)' };

  const smtp = getSmtpConfig();
  if (!smtp) {
    const status = 'Logged locally (SMTP not configured)';
    logEmail(recipient, subject, text, status);
    return { sent: false, status };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: smtp.auth,
    });
    await transporter.sendMail({
      from: smtp.from,
      to: recipient,
      subject,
      text,
    });
    logEmail(recipient, subject, text, 'Sent');
    return { sent: true, status: 'Sent' };
  } catch (err) {
    const status = `Failed (${err.message})`;
    logEmail(recipient, subject, text, status);
    return { sent: false, status };
  }
}

export async function notifyApplicationReceived(application, adminEmail) {
  await sendNotificationEmail({
    to: application.email,
    subject: `Rewild Sri Lanka — Application Received (#${application._id})`,
    text:
      `Hello ${application.fullName},\n\n` +
      `Thank you for applying to Rewild Sri Lanka (${application.applicationType}).\n` +
      `Your reference ID is #${application._id} and your current status is "${application.status}".\n` +
      `You can check status updates anytime on our website using your reference ID and email address.\n\n` +
      `Warm regards,\nRewild Sri Lanka Camp Team`,
  });

  if (adminEmail) {
    await sendNotificationEmail({
      to: adminEmail,
      subject: `New Volunteer Application #${application._id} — ${application.fullName}`,
      text:
        `A new ${application.applicationType} volunteer application was submitted.\n` +
        `Applicant: ${application.fullName} (${application.email}, ${application.country})\n` +
        `Participants: ${application.participantsCount}\n` +
        `Preferred arrival: ${application.arrivalDate || 'Flexible'} (${application.duration})`,
    });
  }
}

export async function notifyApplicationStatusChanged(application) {
  await sendNotificationEmail({
    to: application.email,
    subject: `Rewild Sri Lanka — Application #${application._id} Status: ${application.status}`,
    text:
      `Hello ${application.fullName},\n\n` +
      `Your Rewild Sri Lanka volunteer application (#${application._id}) has been updated to: ${application.status}.\n` +
      (application.adminNotes ? `Coordinator note: ${application.adminNotes}\n` : '') +
      `\nThank you for your interest in restoring Sri Lanka's mountain forests.\n` +
      `Rewild Sri Lanka Camp Team`,
  });
}

export async function notifyDonationVerified(donation) {
  if (!donation.donorEmail) return;
  await sendNotificationEmail({
    to: donation.donorEmail,
    subject: `Rewild Sri Lanka — Verified Contribution Receipt (${donation.paymentReference})`,
    text:
      `Hello ${donation.donorName},\n\n` +
      `We have received confirmation from our payment provider for your contribution of ` +
      `${donation.currency} ${Number(donation.amount).toFixed(2)} (${donation.purpose}).\n` +
      `Reference: ${donation.paymentReference}\n\n` +
      `Thank you for supporting native mountain reforestation in Sri Lanka.\nRewild Sri Lanka Camp Team`,
  });
}

