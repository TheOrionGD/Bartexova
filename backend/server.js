import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import admin from 'firebase-admin';
import crypto from 'crypto';
import dns from 'dns';
import nodemailer from 'nodemailer';

if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}
import { connectDb, getDb, ObjectId, recalculateUserReputation } from './db.js';
import { verifyAuthToken } from './authMiddleware.js';
import { findTwoSidedMatches, findMultiPartyCycles } from './matchingEngine.js';
import { setupSocketIO } from './socketHandler.js';
import { resetDatabaseAndSeedMocks, MOCK_PROFILES } from './resetDataAndSeedMocks.js';
import { getSafeZonesForNeighborhood } from './safeZones.js';
import {
  userProfileSchema,
  userUpdateSchema,
  fcmTokenSchema,
  tradeProposalSchema,
  tradeStatusSchema,
  sessionStatusSchema,
  reviewSchema,
  resolveDisputeSchema,
  authSchema,
  reportSchema
} from './schemas.js';

const envPath = fs.existsSync('backend/.env') ? 'backend/.env' : '.env';
dotenv.config({ path: envPath });

const PORT = process.env.PORT || 4000;
const fastify = Fastify({ logger: true });

// Register CORS
await fastify.register(fastifyCors, {
  origin: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-email', 'Accept', 'Origin', 'X-Requested-With'],
  credentials: true
});

// Setup Socket.IO on Fastify HTTP Server
const io = new Server(fastify.server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});
setupSocketIO(io);

// Health-check — Render and uptime monitors hit GET / to verify the service is alive
fastify.get('/', async (_req, reply) => {
  reply.send({ status: 'ok', service: 'Barterly API' });
});

// Helper for MongoDB ObjectId or String query
function idQuery(id) {
  if (!id) return null;
  const queries = [{ _id: id.toString() }];
  if (ObjectId.isValid(id)) {
    try {
      queries.push({ _id: new ObjectId(id) });
    } catch (e) {}
  }
  return { $or: queries };
}

// Push notification sender helper with FCM token lookup & real admin.messaging().send dispatch
async function sendPushNotification(userId, title, body, customData = {}) {
  if (!userId) return null;
  const db = getDb();
  const targetUser = await db.collection('users').findOne(idQuery(userId));
  if (!targetUser || !targetUser.fcmToken) {
    console.log(`[Barterly FCM Push] Skipped send to User ${userId} (No FCM token registered)`);
    return null;
  }
  console.log(`[Barterly FCM Push] Dispatching Notification to User ${targetUser.name || userId} [Token: ${targetUser.fcmToken}]: "${title}" - ${body}`);

  try {
    if (admin.apps && admin.apps.length > 0) {
      const message = {
        token: targetUser.fcmToken,
        notification: { title, body },
        data: {
          title,
          body,
          click_action: 'FLUTTER_NOTIFICATION_CLICK',
          ...customData
        }
      };
      const response = await admin.messaging().send(message);
      console.log(`[Barterly FCM Push] SUCCESS: Real FCM Push message sent! Message ID: ${response}`);
      return { success: true, messageId: response, fcmToken: targetUser.fcmToken };
    } else {
      console.log(`[Barterly FCM Push] Firebase Admin app not initialized. Logged payload for mock mode.`);
      return { success: true, mock: true, fcmToken: targetUser.fcmToken };
    }
  } catch (err) {
    console.warn(`[Barterly FCM Push] Error delivering FCM push via Firebase Admin: ${err.message}`);
    return { success: false, error: err.message, fcmToken: targetUser.fcmToken };
  }
}

// Test Push Endpoint for manual FCM delivery testing on Google Play services devices
fastify.post('/api/notifications/test-push', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) return reply.status(404).send({ error: 'User profile not found' });

  const targetFcmToken = req.body?.fcmToken || currentUser.fcmToken;
  const title = req.body?.title || '🔔 Barterly Test Push Notification';
  const body = req.body?.body || 'Tap to wake Barterly from background and trigger socket reconnection!';

  if (!targetFcmToken) {
    return reply.status(400).send({
      error: 'No FCM token provided or registered for current user. Pass fcmToken in body or call POST /api/users/fcm-token first.'
    });
  }

  try {
    if (admin.apps && admin.apps.length > 0) {
      const message = {
        token: targetFcmToken,
        notification: { title, body },
        data: { title, body, type: 'test_push', timestamp: new Date().toISOString() }
      };
      const messageId = await admin.messaging().send(message);
      console.log(`[Barterly FCM Push] Test push sent successfully to token ${targetFcmToken}, Message ID: ${messageId}`);
      return { success: true, messageId, fcmToken: targetFcmToken, title, body };
    } else {
      return reply.status(400).send({ error: 'Firebase Admin SDK is not initialized. Ensure service account JSON exists.' });
    }
  } catch (err) {
    return reply.status(500).send({ error: 'FCM push dispatch failed', details: err.message });
  }
});

// Health check endpoint
fastify.get('/api/health', async () => {
  return { status: 'ok', service: 'Barterly Standalone Backend', phase: 'Phase 2 - Scheduling & Reputation', timestamp: new Date() };
});

// Config endpoint for Firebase client initialization
fastify.get('/api/config/firebase', async () => {
  return {
    apiKey: process.env.FIREBASE_API_KEY || "AIzaSyBarterlyStandaloneMockKey",
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || "barterly-2026.firebaseapp.com",
    projectId: process.env.FIREBASE_PROJECT_ID || "barterly-2026",
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "barterly-2026.firebasestorage.app",
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || "58112540224",
    appId: process.env.FIREBASE_APP_ID || "1:58112540224:web:983e53ecaa567487fbe9a5"
  };
});

// --- EMAIL TRANSPORTER & DISPATCH HELPERS ---
const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
const smtpPort = parseInt(process.env.SMTP_PORT || '465', 10);
const smtpSecure = process.env.SMTP_SECURE !== undefined
  ? process.env.SMTP_SECURE === 'true'
  : smtpPort === 465;

const transportConfig = {
  host: smtpHost,
  port: smtpPort,
  secure: smtpSecure,
  family: 4, // Force IPv4 to prevent ENETUNREACH on platforms without IPv6 support (e.g. Render)
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  },
  tls: {
    rejectUnauthorized: false
  },
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000
};

// Only force service if explicitly specified (e.g. SMTP_SERVICE=gmail), otherwise use host & port
if (process.env.SMTP_SERVICE) {
  transportConfig.service = process.env.SMTP_SERVICE;
}

const transporter = nodemailer.createTransport(transportConfig);

