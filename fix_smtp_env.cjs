const fs = require('fs');
const path = 'server.ts';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(
  'const smtpUser = process.env.SMTP_USER || "securityresearchers.in@gmail.com";',
  'const smtpUser = process.env.SMTP_USER;'
);
content = content.replace(
  'const smtpPass = process.env.SMTP_PASS || "ziwd phla yjwl qmij";',
  'const smtpPass = process.env.SMTP_PASS;'
);
content = content.replace(
  'const notificationRecipient = process.env.NOTIFICATION_EMAIL || "gowthamgowtham7672@gmail.com";',
  'const notificationRecipient = process.env.NOTIFICATION_EMAIL;'
);

fs.writeFileSync(path, content, 'utf8');
console.log("SMTP hardcoded secrets removed");
