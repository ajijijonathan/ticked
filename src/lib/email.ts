export interface EmailDeliveryResult {
  sent: boolean;
  provider: "resend" | "fallback";
  fallbackUrl?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseOrigin(raw: string | undefined): { origin: string; host: string } | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  try {
    const withProto = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const url = new URL(withProto);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return { origin: url.origin, host: url.host.toLowerCase() };
  } catch {
    return null;
  }
}

function getTrustedConfiguredOrigins(): Array<{ origin: string; host: string }> {
  const candidates: Array<string | undefined> = [
    process.env.RENDER_EXTERNAL_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
  ];

  const extra = process.env.ALLOWED_ORIGINS;
  if (extra) {
    for (const part of extra.split(",")) {
      candidates.push(part);
    }
  }

  const seen = new Set<string>();
  const trusted: Array<{ origin: string; host: string }> = [];
  for (const item of candidates) {
    const parsed = parseOrigin(item);
    if (parsed && !seen.has(parsed.host)) {
      seen.add(parsed.host);
      trusted.push(parsed);
    }
  }
  return trusted;
}

/**
 * Resolves a safe public origin for password-reset, email-verification, and OAuth links.
 * In production, incoming Host / X-Forwarded-Host headers are ONLY accepted if they match
 * an explicitly configured server origin (preventing Host Header Poisoning).
 */
export function getRequestOrigin(request?: Request): string {
  const isProd = process.env.NODE_ENV === "production";
  const trustedOrigins = getTrustedConfiguredOrigins();
  const trustedByHost = new Map(trustedOrigins.map((t) => [t.host, t.origin]));

  if (request) {
    const forwardedHost = request.headers
      .get("x-forwarded-host")
      ?.split(",")[0]
      ?.trim()
      .toLowerCase();
    const requestHost = (() => {
      try {
        return new URL(request.url).host.toLowerCase();
      } catch {
        return "";
      }
    })();

    if (isProd) {
      if (forwardedHost && trustedByHost.has(forwardedHost)) {
        return trustedByHost.get(forwardedHost)!;
      }
      if (requestHost && trustedByHost.has(requestHost)) {
        return trustedByHost.get(requestHost)!;
      }
    } else {
      // Local development: allow localhost / 127.0.0.1 cleanly
      const devHost = forwardedHost || requestHost;
      if (
        devHost &&
        (devHost.startsWith("localhost") || devHost.startsWith("127.0.0.1"))
      ) {
        return `http://${devHost}`;
      }
      if (devHost && trustedByHost.has(devHost)) {
        return trustedByHost.get(devHost)!;
      }
    }
  }

  if (trustedOrigins.length > 0) {
    return trustedOrigins[0].origin;
  }

  return "http://localhost:3000";
}

function isResendConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY && process.env.RESEND_API_KEY.trim().length > 0
  );
}

function buildBrandedEmailHtml(params: {
  heading: string;
  greeting: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  footerNote: string;
}): string {
  const heading = escapeHtml(params.heading);
  const greeting = escapeHtml(params.greeting);
  const body = escapeHtml(params.body);
  const ctaLabel = escapeHtml(params.ctaLabel);
  const ctaUrl = escapeHtml(params.ctaUrl);
  const footerNote = escapeHtml(params.footerNote);

  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:32px 16px;background-color:#F5F2EB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,sans-serif;color:#171614;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#FCFBF8;border:1px solid rgba(23,22,20,0.09);border-radius:22px;overflow:hidden;">
      <tr>
        <td style="padding:28px 32px 20px;background:#171614;color:#FAF7F2;">
          <span style="font-size:18px;font-weight:700;letter-spacing:-0.03em;">Ticked</span>
        </td>
      </tr>
      <tr>
        <td style="padding:32px;">
          <h1 style="margin:0 0 12px;font-size:22px;font-weight:600;letter-spacing:-0.025em;color:#171614;">${heading}</h1>
          <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#57534E;">${greeting}</p>
          <p style="margin:0 0 26px;font-size:15px;line-height:1.6;color:#57534E;">${body}</p>
          <a href="${ctaUrl}" style="display:inline-block;padding:13px 24px;border-radius:14px;background:#D95D39;color:#FFFFFF;font-size:14px;font-weight:600;text-decoration:none;">${ctaLabel}</a>
          <p style="margin:26px 0 0;font-size:12px;line-height:1.6;color:#8C857B;word-break:break-all;">
            Or copy and paste this link into your browser:<br />
            <a href="${ctaUrl}" style="color:#D95D39;text-decoration:underline;">${ctaUrl}</a>
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:18px 32px;border-top:1px solid rgba(23,22,20,0.07);font-size:12px;color:#8C857B;">
          ${footerNote}
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

async function sendViaResend(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  actionUrl: string;
}): Promise<EmailDeliveryResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    // Never expose live password-reset or verification tokens in HTTP responses in production
    if (process.env.NODE_ENV === "production") {
      console.error(
        `[Ticked Security] RESEND_API_KEY is not configured in production; refusing to expose fallback link for ${params.to}.`
      );
      return {
        sent: false,
        provider: "fallback",
      };
    }

    console.info(
      `[Ticked Email Dev Fallback] RESEND_API_KEY not configured. Action link for ${params.to}: ${params.actionUrl}`
    );
    return {
      sent: false,
      provider: "fallback",
      fallbackUrl: params.actionUrl,
    };
  }

  const from = process.env.EMAIL_FROM?.trim() || "Ticked <onboarding@resend.dev>";

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
      text: params.text,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error(`Resend API error (${res.status}):`, errText);
    throw new Error("Email delivery failed");
  }

  return {
    sent: true,
    provider: "resend",
  };
}

export async function sendVerificationEmail(params: {
  to: string;
  name?: string | null;
  verifyUrl: string;
}): Promise<EmailDeliveryResult> {
  const greeting = params.name ? `Hi ${params.name},` : "Welcome to Ticked,";
  const html = buildBrandedEmailHtml({
    heading: "Verify your email address",
    greeting,
    body: "Confirm your email address so your Ticked workspace and account recovery stay protected. This verification link expires in 24 hours.",
    ctaLabel: "Verify email address",
    ctaUrl: params.verifyUrl,
    footerNote:
      "If you didn't create a Ticked account, you can safely ignore this email.",
  });
  const text = `${greeting}\n\nConfirm your email address for Ticked (link expires in 24 hours):\n${params.verifyUrl}\n\nIf you didn't create a Ticked account, you can safely ignore this email.`;

  return sendViaResend({
    to: params.to,
    subject: "Verify your Ticked email address",
    html,
    text,
    actionUrl: params.verifyUrl,
  });
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name?: string | null;
  resetUrl: string;
}): Promise<EmailDeliveryResult> {
  const greeting = params.name ? `Hi ${params.name},` : "Hello,";
  const html = buildBrandedEmailHtml({
    heading: "Reset your password",
    greeting,
    body: "We received a request to reset the password for your Ticked workspace. Click the button below to choose a new password. This link expires in 1 hour and can only be used once.",
    ctaLabel: "Reset password",
    ctaUrl: params.resetUrl,
    footerNote:
      "If you didn't request a password reset, no changes have been made to your account.",
  });
  const text = `${greeting}\n\nReset your Ticked password (expires in 1 hour, single-use):\n${params.resetUrl}\n\nIf you didn't request a password reset, no changes have been made to your account.`;

  return sendViaResend({
    to: params.to,
    subject: "Reset your Ticked password",
    html,
    text,
    actionUrl: params.resetUrl,
  });
}

export { isResendConfigured };