function generateOtpHtmlTemplate(recipientName, otp) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Barterly Verification Code</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f6f8; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f4f6f8; padding: 40px 10px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 580px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
          
          <!-- Header Banner -->
          <tr>
            <td style="background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); padding: 32px 40px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 26px; font-weight: 700; letter-spacing: 0.5px;">
                🔄 Barterly
              </h1>
              <p style="margin: 6px 0 0 0; color: #e0e7ff; font-size: 14px; font-weight: 400;">
                The Smart Peer-to-Peer Barter & Exchange Platform
              </p>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 40px 40px 30px 40px;">
              <h2 style="margin: 0 0 16px 0; color: #0f172a; font-size: 20px; font-weight: 600;">
                Verify Your Email Address
              </h2>
              <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #475569;">
                Hi <strong>${recipientName}</strong>,
              </p>
              <p style="margin: 0 0 24px 0; font-size: 15px; line-height: 1.6; color: #475569;">
                Use the One-Time Password (OTP) below to complete your email verification on Barterly. This code guarantees secure access to your account and local trades.
              </p>

              <!-- OTP Box -->
              <div style="background-color: #f8fafc; border: 2px dashed #6366f1; border-radius: 12px; padding: 24px; text-align: center; margin: 24px 0;">
                <span style="font-family: 'Courier New', Courier, monospace; font-size: 38px; font-weight: 800; letter-spacing: 8px; color: #4f46e5; display: inline-block;">
                  ${otp}
                </span>
                <p style="margin: 10px 0 0 0; font-size: 13px; color: #64748b;">
                  ⏱️ Valid for <strong>10 minutes</strong>
                </p>
              </div>

              <!-- Security Callout -->
              <div style="background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 14px 16px; border-radius: 8px; margin-bottom: 28px;">
                <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #92400e;">
                  <strong>🔒 Security Warning:</strong> Never share this OTP with anyone. Barterly support will never ask for your verification code or password over email, phone, or chat.
                </p>
              </div>

              <p style="margin: 0 0 8px 0; font-size: 14px; color: #64748b;">
                If you didn't request this code, you can safely ignore this message or contact support if you suspect unauthorized activity.
              </p>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding: 0 40px;">
              <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 0;">
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 24px 40px; background-color: #fafafa; text-align: center; font-size: 12px; color: #94a3b8; line-height: 1.5;">
              <p style="margin: 0 0 6px 0;">
                Sent with ❤️ by <strong>Barterly Inc.</strong> • Peer-to-Peer Barter Community
              </p>
              <p style="margin: 0;">
                Need help? <a href="https://barterly.org/support" style="color: #6366f1; text-decoration: none;">Contact Barterly Support</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}

/**
 * Dispatch email via HTTP API (Resend or Brevo) or Nodemailer SMTP with diagnostic handling for cloud host port blocking (Render/AWS/etc.)
 */
async function sendOtpEmailHelper(toEmail, recipientName, otp) {
  const mailSubject = 'Your Barterly Verification OTP Code';
  const mailText = `Hi ${recipientName},\n\nYour One-Time Password (OTP) for verification is:\n\n    ${otp}\n\nThis code is valid for 10 minutes. Please do not share this code with anyone.\n\nIf you didn't request this code, please ignore this email or contact our support team.\n\nThanks,\nBarterly Team`;
  const mailHtml = generateOtpHtmlTemplate(recipientName, otp);
  const fromEmail = process.env.SMTP_USER || 'no-reply@barterly.org';
  const fromName = 'Barterly Team';

  // 1. Try Resend HTTP API (Port 443 - Immune to cloud SMTP firewall blocks)
  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: `${fromName} <onboarding@resend.dev>`,
          to: [toEmail],
          subject: mailSubject,
          text: mailText,
          html: mailHtml
        })
      });
      if (res.ok) {
        console.log(`[Barterly OTP] Rich HTML email delivered via Resend HTTP API to ${toEmail}`);
        return;
      }
      const errData = await res.json().catch(() => ({}));
      console.warn(`[Barterly OTP Warning] Resend API returned ${res.status}:`, errData);
    } catch (err) {
      console.warn(`[Barterly OTP Warning] Resend API failed: ${err.message}`);
    }
  }

  // 2. Try Brevo HTTP API (Port 443 - Immune to cloud SMTP firewall blocks)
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
        console.log(`[Barterly OTP] Rich HTML email delivered via Brevo HTTP API to ${toEmail}`);
        return;
      }
      const errData = await res.json().catch(() => ({}));
      console.warn(`[Barterly OTP Warning] Brevo API returned ${res.status}:`, errData);
    } catch (err) {
      console.warn(`[Barterly OTP Warning] Brevo API failed: ${err.message}`);
    }
  }

  // 3. Try SendGrid HTTP API (Port 443 - Immune to cloud SMTP firewall blocks)
  if (process.env.SENDGRID_API_KEY) {
    try {
      const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.SENDGRID_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: toEmail, name: recipientName }] }],
          from: { email: fromEmail, name: fromName },
          subject: mailSubject,
          content: [
            { type: 'text/plain', value: mailText },
            { type: 'text/html', value: mailHtml }
          ]
        })
      });
      if (res.ok || res.status === 202) {
        console.log(`[Barterly OTP] Rich HTML email delivered via SendGrid HTTP API to ${toEmail}`);
        return;
      }
      const errData = await res.json().catch(() => ({}));
      console.warn(`[Barterly OTP Warning] SendGrid API returned ${res.status}:`, errData);
    } catch (err) {
      console.warn(`[Barterly OTP Warning] SendGrid API failed: ${err.message}`);
    }
  }

  // 4. Fallback to Nodemailer SMTP Transporter
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      await transporter.sendMail({
        from: `"${fromName}" <${fromEmail}>`,
        to: toEmail,
        subject: mailSubject,
        text: mailText,
        html: mailHtml
      });
      console.log(`[Barterly OTP] Rich HTML email delivered via SMTP (${smtpHost}:${smtpPort}) to ${toEmail}`);
    } catch (error) {
      console.error('[Barterly OTP Error] Error sending email via SMTP:', error.message);
      if (error.code === 'ETIMEDOUT' || error.message.includes('timeout') || error.code === 'ESOCKET') {
        console.error(
          `[Barterly OTP Diagnostic] Connection timeout on ${smtpHost}:${smtpPort}.\n` +
          `Notice: Cloud hosting platforms (like Render) block outbound SMTP ports 25, 465, and 587 to prevent spam.\n` +
          `Workaround: Set RESEND_API_KEY or BREVO_API_KEY in environment variables to send emails over HTTPS (Port 443), or use an unblocked HTTP email relay service.`
        );
      }
    }
  } else {
    console.log(`[Barterly OTP] SMTP credentials not set. Dev console log active.`);
  }
}

// --- AUTH & USER PROFILE ROUTES ---

fastify.get('/api/auth/send-email-otp', async (_req, reply) => {
  return reply.status(405).send({ error: 'Method Not Allowed. Please send a POST request with { "email": "user@example.com" }.' });
});

