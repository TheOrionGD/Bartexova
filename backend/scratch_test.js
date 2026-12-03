import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config({ path: './backend/.env' });

const recipientName = 'Godfrey';
const otp = '9201847';
const toEmail = 'godfrey.cs23@krct.ac.in';

const serverJsContent = fs.readFileSync('./backend/server.js', 'utf8');
const templateRaw = serverJsContent.split('function generateOtpHtmlTemplate(recipientName, otp) {\n  return `')[1].split('`;\n}')[0];

const generateOtpHtmlTemplate = new Function('recipientName', 'otp', `return \`${templateRaw}\`;`);

async function sendSample() {
  const mailSubject = 'Your Bartexova Verification OTP Code';
  const mailText = `Hi ${recipientName},\n\nYour One-Time Password (OTP) for verification is: ${otp}\n\nThanks,\nBartexova Team`;
  const mailHtml = generateOtpHtmlTemplate(recipientName, otp);
  const fromEmail = process.env.SMTP_USER || 'no-reply@bartexova.org';
  const fromName = 'Bartexova Team';

  if (process.env.BREVO_API_KEY) {
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': process.env.BREVO_API_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sender: { name: fromName, email: fromEmail },
          to: [{ email: toEmail, name: recipientName }],
          subject: mailSubject,
          textContent: mailText,
          htmlContent: mailHtml
        })
      });
      if (res.ok) {
        console.log(`✅ Sample email with new community banner sent to ${toEmail}`);
        return;
      }
    } catch (err) {
      console.warn(`Brevo API failed: ${err.message}`);
    }
  }
}

sendSample();
