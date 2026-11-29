import { EmailMessage } from "cloudflare:email";
import type { Env } from "../env";
import { randomToken } from "./crypto";
import { log } from "./log";

export interface Mail {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
}

const encoder = new TextEncoder();

function base64Utf8(input: string): string {
  let bin = "";
  for (const b of encoder.encode(input)) bin += String.fromCharCode(b);
  return btoa(bin);
}

/** RFC 2045 caps lines at 76 characters. */
function wrap(b64: string): string {
  return b64.replace(/.{1,76}/g, "$&\r\n").trimEnd();
}

/** RFC 2047 encoded-word for headers that may carry non-ASCII. */
function headerText(value: string): string {
  // biome-ignore lint/suspicious/noControlCharactersInRegex: checking for plain printable ASCII
  return /^[\x20-\x7e]*$/.test(value) ? value : `=?UTF-8?B?${base64Utf8(value)}?=`;
}

/** "Worn <hello@worn.app>" -> "hello@worn.app". */
export function addressOf(mailbox: string): string {
  const match = mailbox.match(/<([^>]+)>/);
  return (match ? match[1] : mailbox).trim();
}

function formatMailbox(mailbox: string): string {
  const match = mailbox.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (!match || !match[1]) return addressOf(mailbox);
  return `${headerText(match[1].replace(/^"|"$/g, ""))} <${match[2]}>`;
}

/**
 * A plain multipart/alternative message. Small enough to read in one go, and
 * it keeps the Worker free of a MIME dependency.
 */
export function buildMime(mail: Mail, now = new Date()): string {
  const boundary = `worn-${randomToken(12)}`;
  const domain = addressOf(mail.from).split("@")[1] ?? "localhost";
  const headers = [
    `From: ${formatMailbox(mail.from)}`,
    `To: ${addressOf(mail.to)}`,
    `Subject: ${headerText(mail.subject)}`,
    `Date: ${now.toUTCString()}`,
    `Message-ID: <${randomToken(16)}@${domain}>`,
    "MIME-Version: 1.0",
    "Auto-Submitted: auto-generated",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];
  const part = (type: string, body: string) =>
    [
      `--${boundary}`,
      `Content-Type: ${type}; charset=utf-8`,
      "Content-Transfer-Encoding: base64",
      "",
      wrap(base64Utf8(body)),
    ].join("\r\n");

  return [
    headers.join("\r\n"),
    "",
    part("text/plain", mail.text),
    part("text/html", mail.html),
    `--${boundary}--`,
    "",
  ].join("\r\n");
}

export async function sendMail(env: Env, mail: Mail): Promise<void> {
  const raw = buildMime(mail);
  await env.EMAIL.send(new EmailMessage(addressOf(mail.from), addressOf(mail.to), raw));
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

export function loginCodeMail(from: string, to: string, code: string): Mail {
  const spaced = `${code.slice(0, 3)} ${code.slice(3)}`;
  const text = [
    "Your Worn sign-in code:",
    "",
    spaced,
    "",
    "It works once and expires in 10 minutes.",
    "If you did not ask for it, ignore this email. Nothing changes until the code is used.",
    "",
    "Worn. A ledger, not a stylist.",
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
<body style="margin:0;padding:0;background:#ffffff;color:#0f1216;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;">
    <tr><td align="center" style="padding:40px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;">
        <tr><td style="font-family:'Libre Caslon Text',Georgia,serif;font-size:28px;letter-spacing:-0.5px;padding-bottom:24px;border-bottom:1px solid #e3e5e8;">Worn</td></tr>
        <tr><td style="font-family:Inter,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;line-height:22px;padding-top:24px;">Your sign-in code:</td></tr>
        <tr><td style="font-family:'IBM Plex Mono',Menlo,Consolas,monospace;font-size:32px;letter-spacing:6px;padding:16px 0 20px;">${escapeHtml(spaced)}</td></tr>
        <tr><td style="font-family:Inter,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;font-size:14px;line-height:21px;color:#4b5159;">It works once and expires in 10 minutes. If you did not ask for it, ignore this email. Nothing changes until the code is used.</td></tr>
        <tr><td style="font-family:'IBM Plex Mono',Menlo,Consolas,monospace;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#4b5159;padding-top:32px;border-top:1px solid #e3e5e8;margin-top:32px;">A ledger, not a stylist</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { from, to, subject: `${code} is your Worn code`, text, html };
}

export async function sendLoginCode(env: Env, email: string, code: string): Promise<void> {
  if (env.APP_ENV === "development") {
    log("info", "login code (development, not sent)", { email, code });
    return;
  }
  await sendMail(env, loginCodeMail(env.MAIL_FROM, email, code));
}