fastify.post('/api/auth/send-email-otp', async (req, reply) => {
  const { email } = req.body;
  if (!email || !email.includes('@')) {
    return reply.status(400).send({ error: 'Valid email is required' });
  }

  const otp = Math.floor(1000000 + Math.random() * 9000000).toString(); // 7 digit
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  const db = getDb();

  // Fetch user name if available for personalized greeting
  const existingUser = await db.collection('users').findOne({ email });
  const recipientName = existingUser?.name || email.split('@')[0] || 'User';

  await db.collection('otps').updateOne(
    { email },
    { $set: { otp, expiresAt, email } },
    { upsert: true }
  );

  console.log(`\n========================================`);
  console.log(`[Barterly OTP Dispatch] Target: ${email} | Code: ${otp}`);
  console.log(`========================================\n`);

  // Send email asynchronously in background so HTTP response is instant & non-blocking
  sendOtpEmailHelper(email, recipientName, otp).catch((err) => {
    console.error('[Barterly OTP Error] Unexpected error in sendOtpEmailHelper:', err.message);
  });

  return { success: true, message: 'OTP sent successfully', devOtp: otp };
});

fastify.post('/api/auth/verify-email-otp', async (req, reply) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return reply.status(400).send({ error: 'Email and OTP are required' });
  }

  const db = getDb();
  const otpRecord = await db.collection('otps').findOne({ email, otp });

  if (!otpRecord) {
    return reply.status(401).send({ error: 'Invalid OTP' });
  }

  if (new Date() > otpRecord.expiresAt) {
    return reply.status(401).send({ error: 'OTP has expired' });
  }

  // Delete the used OTP
  await db.collection('otps').deleteOne({ _id: otpRecord._id });

  // Login or Register user
  let user = await db.collection('users').findOne({ email });

  if (!user) {
    const firebaseUid = 'local_usr_otp_' + crypto.randomBytes(8).toString('hex');
    const newDoc = {
      firebaseUid,
      name: email.split('@')[0],
      email,
      neighborhood: 'Pending Onboarding',
      bio: '',
      skillsOffered: [],
      skillsWanted: [],
      averageRating: 0.0,
      completedTradeCount: 0,
      noShowRate: 0.0,
      createdAt: new Date()
    };
    const res = await db.collection('users').insertOne(newDoc);
    user = { _id: res.insertedId, ...newDoc };
  }

  return { success: true, token: user.firebaseUid, user };
});


// Local Register (Data-driven MongoDB Auth Fallback)
fastify.post('/api/auth/register', async (req, reply) => {
  const result = authSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const { email, password } = result.data;
  const db = getDb();

  const existingUser = await db.collection('users').findOne({ email });
  if (existingUser) {
    return reply.status(400).send({ error: 'Email already registered. Please login.' });
  }

  const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
  const firebaseUid = 'local_usr_' + crypto.randomBytes(8).toString('hex');

  const newDoc = {
    firebaseUid,
    name: email.split('@')[0],
    email,
    passwordHash,
    neighborhood: 'Pending Onboarding',
    bio: '',
    skillsOffered: [],
    skillsWanted: [],
    averageRating: 0.0,
    completedTradeCount: 0,
    noShowRate: 0.0,
    createdAt: new Date()
  };

  const res = await db.collection('users').insertOne(newDoc);
  const user = { _id: res.insertedId, ...newDoc };
  delete user.passwordHash;

  return { success: true, token: firebaseUid, user };
});

// Local Login (Data-driven MongoDB Auth Fallback)
fastify.post('/api/auth/login', async (req, reply) => {
  const result = authSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const { email, password } = result.data;
  const db = getDb();

  const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
  const user = await db.collection('users').findOne({ email, passwordHash });

  if (!user) {
    return reply.status(401).send({ error: 'Invalid email or password' });
  }

  delete user.passwordHash;
  return { success: true, token: user.firebaseUid, user };
});

// Local Google Fallback Linkage / Onboarding bypass
fastify.post('/api/auth/google-fallback', async (req, reply) => {
  const email = req.body?.email;
  if (!email || !email.includes('@')) {
    return reply.status(400).send({ error: 'Valid Google email is required' });
  }

  const db = getDb();
  let user = await db.collection('users').findOne({ email });

  if (!user) {
    const firebaseUid = 'local_usr_google_' + crypto.randomBytes(8).toString('hex');
    const newDoc = {
      firebaseUid,
      name: email.split('@')[0],
      email,
      neighborhood: 'Pending Onboarding',
      bio: '',
      skillsOffered: [],
      skillsWanted: [],
      emailVerified: true,
      googleLinked: true,
      googleEmail: email.trim().toLowerCase(),
      averageRating: 0.0,
      completedTradeCount: 0,
      noShowRate: 0.0,
      createdAt: new Date()
    };
    const res = await db.collection('users').insertOne(newDoc);
    user = { _id: res.insertedId, ...newDoc };
  } else {
    await db.collection('users').updateOne(
      { _id: user._id },
      { $set: { emailVerified: true, googleLinked: true, googleEmail: email.trim().toLowerCase() } }
    );
    user.emailVerified = true;
    user.googleLinked = true;
    user.googleEmail = email.trim().toLowerCase();
  }

  delete user.passwordHash;
  return { success: true, token: user.firebaseUid, user };
});

fastify.post('/api/auth/sync', async (req, reply) => {
  const result = userProfileSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const {
    firebaseUid, name, email, neighborhood, bio, skillsOffered, skillsWanted,
    latitude, longitude, isAndroidDevice,
    trustAgreement, addressMatchAgreement, skillAuthenticityAgreement,
    barterPreference, neighborhoodStatus, verificationType, badge,
    phoneNumber, phoneVerified, emailVerified, profilePhotoUrl, blockedUsers, idVerified, idVerifiedAt
  } = result.data;
  const db = getDb();

  let user = await db.collection('users').findOne({
    $or: [
      { firebaseUid },
      { email }
    ]
  });

  const profileData = {
    firebaseUid,
    name,
    email,
    neighborhood,
    bio: bio || '',
    skillsOffered,
    skillsWanted,
    latitude: latitude ?? null,
    longitude: longitude ?? null,
    isAndroidDevice: !!isAndroidDevice,
    trustAgreement: !!trustAgreement,
    addressMatchAgreement: !!addressMatchAgreement,
    skillAuthenticityAgreement: !!skillAuthenticityAgreement,
    barterPreference: barterPreference ?? null,
    neighborhoodStatus: neighborhoodStatus ?? null,
    verificationType: verificationType ?? null,
    badge: badge ?? null,
    phoneNumber: phoneNumber ?? null,
    phoneVerified: req.body.phoneVerified !== undefined ? !!req.body.phoneVerified : (user?.phoneVerified ?? false),
    emailVerified: req.body.emailVerified !== undefined ? !!req.body.emailVerified : (user?.emailVerified ?? false),
    googleLinked: req.body.googleLinked !== undefined ? !!req.body.googleLinked : (user?.googleLinked ?? false),
    googleEmail: req.body.googleEmail !== undefined ? req.body.googleEmail : (user?.googleEmail ?? null),
    profilePhotoUrl: profilePhotoUrl ?? null,
    blockedUsers: blockedUsers || [],
    idVerified: !!idVerified,
    idVerifiedAt: idVerifiedAt ?? null
  };

  if (!user) {
    const newDoc = {
      ...profileData,
      averageRating: 0.0,
      completedTradeCount: 0,
      noShowRate: 0.0,
      createdAt: new Date()
    };
    const res = await db.collection('users').insertOne(newDoc);
    user = { _id: res.insertedId, ...newDoc };
  } else {
    await db.collection('users').updateOne(
      { _id: user._id },
      { $set: profileData }
    );
    user = await db.collection('users').findOne({ _id: user._id });
  }

  delete user.passwordHash;
  return { success: true, user };
});

