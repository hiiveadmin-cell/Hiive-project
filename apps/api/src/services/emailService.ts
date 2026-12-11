import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';

let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (transporter) return transporter;
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    return null;
  }
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 7000,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  });
  return transporter;
}

export async function sendEmail(params: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<{ sent: boolean; reason?: string }> {
  // 1. Prefer Brevo HTTPS API (port 443 — works on Render Free Tier)
  const brevoKey = (process.env.BREVO_API_KEY || '').trim();
  const brevoSender = (process.env.BREVO_SENDER_EMAIL || env.SMTP_USER || '').trim();

  if (brevoKey && brevoSender) {
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          'api-key': brevoKey,
        },
        body: JSON.stringify({
          sender: { name: 'HiiVE Programme Team', email: brevoSender },
          to: [{ email: params.to }],
          subject: params.subject,
          textContent: params.text,
          htmlContent: params.html || `<p>${params.text}</p>`,
        }),
        signal: AbortSignal.timeout(7000),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.error(`[emailService] Brevo HTTP ${res.status}:`, errText);
        return { sent: false, reason: `brevo_${res.status}` };
      }

      return { sent: true };
    } catch (err) {
      console.error('[emailService] Brevo request failed:', err);
      return { sent: false, reason: err instanceof Error ? err.message : 'brevo_failed' };
    }
  }

  // 2. Fallback to SMTP (only for local / non-blocked servers)
  const tx = getTransporter();
  if (!tx) {
    console.info(`[emailService] Email not configured. Would send to ${params.to}: ${params.subject}`);
    return { sent: false, reason: 'email_not_configured' };
  }
  try {
    await tx.sendMail({
      from: env.SMTP_FROM,
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
    return { sent: true };
  } catch (err) {
    console.error('[emailService] Failed to send email:', err);
    return { sent: false, reason: err instanceof Error ? err.message : 'send_failed' };
  }
}

export async function sendOtpEmail(
  to: string,
  otp: string,
  purpose: 'signup' | 'login'
): Promise<{ sent: boolean; reason?: string }> {
  const label = purpose === 'signup' ? 'Account Verification' : 'Console Sign-In';
  return sendEmail({
    to,
    subject: `HiiVE ${label} — Your 6-digit OTP`,
    text: `Your HiiVE verification code is: ${otp}\n\nThis code expires in 5 minutes. Do not share it with anyone.`,
    html: `<div style="font-family:sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px;">
      <h2 style="margin:0 0 12px;color:#14213d;">HiiVE ${label}</h2>
      <p style="color:#4b5563;">Use the 6-digit one-time code below to verify your email address:</p>
      <div style="font-size:28px;font-weight:700;letter-spacing:6px;padding:14px 20px;background:#fef3c7;color:#92400e;border-radius:8px;text-align:center;margin:16px 0;">${otp}</div>
      <p style="color:#6b7280;font-size:13px;">This code expires in 5 minutes. If you did not request this, you can safely ignore this email.</p>
    </div>`,
  });
}

export async function sendTeamStatusEmail(params: {
  to: string;
  teamName: string;
  leadName: string;
  ref: string;
  ideaTitle: string;
  statusLabel: string;
  reason?: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const reasonLine = params.reason ? `\nNote / Reason: ${params.reason}\n` : '';
  const reasonHtml = params.reason
    ? `<p style="background:#f9fafb;padding:10px 14px;border-left:3px solid #d97706;color:#374151;"><strong>Note:</strong> ${params.reason}</p>`
    : '';
  return sendEmail({
    to: params.to,
    subject: `[HiiVE Legrand Challenge] ${params.ref} — Status Update: ${params.statusLabel}`,
    text: `Dear ${params.leadName},\n\nYour team "${params.teamName}" (${params.ref}) for "${params.ideaTitle}" has been updated to: ${params.statusLabel}.\n${reasonLine}\nRegards,\nHiiVE Programme Team`,
    html: `<div style="font-family:sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px;">
      <h2 style="margin:0 0 12px;color:#14213d;">Legrand-HiiVE Sustainable Packaging Challenge</h2>
      <p>Dear <strong>${params.leadName}</strong>,</p>
      <p>Your team <strong>${params.teamName}</strong> (Ref: <code>${params.ref}</code>) for <em>${params.ideaTitle}</em> has a status update:</p>
      <div style="padding:12px 16px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;border-radius:8px;font-weight:600;margin:16px 0;">
        Status: ${params.statusLabel}
      </div>
      ${reasonHtml}
      <p style="color:#6b7280;font-size:13px;margin-top:20px;">This is an automated notification to the Team Lead from the HiiVE Admin Console.</p>
    </div>`,
  });
}