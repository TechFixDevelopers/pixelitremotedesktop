const { Resend } = require("resend");

// Initialize Resend — set RESEND_API_KEY in your environment
const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_EMAIL = process.env.FROM_EMAIL || "Pixel IT Connect <noreply@pixelit.com.ar>";
const APP_NAME = "Pixel IT Connect";
const APP_URL = process.env.APP_URL || "http://localhost:3000";

// #17: HTML-encode user-provided strings to prevent XSS
function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

// HTML Email template
function buildConsentEmailHtml({ soporteName, code, expiresInMinutes }) {
  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Solicitud de acceso remoto</title>
</head>
<body style="margin:0;padding:0;background:#0A0E1F;font-family:'Geist',-apple-system,BlinkMacSystemFont,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0A0E1F;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" border="0" style="background:#141A2E;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,0.08);">

          <!-- Header -->
          <tr>
            <td style="padding:32px 40px 24px;border-bottom:1px solid rgba(255,255,255,0.06);">
              <table cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="width:40px;background:#15B9EE;border-radius:8px;text-align:center;padding:8px;">
                    <span style="font-size:14px;font-weight:700;color:#05070F;">pi</span>
                  </td>
                  <td style="padding-left:12px;">
                    <span style="font-size:14px;font-weight:600;color:#EEF2F7;letter-spacing:-0.01em;">${APP_NAME}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px 40px;">
              <h1 style="margin:0 0 8px;font-size:22px;font-weight:600;color:#EEF2F7;letter-spacing:-0.02em;">
                Solicitud de acceso remoto
              </h1>
              <p style="margin:0 0 24px;font-size:14px;color:#8B98AD;line-height:1.6;">
                <strong style="color:#15B9EE;">${escapeHtml(soporteName)}</strong> solicita acceso remoto a tu equipo.
              </p>

              <!-- Code Box -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0A0E1F;border-radius:12px;padding:24px;text-align:center;margin-bottom:24px;">
                <tr>
                  <td>
                    <p style="margin:0 0 8px;font-size:11px;font-weight:500;color:#8B98AD;text-transform:uppercase;letter-spacing:0.15em;">
                      Tu código de aprobación
                    </p>
                    <p style="margin:0;font-size:36px;font-weight:700;color:#15B9EE;letter-spacing:0.25em;font-family:monospace;">
                      ${code}
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Info -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:16px;">
                <tr>
                  <td style="padding:12px 16px;background:rgba(22,196,127,0.08);border-radius:8px;border:1px solid rgba(22,196,127,0.15);">
                    <p style="margin:0;font-size:12px;color:#16C47F;line-height:1.6;">
                      🔒 Tu consentimiento es obligatorio. Nadie puede acceder a tu equipo sin que vos apruebes este código. Podés revocar el acceso en cualquier momento durante la sesión.
                    </p>
                  </td>
                </tr>
              </table>

              <p style="margin:0;font-size:12px;color:#5E6B82;line-height:1.6;">
                Este código expira en <strong style="color:#F5B841;">${expiresInMinutes} minutos</strong>. Si no solicitaste este acceso, ignorá este email.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:20px 40px;border-top:1px solid rgba(255,255,255,0.06);">
              <p style="margin:0;font-size:11px;color:#3F4A5E;text-align:center;line-height:1.6;">
                ${APP_NAME} · Soporte técnico remoto con consentimiento explícito<br>
                Este email fue enviado automáticamente. No respondas a este mensaje.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

function buildApprovalEmailHtml({ soporteName, clientName }) {
  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Acceso aprobado</title>
</head>
<body style="margin:0;padding:0;background:#0A0E1F;font-family:system-ui,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0A0E1F;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" border="0" style="background:#141A2E;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,0.08);">
          <tr>
            <td style="padding:32px 40px;">
              <div style="text-align:center;">
                <div style="display:inline-block;width:56px;height:56px;background:rgba(22,196,127,0.1);border-radius:50%;line-height:56px;font-size:28px;margin-bottom:16px;">✅</div>
                <h1 style="margin:0 0 8px;font-size:22px;font-weight:600;color:#EEF2F7;">Acceso aprobado</h1>
                <p style="margin:0;font-size:14px;color:#8B98AD;line-height:1.6;">
                  <strong style="color:#16C47F;">${escapeHtml(soporteName)}</strong> ahora tiene acceso remoto a <strong style="color:#EEF2F7;">${escapeHtml(clientName) || "tu equipo"}</strong>.
                </p>
                <p style="margin:16px 0 0;font-size:12px;color:#5E6B82;">
                  Podés finalizar la sesión en cualquier momento desde el indicador de acceso remoto en tu pantalla.
                </p>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 40px;border-top:1px solid rgba(255,255,255,0.06);">
              <p style="margin:0;font-size:11px;color:#3F4A5E;text-align:center;">${APP_NAME} · No respondas este email</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

// ── Send consent email ──
async function sendConsentEmail({ to, code, soporteName, expiresInMinutes = 15 }) {
  const html = buildConsentEmailHtml({ soporteName, code, expiresInMinutes });

  try {
    const { data, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [to],
      subject: "Solicitud de acceso remoto",
      html,
    });

    if (error) {
      console.error("[Resend Error]", error);
      return { ok: false, error: error.message };
    }

    console.log(`[Email sent] To: ${to} | ID: ${data?.id}`);
    return { ok: true, messageId: data?.id };
  } catch (err) {
    console.error(`[Email send exception] ${err.message}`);
    return { ok: false, error: err.message };
  }
}

// ── Send approval notification ──
async function sendApprovalNotification({ to, soporteName, clientName }) {
  const html = buildApprovalEmailHtml({ soporteName, clientName });

  try {
    const { data } = await resend.emails.send({
      from: FROM_EMAIL,
      to: [to],
      subject: "Acceso remoto aprobado",
      html,
    });
    return { ok: true, messageId: data?.id };
  } catch (err) {
    console.error(`[Approval notification error] ${err.message}`);
    return { ok: false, error: err.message };
  }
}

module.exports = { sendConsentEmail, sendApprovalNotification, FROM_EMAIL, APP_NAME, APP_URL };