fastify.post('/api/users/verify-email', { preHandler: verifyAuthToken }, async (req, reply) => {
  const { otp } = req.body;
  const email = req.user.email;

  if (!email || !otp) {
    return reply.status(400).send({ error: 'OTP is required' });
  }

  const db = getDb();
  const otpRecord = await db.collection('otps').findOne({ email, otp });

  if (!otpRecord) {
    return reply.status(401).send({ error: 'Invalid OTP' });
  }

  if (new Date() > otpRecord.expiresAt) {
    return reply.status(401).send({ error: 'OTP has expired' });
  }

  // Delete the used OTP
  await db.collection('otps').deleteOne({ _id: otpRecord._id });

  // Update user profile
  await db.collection('users').updateOne(
    { email },
    { $set: { emailVerified: true } }
  );

  return { success: true };
});

fastify.post('/api/users/link-google', { preHandler: verifyAuthToken }, async (req, reply) => {
  const { googleEmail } = req.body;
  const userEmail = req.user.email;

  if (!googleEmail || !googleEmail.includes('@')) {
    return reply.status(400).send({ error: 'Valid Google email is required to link account.' });
  }

  if (googleEmail.trim().toLowerCase() !== userEmail.trim().toLowerCase()) {
    return reply.status(400).send({
      error: `Google account email (${googleEmail}) does not match your Barterly account email (${userEmail}). Account emails must match so you can log in with Google in the future.`
    });
  }

  const db = getDb();
  const currentUser = await db.collection('users').findOne({
    $or: [
      { firebaseUid: req.user.firebaseUid },
      { email: userEmail }
    ]
  });

  if (!currentUser) {
    return reply.status(404).send({ error: 'User profile not found' });
  }

  await db.collection('users').updateOne(
    { _id: currentUser._id },
    {
      $set: {
        googleLinked: true,
        emailVerified: true,
        googleEmail: googleEmail.trim().toLowerCase()
      }
    }
  );

  const updatedUser = await db.collection('users').findOne({ _id: currentUser._id });
  delete updatedUser.passwordHash;

  return { success: true, message: 'Google account linked successfully!', user: updatedUser };
});

fastify.get('/api/users/me', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  let user = await db.collection('users').findOne({
    $or: [
      { firebaseUid: req.user.firebaseUid },
      { email: req.user.email }
    ]
  });

  if (!user) {
    return reply.status(404).send({ error: 'User profile not found' });
  }

  // Link/sync firebaseUid if it changed (e.g. logging in via Google instead of Email/Password)
  if (user.firebaseUid !== req.user.firebaseUid) {
    await db.collection('users').updateOne(
      { _id: user._id },
      { $set: { firebaseUid: req.user.firebaseUid } }
    );
    user.firebaseUid = req.user.firebaseUid;
  }

  // Recalculate and update denormalized stats
  const updatedStats = await recalculateUserReputation(db, user._id.toString());
  const freshUser = await db.collection('users').findOne({ _id: user._id });

  delete freshUser.passwordHash;
  return {
    ...freshUser,
    ...updatedStats
  };
});

fastify.put('/api/users/profile', { preHandler: verifyAuthToken }, async (req, reply) => {
  const result = userUpdateSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const db = getDb();
  const {
    name, neighborhood, bio, skillsOffered, skillsWanted,
    latitude, longitude, isAndroidDevice,
    trustAgreement, addressMatchAgreement, skillAuthenticityAgreement,
    barterPreference, neighborhoodStatus, verificationType, badge,
    phoneNumber, phoneVerified, emailVerified, profilePhotoUrl, blockedUsers, idVerified, idVerifiedAt
  } = result.data;

  const existingUser = await db.collection('users').findOne({
    $or: [
      { firebaseUid: req.user.firebaseUid },
      { email: req.user.email }
    ]
  });

  const updateData = {
    name,
    neighborhood,
    bio: bio || '',
    skillsOffered,
    skillsWanted,
    latitude: latitude ?? null,
    longitude: longitude ?? null,
    isAndroidDevice: !!isAndroidDevice,
    trustAgreement: !!trustAgreement,
    addressMatchAgreement: !!addressMatchAgreement,
    skillAuthenticityAgreement: !!skillAuthenticityAgreement,
    barterPreference: barterPreference ?? null,
    neighborhoodStatus: neighborhoodStatus ?? null,
    verificationType: verificationType ?? null,
    badge: badge ?? null,
    phoneNumber: phoneNumber ?? null,
    phoneVerified: req.body.phoneVerified !== undefined ? !!req.body.phoneVerified : (existingUser?.phoneVerified ?? false),
    emailVerified: req.body.emailVerified !== undefined ? !!req.body.emailVerified : (existingUser?.emailVerified ?? false),
    googleLinked: req.body.googleLinked !== undefined ? !!req.body.googleLinked : (existingUser?.googleLinked ?? false),
    googleEmail: req.body.googleEmail !== undefined ? req.body.googleEmail : (existingUser?.googleEmail ?? null),
    profilePhotoUrl: profilePhotoUrl ?? null,
    blockedUsers: blockedUsers || [],
    idVerified: req.body.idVerified !== undefined ? !!req.body.idVerified : (existingUser?.idVerified ?? false),
    idVerifiedAt: idVerifiedAt ?? null
  };

  await db.collection('users').updateOne(
    {
      $or: [
        { firebaseUid: req.user.firebaseUid },
        { email: req.user.email }
      ]
    },
    { $set: updateData }
  );

  const updatedUser = await db.collection('users').findOne({
    $or: [
      { firebaseUid: req.user.firebaseUid },
      { email: req.user.email }
    ]
  });

  delete updatedUser.passwordHash;
  return { success: true, user: updatedUser };
});

