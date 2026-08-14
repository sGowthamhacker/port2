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
      from: \`"Gowtham Portfolio" <\${smtpUser}>\`,
      to: \`\${notificationRecipient}, \${smtpUser}\`,
      replyTo: email,
      subject: \`New Portfolio Message from \${name}\`,
      html: \`
        <!DOCTYPE html>
        <html>
        <body>
          <h2>New Message from Portfolio</h2>
          <p><strong>Name:</strong> \${name}</p>
          <p><strong>Email:</strong> \${email}</p>
          <p><strong>Time:</strong> \${timestamp}</p>
          <p><strong>Message:</strong><br/>\${message}</p>
        </body>
        </html>
      \`,
      text: \`Name: \${name}\nEmail: \${email}\nMessage: \${message}\`,
    };

    await transporter.sendMail(mailOptions);
    return res.status(200).json({ success: true, message: "Email sent successfully." });

  } catch (err: any) {
    console.error("SMTP Delivery Error:", err);
    return res.status(500).json({ error: "Failed to dispatch email", details: err?.message || String(err) });
  }
}
