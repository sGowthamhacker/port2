import type { VercelRequest, VercelResponse } from '@vercel/node';
import * as nodemailer from 'nodemailer';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Add CORS headers just in case Vercel is blocking cross-origin or preflight
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const body = req.body || {};
    const name = body.name;
    const email = body.email;
    const message = body.message;

    if (!email || !name) {
      return res.status(400).json({ error: "Name and email are required." });
    }

    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const notificationRecipient = process.env.NOTIFICATION_EMAIL || smtpUser;

    if (!smtpUser || !smtpPass) {
      console.error("Missing SMTP credentials");
      return res.status(500).json({ error: "Server email configuration is missing." });
    }

    // Configure SMTP transport with Gmail
    const createTransport = nodemailer.createTransport || (nodemailer as any).default?.createTransport;
    
    if (!createTransport) {
      return res.status(500).json({ error: "Failed to initialize nodemailer transport." });
    }

    const transporter = createTransport({
      service: "gmail",
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const timestamp = new Date().toUTCString();

    const mailOptions = {
      from: `"Gowtham Portfolio" <${smtpUser}>`,
      to: `${notificationRecipient}, ${smtpUser}`,
      replyTo: email,
      subject: `New Portfolio Message from ${name}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f8fafc; margin: 0; padding: 20px; }
            .container { max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
            .header { background: #0f172a; color: #ffffff; padding: 24px 30px; }
            .header h2 { margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -0.02em; }
            .header p { margin: 4px 0 0 0; color: #94a3b8; font-size: 13px; }
            .body { padding: 30px; }
            .detail-row { margin-bottom: 20px; }
            .label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; margin-bottom: 6px; }
            .value { font-size: 15px; color: #0f172a; font-weight: 500; }
            .value a { color: #3b82f6; text-decoration: none; }
            .message-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-top: 8px; }
            .message-text { font-size: 15px; color: #334155; white-space: pre-wrap; line-height: 1.7; margin: 0; }
            .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px 30px; font-size: 12px; color: #94a3b8; text-align: center; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2>New Portfolio Inquiry</h2>
              <p>Received on ${timestamp}</p>
            </div>
            <div class="body">
              <div class="detail-row">
                <div class="label">Sender Name</div>
                <div class="value">${name}</div>
              </div>
              <div class="detail-row">
                <div class="label">Email Address</div>
                <div class="value"><a href="mailto:${email}">${email}</a></div>
              </div>
              <div class="detail-row" style="margin-top: 24px;">
                <div class="label">Message Content</div>
                <div class="message-box">
                  <p class="message-text">${message}</p>
                </div>
              </div>
            </div>
            <div class="footer">
              This automated email was sent from your portfolio contact form.
            </div>
          </div>
        </body>
        </html>
      `,
      text: `Name: ${name}\nEmail: ${email}\nMessage: ${message}`,
    };

    await transporter.sendMail(mailOptions);
    return res.status(200).json({ success: true, message: "Email sent successfully." });

  } catch (err: any) {
    console.error("SMTP Delivery Error:", err);
    return res.status(500).json({ error: "Failed to dispatch email", details: err?.message || String(err) });
  }
}