fastify.post('/api/users/fcm-token', { preHandler: verifyAuthToken }, async (req, reply) => {
  const result = fcmTokenSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const { fcmToken } = result.data;
  const db = getDb();

  const res = await db.collection('users').findOneAndUpdate(
    { firebaseUid: req.user.firebaseUid },
    { $set: { fcmToken } },
    { returnDocument: 'after' }
  );

  const updatedUser = res?.value || res;
  if (!updatedUser) {
    return reply.status(404).send({ error: 'User profile not found' });
  }

  return { success: true, fcmToken };
});

// --- TRUST GATING HELPERS & COMPLIANCE ENDPOINTS ---

async function verifyTrustGating(db, userUidOrId) {
  const user = await db.collection('users').findOne({
    $or: [
      { firebaseUid: userUidOrId },
      { _id: userUidOrId.toString() },
      ...(ObjectId.isValid(userUidOrId) ? [{ _id: new ObjectId(userUidOrId) }] : [])
    ]
  });

  if (!user) {
    return { verified: false, reason: 'Profile not found.' };
  }

  if (!user.emailVerified) {
    return { verified: false, reason: 'Email OTP Verification is required before committing to trades.' };
  }

  if (!user.profilePhotoUrl || user.profilePhotoUrl.trim() === '') {
    return { verified: false, reason: 'A profile photo is required before committing to trades.' };
  }

  if (!user.bio || user.bio.trim() === '') {
    return { verified: false, reason: 'A non-empty profile bio is required before committing to trades.' };
  }

  if (!user.skillsOffered || user.skillsOffered.length === 0) {
    return { verified: false, reason: 'You must offer at least one skill listing before committing to trades.' };
  }

  return { verified: true };
}

// Block a User
fastify.post('/api/users/:id/block', { preHandler: verifyAuthToken }, async (req, reply) => {
  const targetId = req.params.id;
  const db = getDb();

  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) return reply.status(404).send({ error: 'User profile not found' });

  // Update blockedUsers array atomically
  await db.collection('users').updateOne(
    { _id: currentUser._id },
    { $addToSet: { blockedUsers: targetId.toString() } }
  );

  return { success: true, blockedUserId: targetId };
});

// Report a User
fastify.post('/api/users/:id/report', { preHandler: verifyAuthToken }, async (req, reply) => {
  const targetId = req.params.id;
  const result = reportSchema.safeParse({ ...req.body, reportedUserId: targetId });
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const { reason, description } = result.data;
  const db = getDb();

  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) return reply.status(404).send({ error: 'User profile not found' });

  const reportDoc = {
    _id: new ObjectId().toString(),
    reporterId: currentUser._id.toString(),
    reportedUserId: targetId.toString(),
    reason,
    description,
    createdAt: new Date()
  };

  await db.collection('reports').insertOne(reportDoc);

  return { success: true, report: reportDoc };
});

// Administrative Endpoint to Purge Data & Re-seed Mock Profiles
fastify.post('/api/admin/reset-data', async (_req, reply) => {
  try {
    await resetDatabaseAndSeedMocks();
    return { success: true, message: 'All user data purged from MongoDB & Firebase Auth. Mock profiles re-seeded successfully.' };
  } catch (err) {
    return reply.status(500).send({ error: 'Reset failed', details: err.message });
  }
});

// Verified Safe Public Meetup Zones Endpoint
fastify.get('/api/safe-zones/:neighborhood', async (req, reply) => {
  const { neighborhood } = req.params;
  const zones = getSafeZonesForNeighborhood(neighborhood);
  return { neighborhood, zones };
});

// AI Skill Trade Agenda Assistant Endpoint
fastify.post('/api/ai/suggest-agenda', async (req, reply) => {
  const { skillOffered, skillRequested } = req.body || {};
  const topicA = skillOffered || 'Skill Trade';
  const topicB = skillRequested || 'Skill Exchange';

  const agenda = {
    suggestedDuration: '60 minutes (30 mins per skill)',
    part1: `00:00 - 00:30 | ${topicA} Instruction & Live Practice`,
    part2: `00:30 - 01:00 | ${topicB} Instruction & Feedback`,
    preparationTips: [
      'Bring a notebook or digital device for taking notes',
      'Choose a quiet, verified safe meetup location or video room',
      'Prepare 2-3 specific learning goals before starting'
    ]
  };

  return { success: true, agenda };
});

// --- BROWSE & MATCHING ROUTES ---

fastify.get('/api/browse', { preHandler: verifyAuthToken }, async (req, reply) => {
  const { neighborhood, category, search, minRating } = req.query;
  const db = getDb();

  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  const requesterId = currentUser ? currentUser._id.toString() : null;
  const requesterBlocked = currentUser?.blockedUsers || [];

  let query = {};
  if (neighborhood) query.neighborhood = neighborhood;

  let users = await db.collection('users').find(query).toArray();

  // Exclude current user and apply mutual blocks check
  if (requesterId) {
    users = users.filter(u => {
      if (u._id.toString() === requesterId) return false;
      const isBlockedByMe = requesterBlocked.includes(u._id.toString());
      const hasBlockedMe = u.blockedUsers && u.blockedUsers.includes(requesterId);
      return !isBlockedByMe && !hasBlockedMe;
    });
  }

  if (category) {
    users = users.filter(u =>
      u.skillsOffered?.some(s => s.category?.toLowerCase() === category.toLowerCase()) ||
      u.skillsWanted?.some(s => s.category?.toLowerCase() === category.toLowerCase())
    );
  }

  if (search) {
    const q = search.toLowerCase();
    users = users.filter(u =>
      u.name.toLowerCase().includes(q) ||
      u.neighborhood.toLowerCase().includes(q) ||
      u.skillsOffered?.some(s => s.title.toLowerCase().includes(q)) ||
      u.skillsWanted?.some(s => s.title.toLowerCase().includes(q))
    );
  }

  if (minRating) {
    const minR = parseFloat(minRating);
    users = users.filter(u => (u.averageRating !== undefined ? u.averageRating : 0.0) >= minR);
  }

  return { users };
});

fastify.get('/api/matches', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });

  if (!currentUser) {
    return reply.status(404).send({ error: 'Current user not found' });
  }

  const currentId = currentUser._id.toString();

  // Apply mutual block check before running matching engine
  let allUsers = await db.collection('users').find({}).toArray();
  allUsers = allUsers.filter(u => {
    const isBlockedByMe = currentUser.blockedUsers && currentUser.blockedUsers.includes(u._id.toString());
    const hasBlockedMe = u.blockedUsers && u.blockedUsers.includes(currentId);
    return !isBlockedByMe && !hasBlockedMe;
  });

  const matches = findTwoSidedMatches(currentUser, allUsers);
  const chainMatches = findMultiPartyCycles(currentUser, allUsers);

  return { matches, chainMatches, totalMatches: matches.length + chainMatches.length };
});

