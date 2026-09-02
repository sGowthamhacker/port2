import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import nodemailer from "nodemailer";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON Body Parser
  app.use(express.json());

  // Health route
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Supabase Keep-Alive Route (to prevent free tier pausing)
  app.get("/api/ping-db", async (req, res) => {
    try {
      const supabaseUrl = process.env.VITE_SUPABASE_URL;
      const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

      if (!supabaseUrl || !supabaseKey) {
        return res.status(500).json({ status: "skipped", message: "Supabase credentials not found." });
      }

      // Make a lightweight REST request to Supabase to keep it active
      const response = await fetch(`${supabaseUrl}/rest/v1/portfolio?select=id&limit=1`, {
        headers: {
          "apikey": supabaseKey,
          "Authorization": `Bearer ${supabaseKey}`
        }
      });

      if (!response.ok) {
        throw new Error(`Supabase responded with status ${response.status}`);
      }

      res.json({ status: "success", message: "Supabase database pinged successfully." });
    } catch (error: any) {
      console.error("Database Ping Error:", error);
      res.status(500).json({ status: "error", message: error?.message || String(error) });
    }
  });

  // Internal Cron: Also ping it every 12 hours automatically (if the server stays awake)
  setInterval(async () => {
    try {
      const supabaseUrl = process.env.VITE_SUPABASE_URL;
      const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
      if (supabaseUrl && supabaseKey) {
        await fetch(`${supabaseUrl}/rest/v1/portfolio?select=id&limit=1`, {
          headers: { "apikey": supabaseKey, "Authorization": `Bearer ${supabaseKey}` }
        });
        console.log(`[Auto-Ping] Supabase kept alive at ${new Date().toISOString()}`);
      }
    } catch (e) {
      console.error("[Auto-Ping] Failed to ping Supabase", e);
    }
  }, 48 * 60 * 60 * 1000);

  // Web Visit Counter
  app.post("/api/visit", async (req, res) => {
    try {
      const supabaseUrl = process.env.VITE_SUPABASE_URL;
      const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
      if (!supabaseUrl || !supabaseKey) {
        return res.status(500).json({ visits: 1000 });
      }

      // Fetch current visits
      const response = await fetch(`${supabaseUrl}/rest/v1/portfolio?id=eq.999&select=content`, {
        headers: { "apikey": supabaseKey, "Authorization": `Bearer ${supabaseKey}` }
      });
      
      let visits = 1000;
      if (response.ok) {
        const data = await response.json();
        if (data && data.length > 0 && data[0].content && typeof data[0].content.visits === 'number') {
          visits = data[0].content.visits + 1;
        } else {
          visits = 1001; // First visit since it was 1000
        }

        // Update the count in the database
        await fetch(`${supabaseUrl}/rest/v1/portfolio?id=eq.999`, {
          method: 'PATCH',
          headers: { 
            "apikey": supabaseKey, 
            "Authorization": `Bearer ${supabaseKey}`,
            "Content-Type": "application/json",
            "Prefer": "return=minimal"
          },
          body: JSON.stringify({ content: { visits } })
        });
      }

      res.json({ visits });
    } catch (error) {
      console.error("Visit Counter Error:", error);
      res.status(500).json({ visits: 1000 });
    }
  });

  app.get("/api/visit", async (req, res) => {
    try {
      const supabaseUrl = process.env.VITE_SUPABASE_URL;
      const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
      if (!supabaseUrl || !supabaseKey) {
        return res.json({ visits: 1000 });
      }
      const response = await fetch(`${supabaseUrl}/rest/v1/portfolio?id=eq.999&select=content`, {
        headers: { "apikey": supabaseKey, "Authorization": `Bearer ${supabaseKey}` }
      });
      if (response.ok) {
        const data = await response.json();
        if (data && data.length > 0 && data[0].content && typeof data[0].content.visits === 'number') {
          return res.json({ visits: data[0].content.visits });
        }
      }
      res.json({ visits: 1000 });
    } catch (error) {
      res.json({ visits: 1000 });
    }
  });

  // Contact form submission and direct SMTP email delivery
  app.post("/api/contact", async (req, res) => {
    try {
      const { name, email, message } = req.body;

      if (!email || !name) {
        return res.status(400).json({ error: "Name and email are required." });
      }

      const smtpUser = process.env.SMTP_USER;
      const smtpPass = process.env.SMTP_PASS;
      const notificationRecipient = process.env.NOTIFICATION_EMAIL;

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
                <div class="detail-row" style="margin-top: 20px;">
                  <div class="label">Message</div>
                  <div class="message-box">
                    <p class="message-text">${message}</p>
                  </div>
                </div>
                <div style="text-align: center;">
                  <a href="mailto:${email}?subject=Re:%20Portfolio%20Inquiry" class="action-button">Reply to ${name}</a>
                </div>
              </div>
              <div class="footer">
                This email was sent from the contact form on your portfolio website.
              </div>
            </div>
          </body>
          </html>
        `,
        text: `New Portfolio Message\n\nName: ${name}\nEmail: ${email}\nDate: ${timestamp}\n\nMessage:\n${message}\n\nReply directly to: ${email}`,
      };

      await transporter.sendMail(mailOptions);
      return res.json({ success: true, message: "Email sent successfully." });
    } catch (err: any) {
      console.error("SMTP Delivery Error:", err);
      return res.status(500).json({ error: "Failed to dispatch email", details: err?.message || String(err) });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
