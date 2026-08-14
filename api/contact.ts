import type { VercelRequest, VercelResponse } from '@vercel/node';
import nodemailer from 'nodemailer';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { name, email, message } = req.body;

    if (!email || !name) {
      return res.status(400).json({ error: "Name and email are required." });
    }

    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const notificationRecipient = process.env.NOTIFICATION_EMAIL || process.env.SMTP_USER;

    if (!smtpUser || !smtpPass) {
      console.error("Missing SMTP credentials");
      return res.status(500).json({ error: "Server email configuration is missing." });
    }

    // Configure SMTP transport with Gmail
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const timestamp = new Date().toUTCString();

    const mailOptions = {
      from: \`"Gowtham Portfolio" <\${smtpUser}>\`,
      to: \`\${notificationRecipient}, \${smtpUser}\`,
      replyTo: email,
      subject: \`New Portfolio Message from \${name}\`,
      html: \`
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; background-color: #f8fafc; margin: 0; padding: 20px; }
            .container { max-width: 580px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); }
            .header { background: #0f172a; color: #ffffff; padding: 24px 30px; }
            .header h2 { margin: 0; font-size: 20px; font-weight: 600; }
            .header p { margin: 4px 0 0 0; color: #94a3b8; font-size: 13px; }
            .body { padding: 30px; }
            .detail-row { margin-bottom: 16px; }
            .label { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-bottom: 4px; }
            .value { font-size: 15px; color: #0f172a; font-weight: 500; }
            .value a { color: #ea580c; text-decoration: none; font-weight: 600; }
            .message-box { background: #f1f5f9; border-left: 4px solid #ea580c; border-radius: 4px; padding: 16px 20px; margin-top: 20px; }
            .message-text { font-size: 15px; color: #334155; white-space: pre-wrap; line-height: 1.6; margin: 0; }
            .action-button { display: inline-block; margin-top: 24px; background: #ea580c; color: #ffffff !important; text-decoration: none; font-size: 14px; font-weight: 600; padding: 10px 20px; border-radius: 6px; }
            .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 16px 30px; font-size: 12px; color: #94a3b8; text-align: center; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2>New Message from Portfolio</h2>
              <p>Received on \${timestamp}</p>
            </div>
            <div class="body">
              <div class="detail-row">
                <div class="label">Sender Name</div>
                <div class="value">\${name}</div>
              </div>
              <div class="detail-row">
                <div class="label">Email Address</div>
                <div class="value"><a href="mailto:\${email}">\${email}</a></div>
              </div>
              <div class="detail-row" style="margin-top: 20px;">
                <div class="label">Message</div>
                <div class="message-box">
                  <p class="message-text">\${message}</p>
                </div>
              </div>
              <div style="text-align: center;">
                <a href="mailto:\${email}?subject=Re:%20Portfolio%20Inquiry" class="action-button">Reply to \${name}</a>
              </div>
            </div>
            <div class="footer">
              This email was sent from the contact form on your portfolio website.
            </div>
          </div>
        </body>
        </html>
      \`,
      text: \`New Portfolio Message\n\nName: \${name}\nEmail: \${email}\nDate: \${timestamp}\n\nMessage:\n\${message}\n\nReply directly to: \${email}\`,
    };

    await transporter.sendMail(mailOptions);
    return res.status(200).json({ success: true, message: "Email sent successfully." });

  } catch (err: any) {
    console.error("SMTP Delivery Error:", err);
    return res.status(500).json({ error: "Failed to dispatch email", details: err?.message || String(err) });
  }
}