// --- TRADE PROPOSAL, SCHEDULING & SESSIONS ROUTES ---

// Propose a Trade with Scheduling & Recurring support
fastify.post('/api/trades', { preHandler: verifyAuthToken }, async (req, reply) => {
  const result = tradeProposalSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const db = getDb();
  const { targetUserId, offeredByMe, requestedFromTarget, scheduledAt, recurring } = result.data;

  // Gate check for Proposer (User A)
  const trustCheckA = await verifyTrustGating(db, req.user.firebaseUid);
  if (!trustCheckA.verified) {
    return reply.status(403).send({ error: `Forbidden: ${trustCheckA.reason}` });
  }

  // Gate check for Target partner (User B)
  const trustCheckB = await verifyTrustGating(db, targetUserId);
  if (!trustCheckB.verified) {
    return reply.status(403).send({ error: `Forbidden: Trade partner verification incomplete. ${trustCheckB.reason}` });
  }

  const userA = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!userA) return reply.status(404).send({ error: 'User profile not found' });
  
  const userB = await db.collection('users').findOne({
    $or: [
      { firebaseUid: targetUserId },
      { _id: targetUserId.toString() },
      ...(ObjectId.isValid(targetUserId) ? [{ _id: new ObjectId(targetUserId) }] : [])
    ]
  });

  if (!userB) return reply.status(404).send({ error: 'Target trade partner not found' });

  const tradeDoc = {
    _id: new ObjectId().toString(),
    userA: userA._id.toString(),
    userB: userB._id.toString(),
    offeredByA: offeredByMe,
    offeredByB: requestedFromTarget,
    status: 'proposed',
    scheduledAt: scheduledAt ? new Date(scheduledAt) : new Date(Date.now() + 86400000),
    recurring: !!recurring,
    createdAt: new Date(),
    completedAt: null
  };

  await db.collection('trades').insertOne(tradeDoc);

  // If trade is marked as recurring, generate 4 weekly trade_sessions documents
  if (tradeDoc.recurring) {
    const baseDate = tradeDoc.scheduledAt || new Date();
    for (let i = 0; i < 4; i++) {
      const sessionDate = new Date(baseDate.getTime() + i * 7 * 24 * 60 * 60 * 1000);
      await db.collection('trade_sessions').insertOne({
        _id: new ObjectId().toString(),
        tradeId: tradeDoc._id.toString(),
        sessionDate,
        status: 'scheduled',
        createdAt: new Date()
      });
    }
  }

  // Trigger FCM Push notification
  await sendPushNotification(
    userB._id,
    'New Trade Proposed!',
    `${userA.name} proposed to swap ${offeredByMe} for ${requestedFromTarget}`
  );

  return { success: true, trade: tradeDoc };
});

// List User Trades
fastify.get('/api/trades', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) return reply.status(404).send({ error: 'User profile not found' });

  const currentId = currentUser._id.toString();
  const rawTrades = await db.collection('trades').find({
    $or: [{ userA: currentId }, { userB: currentId }]
  }).toArray();

  const enrichedTrades = await Promise.all(rawTrades.map(async (t) => {
    const userADetails = await db.collection('users').findOne(idQuery(t.userA));
    const userBDetails = await db.collection('users').findOne(idQuery(t.userB));

    const sessions = await db.collection('trade_sessions').find({ tradeId: t._id.toString() }).toArray();

    return {
      ...t,
      userADetails: userADetails ? { _id: userADetails._id, name: userADetails.name, neighborhood: userADetails.neighborhood } : null,
      userBDetails: userBDetails ? { _id: userBDetails._id, name: userBDetails.name, neighborhood: userBDetails.neighborhood } : null,
      isUserA: t.userA === currentId,
      sessions
    };
  }));

  return { trades: enrichedTrades };
});

// Update Trade Status (proposed -> accepted -> completed -> cancelled)
fastify.put('/api/trades/:id/status', { preHandler: verifyAuthToken }, async (req, reply) => {
  const tradeId = req.params.id;
  const result = tradeStatusSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const { status } = result.data;
  const db = getDb();

  if (status === 'accepted') {
    const trade = await db.collection('trades').findOne(idQuery(tradeId));
    if (!trade) {
      return reply.status(404).send({ error: 'Trade not found' });
    }
    const userA = await db.collection('users').findOne(idQuery(trade.userA));
    const userB = await db.collection('users').findOne(idQuery(trade.userB));
    const nameA = userA ? userA.name : 'User A';
    const nameB = userB ? userB.name : 'User B';

    const trustCheckA = await verifyTrustGating(db, trade.userA);
    if (!trustCheckA.verified) {
      return reply.status(403).send({ error: `Forbidden: ${nameA}'s profile verification is incomplete. ${trustCheckA.reason}` });
    }
    const trustCheckB = await verifyTrustGating(db, trade.userB);
    if (!trustCheckB.verified) {
      return reply.status(403).send({ error: `Forbidden: ${nameB}'s profile verification is incomplete. ${trustCheckB.reason}` });
    }
  }

  const updateFields = { status };
  if (status === 'completed') {
    updateFields.completedAt = new Date();
  }

  const res = await db.collection('trades').updateOne(
    idQuery(tradeId),
    { $set: updateFields }
  );

  if (res.matchedCount === 0) {
    return reply.status(404).send({ error: 'Trade not found' });
  }

  const updatedTrade = await db.collection('trades').findOne(idQuery(tradeId));

  // Recalculate denormalized stats on completion
  if (status === 'completed') {
    await recalculateUserReputation(db, updatedTrade.userA);
    await recalculateUserReputation(db, updatedTrade.userB);
  }

  // Trigger FCM Push notification
  if (status === 'accepted') {
    const notifyTarget = req.user.firebaseUid === updatedTrade.userA ? updatedTrade.userB : updatedTrade.userA;
    await sendPushNotification(notifyTarget, 'Trade Proposal Accepted!', 'Your trade proposal was accepted! Open chat to coordinate details.');
  }

  return { success: true, trade: updatedTrade };
});

// --- TRADE SESSIONS & NO-SHOW TRACKING ---

const getSessionsHandler = async (req, reply) => {
  const db = getDb();
  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) return reply.status(404).send({ error: 'User profile not found' });

  const currentId = currentUser._id.toString();
  const userTrades = await db.collection('trades').find({
    $or: [{ userA: currentId }, { userB: currentId }]
  }).toArray();

  const tradeIds = userTrades.map(t => t._id.toString());
  if (tradeIds.length === 0) {
    return { sessions: [] };
  }

  const sessions = await db.collection('trade_sessions').find({ tradeId: { $in: tradeIds } }).toArray();

  const enrichedSessions = sessions.map(s => {
    const parentTrade = userTrades.find(t => t._id.toString() === s.tradeId.toString());
    return {
      ...s,
      trade: parentTrade
    };
  });

  return { sessions: enrichedSessions };
};

// Scope sessions list to trade participants only
fastify.get('/api/sessions', { preHandler: verifyAuthToken }, getSessionsHandler);
fastify.get('/api/trades/sessions', { preHandler: verifyAuthToken }, getSessionsHandler);

// Update Trade Session Status (scheduled -> completed / no_show_a / no_show_b / cancelled)
fastify.put('/api/sessions/:id/status', { preHandler: verifyAuthToken }, async (req, reply) => {
  const sessionId = req.params.id;
  const result = sessionStatusSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const { status } = result.data;
  const db = getDb();

  const session = await db.collection('trade_sessions').findOne(idQuery(sessionId));
  if (!session) return reply.status(404).send({ error: 'Trade session not found' });

  const parentTrade = await db.collection('trades').findOne(idQuery(session.tradeId));
  if (!parentTrade) return reply.status(404).send({ error: 'Parent trade not found' });

  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) return reply.status(404).send({ error: 'User profile not found' });

  const currentUserId = currentUser._id.toString();
  const isUserA = parentTrade.userA === currentUserId;
  const isUserB = parentTrade.userB === currentUserId;

  // 1. Ownership check: Requester must be userA or userB
  if (!isUserA && !isUserB) {
    return reply.status(403).send({ error: 'Forbidden: You are not a party to this trade session' });
  }

  // 2. No self-marking check: User A cannot set no_show_a; User B cannot set no_show_b
  if ((isUserA && status === 'no_show_a') || (isUserB && status === 'no_show_b')) {
    return reply.status(403).send({ error: 'Forbidden: You cannot mark yourself as a no-show' });
  }

  // 3. Time guard check: Cannot transition away from scheduled before sessionDate
  if (['completed', 'no_show_a', 'no_show_b'].includes(status)) {
    const sessionTime = new Date(session.sessionDate).getTime();
    if (Date.now() < sessionTime) {
      return reply.status(400).send({ error: 'Bad Request: Cannot update session status before sessionDate' });
    }
  }

  // 4. Single mutable transition check: Cannot overwrite once status leaves scheduled
  if (session.status !== 'scheduled') {
    return reply.status(400).send({
      error: 'Session status is already resolved and cannot be modified. Submit a dispute via POST /api/sessions/:id/dispute instead.'
    });
  }

  await db.collection('trade_sessions').updateOne(
    idQuery(sessionId),
    { $set: { status } }
  );

  const updatedSession = await db.collection('trade_sessions').findOne(idQuery(sessionId));

  // If session marked completed, award +1.0 Time Credit to both participants & update reputation
  if (status === 'completed') {
    const awardLedgerItem = {
      type: 'trade_completion',
      description: 'Completed 1-on-1 skill trade session',
      amount: 1.0,
      sessionId,
      date: new Date()
    };

    await db.collection('users').updateOne(
      idQuery(parentTrade.userA),
      {
        $inc: { timeCredits: 1.0 },
        $push: { creditLedger: awardLedgerItem }
      }
    );
    await db.collection('users').updateOne(
      idQuery(parentTrade.userB),
      {
        $inc: { timeCredits: 1.0 },
        $push: { creditLedger: awardLedgerItem }
      }
    );
  }

  // Fetch parent trade to recalculate reputation for both parties
  await recalculateUserReputation(db, parentTrade.userA);
  await recalculateUserReputation(db, parentTrade.userB);

  return { success: true, session: updatedSession };
});

// iCal .ics Calendar Export Endpoint for Trade Sessions
fastify.get('/api/sessions/:id/calendar-ics', async (req, reply) => {
  const sessionId = req.params.id;
  const db = getDb();
  const session = await db.collection('trade_sessions').findOne(idQuery(sessionId));
  if (!session) return reply.status(404).send({ error: 'Session not found' });

  const parentTrade = await db.collection('trades').findOne(idQuery(session.tradeId));
  const userA = parentTrade ? await db.collection('users').findOne(idQuery(parentTrade.userA)) : null;
  const userB = parentTrade ? await db.collection('users').findOne(idQuery(parentTrade.userB)) : null;

  const dt = new Date(session.sessionDate || Date.now());
  const dtStr = dt.toISOString().replace(/-|:|\.\d+/g, '');
  const title = `Barterly Trade: ${parentTrade?.offeredByMe || 'Skill Exchange'}`;

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Barterly Skill Trading Platform//EN',
    'BEGIN:VEVENT',
    `SUMMARY:${title}`,
    `DESCRIPTION:Skill trade session between ${userA?.name || 'Party A'} and ${userB?.name || 'Party B'}`,
    `DTSTART:${dtStr}`,
    `DTEND:${dtStr}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  reply.header('Content-Type', 'text/calendar');
  reply.header('Content-Disposition', `attachment; filename=barterly-session-${sessionId}.ics`);
  return reply.send(icsContent);
});

// Flag Session for Dispute
fastify.post('/api/sessions/:id/dispute', { preHandler: verifyAuthToken }, async (req, reply) => {
  const sessionId = req.params.id;
  const db = getDb();

  const session = await db.collection('trade_sessions').findOne(idQuery(sessionId));
  if (!session) return reply.status(404).send({ error: 'Trade session not found' });

  const parentTrade = await db.collection('trades').findOne(idQuery(session.tradeId));
  if (!parentTrade) return reply.status(404).send({ error: 'Parent trade not found' });

  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) return reply.status(404).send({ error: 'User profile not found' });

  const currentUserId = currentUser._id.toString();
  const isUserA = parentTrade.userA === currentUserId;
  const isUserB = parentTrade.userB === currentUserId;

  if (!isUserA && !isUserB) {
    return reply.status(403).send({ error: 'Forbidden: You are not a party to this trade session' });
  }

  await db.collection('trade_sessions').updateOne(
    idQuery(sessionId),
    { $set: { disputed: true, disputeResolution: 'pending' } }
  );

  // Recalculate reputation for both parties to exclude disputed session from math
  await recalculateUserReputation(db, parentTrade.userA);
  await recalculateUserReputation(db, parentTrade.userB);

  const updatedSession = await db.collection('trade_sessions').findOne(idQuery(sessionId));
  return { success: true, session: updatedSession };
});

// Resolve Session Dispute
fastify.put('/api/sessions/:id/resolve-dispute', { preHandler: verifyAuthToken }, async (req, reply) => {
  const result = resolveDisputeSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const { resolution } = result.data;
  const sessionId = req.params.id;
  const db = getDb();

  const session = await db.collection('trade_sessions').findOne(idQuery(sessionId));
  if (!session) return reply.status(404).send({ error: 'Trade session not found' });

  if (!session.disputed || session.disputeResolution !== 'pending') {
    return reply.status(400).send({
      error: 'Dispute is not pending or has already been resolved.'
    });
  }

  const parentTrade = await db.collection('trades').findOne(idQuery(session.tradeId));
  if (!parentTrade) return reply.status(404).send({ error: 'Parent trade not found' });

  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) return reply.status(404).send({ error: 'User profile not found' });

  const currentUserId = currentUser._id.toString();
  const isUserA = parentTrade.userA === currentUserId;
  const isUserB = parentTrade.userB === currentUserId;

  if (!isUserA && !isUserB) {
    return reply.status(403).send({ error: 'Forbidden: You are not a party to this trade session' });
  }

  const updateFields = { disputeResolution: resolution };
  if (resolution === 'overturned') {
    updateFields.status = 'completed';
  }

  await db.collection('trade_sessions').updateOne(
    idQuery(sessionId),
    { $set: updateFields }
  );

  await recalculateUserReputation(db, parentTrade.userA);
  await recalculateUserReputation(db, parentTrade.userB);

  const updatedSession = await db.collection('trade_sessions').findOne(idQuery(sessionId));
  return { success: true, session: updatedSession };
});

// --- REVIEWS & REPUTATION ---

fastify.post('/api/reviews', { preHandler: verifyAuthToken }, async (req, reply) => {
  const result = reviewSchema.safeParse(req.body);
  if (!result.success) {
    return reply.status(400).send({ error: 'Validation failed', details: result.error.format() });
  }

  const db = getDb();
  const reviewer = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!reviewer) return reply.status(404).send({ error: 'Reviewer profile not found' });

  const {
    tradeId, revieweeId, rating, comment,
    punctuality, skillQuality, communication, highlights, awardedBadge, overallRating, calculatedRating,
    privateFeedback, publicEndorsement, isPublic
  } = result.data;

  const trade = await db.collection('trades').findOne(idQuery(tradeId));
  if (!trade) {
    return reply.status(404).send({ error: 'Cannot review non-existent trade' });
  }

  // Determine skills traded for context display
  const tradedSkillsText = trade.offeredByMe && trade.requestedFromTarget
    ? `${trade.offeredByMe} ➔ ${trade.requestedFromTarget}`
    : 'Peer Skill Swap';

  // Calculate trade rating mathematically based on sub-ratings & overall stars
  const pScore = privateFeedback?.punctuality || punctuality || 5;
  const qScore = privateFeedback?.skillQuality || skillQuality || 5;
  const cScore = privateFeedback?.communication || communication || 5;
  const pubRating = publicEndorsement?.publicRating || overallRating || rating || 5;
  
  const derivedRating = calculatedRating
    ? parseFloat(calculatedRating.toFixed(1))
    : parseFloat((((pScore + qScore + cScore + pubRating) / 4)).toFixed(1));

  const reviewDoc = {
    _id: new ObjectId().toString(),
    tradeId,
    reviewerId: reviewer._id.toString(),
    reviewerName: reviewer.name,
    reviewerPhotoUrl: reviewer.profilePhotoUrl || null,
    revieweeId: revieweeId.toString(),
    tradedSkillsText,
    
    // Private feedback payload (safe for admins)
    privateFeedback: privateFeedback || {
      punctuality: pScore,
      skillQuality: qScore,
      communication: cScore,
      safetyMet: true,
      notes: comment || ''
    },

    // Public endorsement payload
    publicEndorsement: publicEndorsement || {
      publicRating: pubRating,
      selectedTags: highlights || [],
      testimonialText: publicEndorsement?.testimonialText || comment || '',
      isPublic: isPublic !== false
    },

    punctuality: pScore,
    skillQuality: qScore,
    communication: cScore,
    highlights: publicEndorsement?.selectedTags || highlights || [],
    awardedBadge: awardedBadge || null,
    overallRating: pubRating,
    calculatedRating: derivedRating,
    rating: derivedRating,
    comment: publicEndorsement?.testimonialText || comment || '',
    isPublic: publicEndorsement?.isPublic !== false && isPublic !== false,
    createdAt: new Date()
  };

  await db.collection('reviews').insertOne(reviewDoc);

  // If a peer badge was awarded, push to reviewee's peerBadges array
  if (awardedBadge) {
    await db.collection('users').updateOne(
      idQuery(revieweeId),
      { $addToSet: { peerBadges: awardedBadge } }
    );
  }

  // Recalculate denormalized reputation for reviewee
  await recalculateUserReputation(db, revieweeId);

  return { success: true, review: reviewDoc };
});

fastify.get('/api/reviews/:userId', async (req, reply) => {
  const db = getDb();
  const reviews = await db.collection('reviews').find({ revieweeId: req.params.userId.toString() }).toArray();
  const publicReviews = reviews.filter(r => r.isPublic !== false && (!r.publicEndorsement || r.publicEndorsement.isPublic !== false));
  return { reviews, publicReviews };
});

fastify.patch('/api/reviews/:reviewId/visibility', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  const { isPublic } = req.body || {};
  const review = await db.collection('reviews').findOne(idQuery(req.params.reviewId));
  if (!review) return reply.status(404).send({ error: 'Review not found' });

  await db.collection('reviews').updateOne(
    idQuery(req.params.reviewId),
    {
      $set: {
        isPublic: !!isPublic,
        'publicEndorsement.isPublic': !!isPublic
      }
    }
  );

  await recalculateUserReputation(db, review.revieweeId);
  return { success: true, isPublic: !!isPublic };
});

// --- CHAT MESSAGES ---

fastify.get('/api/messages/:tradeId', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  
  const trade = await db.collection('trades').findOne(idQuery(req.params.tradeId));
  if (!trade) {
    return reply.status(404).send({ error: 'Trade not found' });
  }

  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) {
    return reply.status(404).send({ error: 'Current user not found' });
  }
  const currentId = currentUser._id.toString();

  if (trade.userA !== currentId && trade.userB !== currentId) {
    return reply.status(403).send({ error: 'Forbidden: You are not a party to this trade' });
  }

  const partnerId = trade.userA === currentId ? trade.userB : trade.userA;
  const partner = await db.collection('users').findOne(idQuery(partnerId));
  
  const isBlockedByMe = currentUser.blockedUsers && currentUser.blockedUsers.includes(partnerId);
  const hasBlockedMe = partner && partner.blockedUsers && partner.blockedUsers.includes(currentId);

  if (isBlockedByMe || hasBlockedMe) {
    return reply.status(403).send({ error: 'Forbidden: Communication blocked' });
  }

  const messages = await db.collection('messages').find({ tradeId: req.params.tradeId.toString() }).toArray();
  return { messages };
});

// Start Server
async function start() {
  await connectDb();

  try {
    await fastify.listen({ port: PORT, host: '0.0.0.0' });
    console.log(`[Barterly Fastify Server] Running on port ${PORT} (http://localhost:${PORT})`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

start();
