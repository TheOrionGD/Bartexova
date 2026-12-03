import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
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

import { getSafeZonesForNeighborhood, getDynamicNearbySafeZones, calculateDistanceKm } from './safeZones.js';
import { evaluateSkillValuation, calculateFairExchangeRatio } from './skillValuationEngine.js';
import { findOptimalEntangledBundles } from './skillEntanglementEngine.js';
import { findGlobalOptimalTrades, evaluateTradeParetoScore } from './masterTradeOptimizer.js';
import { MOCK_ONLINE_COURSES } from './coursesData.js';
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
  reportSchema,
  isDisposableEmail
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
  reply.send({ status: 'ok', service: 'Bartexova API' });
});

// Helper for MongoDB ObjectId or String query
function idQuery(id) {
  if (!id) return null;
  const queries = [{ _id: id.toString() }];
  if (ObjectId.isValid(id)) {
    try {
      queries.push({ _id: new ObjectId(id) });
    } catch {
      // invalid objectid, fallback to string query
    }
  }
  return { $or: queries };
}

// Push notification sender helper with FCM token lookup & real admin.messaging().send dispatch
async function sendPushNotification(userId, title, body, customData = {}) {
  if (!userId) return null;
  const db = getDb();
  const targetUser = await db.collection('users').findOne(idQuery(userId));
  if (!targetUser || !targetUser.fcmToken) {
    console.log(`[Bartexova FCM Push] Skipped send to User ${userId} (No FCM token registered)`);
    return null;
  }
  console.log(`[Bartexova FCM Push] Dispatching Notification to User ${targetUser.name || userId} [Token: ${targetUser.fcmToken}]: "${title}" - ${body}`);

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
      console.log(`[Bartexova FCM Push] SUCCESS: Real FCM Push message sent! Message ID: ${response}`);
      return { success: true, messageId: response, fcmToken: targetUser.fcmToken };
    } else {
      console.log(`[Bartexova FCM Push] Firebase Admin app not initialized. Logged payload for mock mode.`);
      return { success: true, mock: true, fcmToken: targetUser.fcmToken };
    }
  } catch (err) {
    console.warn(`[Bartexova FCM Push] Error delivering FCM push via Firebase Admin: ${err.message}`);
    return { success: false, error: err.message, fcmToken: targetUser.fcmToken };
  }
}

// Test Push Endpoint for manual FCM delivery testing on Google Play services devices
fastify.post('/api/notifications/test-push', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) return reply.status(404).send({ error: 'User profile not found' });

  const targetFcmToken = req.body?.fcmToken || currentUser.fcmToken;
  const title = req.body?.title || '🔔 Bartexova Test Push Notification';
  const body = req.body?.body || 'Tap to wake Bartexova from background and trigger socket reconnection!';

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
      console.log(`[Bartexova FCM Push] Test push sent successfully to token ${targetFcmToken}, Message ID: ${messageId}`);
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
  return { status: 'ok', service: 'Bartexova Standalone Backend', phase: 'Phase 2 - Scheduling & Reputation', timestamp: new Date() };
});

// Config endpoint for Firebase client initialization
fastify.get('/api/config/firebase', async () => {
  return {
    apiKey: process.env.FIREBASE_API_KEY || "AIzaSyBartexovaStandaloneMockKey",
    authDomain: process.env.FIREBASE_AUTH_DOMAIN || "bartexova-2026.firebaseapp.com",
    projectId: process.env.FIREBASE_PROJECT_ID || "bartexova-2026",
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || "bartexova-2026.firebasestorage.app",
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
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Bartexova · Verify &amp; Explore</title>
  <!--[if gte mso 9]><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml><![endif]-->
  <style>
    /* RESET & BASE */
    body, table, td, p, a, div, span {
      margin: 0;
      padding: 0;
      border: 0;
      font-size: 100%;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.5;
      mso-line-height-alt: 150%;
      color: #1e293b;
    }
    body {
      background-color: #f2f6fa;
      -webkit-text-size-adjust: 100%;
      -ms-text-size-adjust: 100%;
    }
    .ExternalClass, .ReadMsgBody {
      width: 100%;
      background-color: #f2f6fa;
    }
    a, a:link, .yshortcuts {
      color: #009688;
      text-decoration: none;
      font-weight: 500;
    }
    /* DARK MODE FRIENDLY */
    @media (prefers-color-scheme: dark) {
      body, .dark-bg { background-color: #121212 !important; }
      .dark-card { background-color: #1e1e1e !important; border-color: #2a2a2a !important; }
      .dark-text { color: #e2e8f0 !important; }
      .dark-muted { color: #94a3b8 !important; }
      .dark-border { border-color: #2d3748 !important; }
      .dark-hero { background: linear-gradient(145deg, #004d40 0%, #00796b 100%) !important; }
      .dark-otp-box { background: #2a2a2a !important; border-color: #009688 !important; }
      .dark-otp-code { color: #64ffda !important; }
      .dark-warning { background: #2a281c !important; border-left-color: #f59e0b !important; }
      .dark-warning p { color: #fde68a !important; }
      .dark-footer { background: #1a1a1a !important; }
      .dark-footer a { color: #4db6ac !important; }
      .dark-feature { background: #252525 !important; border-color: #333 !important; }
      .dark-feature h3 { color: #e2e8f0 !important; }
      .dark-feature p { color: #b0b8c4 !important; }
      .dark-divider { border-color: #2d3748 !important; }
    }
    /* RESPONSIVE */
    @media only screen and (max-width: 600px) {
      table[class="container"] { width: 100% !important; }
      td[class="hero-pad"] { padding: 28px 20px !important; }
      td[class="body-pad"] { padding: 28px 20px !important; }
      td[class="footer-pad"] { padding: 20px 20px !important; }
      div[class="otp-box"] { padding: 16px !important; }
      span[class="otp-code"] { font-size: 32px !important; letter-spacing: 6px !important; }
      img[class="feature-img"] { width: 100% !important; height: auto !important; }
      td[class="feature-cell"] { padding: 16px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#f2f6fa;font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">

<!-- MAIN WRAPPER -->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f2f6fa;padding:32px 12px;">
  <tr>
    <td align="center" style="padding:0;">
      <!-- CARD CONTAINER -->
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px;background-color:#ffffff;border-radius:28px;overflow:hidden;box-shadow:0 20px 40px -12px rgba(0,0,0,0.10),0 8px 24px -6px rgba(0,0,0,0.05);border:1px solid #e9edf4;margin:0 auto;" class="dark-card">
        <tr>
          <td>
            <!-- ===== HERO / GRADIENT BANNER ===== -->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td style="background: linear-gradient(135deg, #00695c 0%, #009688 45%, #26a69a 100%); padding: 40px 32px 32px 32px; text-align: center; border-radius: 28px 28px 0 0;" class="dark-hero">
                  <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:700;letter-spacing:-0.3px;display:flex;align-items:center;justify-content:center;gap:6px;">
                    <span style="display:inline-block;vertical-align:middle;">🔄</span> Bartexova
                  </h1>
                  <p style="margin:8px 0 0 0;color:#d6f0ec;font-size:15px;font-weight:400;letter-spacing:0.2px;opacity:0.9;">
                    The Smart Peer-to-Peer Barter &amp; Exchange Platform
                  </p>
                  <!-- hero image placeholder -->
                  <div style="margin-top:20px;border-radius:16px;overflow:hidden;background:#004d40;padding:4px;">
                    <img src="./bartexova_community_banner.png" alt="Bartexova community" style="width:100%;max-width:560px;height:auto;display:block;border-radius:14px;border:0;" class="feature-img">
                  </div>
                </td>
              </tr>
            </table>

            <!-- ===== BODY ===== -->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td style="padding:36px 36px 18px 36px;" class="body-pad">
                  <h2 style="margin:0 0 12px 0;color:#0f172a;font-size:22px;font-weight:600;letter-spacing:-0.2px;" class="dark-text">
                    Verify your email
                  </h2>
                  <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#334155;" class="dark-muted">
                    Hi <strong style="color:#0f172a;" class="dark-text">${recipientName}</strong>,
                  </p>
                  <p style="margin:0 0 20px 0;font-size:15px;line-height:1.6;color:#334155;" class="dark-muted">
                    Use the One‑Time Password (OTP) below to complete your email verification on Bartexova. This code guarantees secure access to your account and local trades.
                  </p>

                  <!-- OTP CARD (individual boxes) -->
                  <div style="background:#f8fafc;border-radius:20px;padding:28px 18px;margin:28px 0 24px 0;border:1px solid #e2e8f0;text-align:center;" class="dark-otp-box">
                    <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-bottom:6px;">
                      <span style="font-family:'Courier New',Courier,monospace;font-size:40px;font-weight:800;letter-spacing:10px;color:#009688;background:#ffffff;padding:10px 20px;border-radius:16px;border:1px solid #b2dfdb;box-shadow:0 4px 6px -2px rgba(0,0,0,0.02);display:inline-block;" class="dark-otp-code">
                        ${otp}
                      </span>
                    </div>
                    <p style="margin:12px 0 0 0;font-size:13px;color:#64748b;display:flex;align-items:center;justify-content:center;gap:4px;" class="dark-muted">
                      <span style="display:inline-block;">⏱️</span> Valid for <strong style="color:#0f172a;" class="dark-text">10 minutes</strong>
                    </p>
                  </div>

                  <!-- SECURITY NOTICE -->
                  <div style="background:#f0fdfa;border-left:5px solid #009688;padding:16px 18px;border-radius:14px;margin-bottom:28px;backdrop-filter:blur(8px);" class="dark-warning">
                    <p style="margin:0;font-size:13px;line-height:1.5;color:#115e59;display:flex;align-items:flex-start;gap:8px;">
                      <span style="font-size:18px;line-height:1.2;">🔒</span>
                      <span><strong>Security Warning:</strong> Never share this OTP with anyone. Bartexova support will never ask for your verification code or password over email, phone, or chat.</span>
                    </p>
                  </div>

                  <p style="margin:0 0 8px 0;font-size:14px;color:#475569;" class="dark-muted">
                    If you didn’t request this code, you can safely ignore this message or contact support if you suspect unauthorized activity.
                  </p>
                </td>
              </tr>
            </table>

            <!-- ===== FEATURE SECTION (with images) ===== -->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td style="padding:12px 36px 20px 36px;" class="body-pad">
                  <hr style="border:none;border-top:2px solid #eef2f6;margin:0 0 24px 0;" class="dark-divider">
                  <h3 style="margin:0 0 16px 0;font-size:18px;font-weight:600;color:#0f172a;letter-spacing:-0.2px;" class="dark-text">
                    🌟 Why Bartexova?
                  </h3>

                  <!-- Feature 1 -->
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f9fbfd;border-radius:18px;border:1px solid #eef2f6;margin-bottom:16px;" class="dark-feature">
                    <tr>
                      <td style="padding:16px 18px;" class="feature-cell">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                          <tr>
                            <td style="width:80px;vertical-align:middle;padding-right:12px;" align="center">
                              <img src="https://placehold.co/80x80/009688/ffffff?text=🔄" alt="swap" style="width:64px;height:64px;border-radius:50%;display:block;border:0;" class="feature-img">
                            </td>
                            <td style="vertical-align:middle;">
                              <h4 style="margin:0 0 4px 0;font-size:16px;font-weight:600;color:#0f172a;" class="dark-text">Zero‑cash exchange</h4>
                              <p style="margin:0;font-size:14px;color:#475569;" class="dark-muted">Trade goods and services directly with your community, no money involved.</p>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>

                  <!-- Feature 2 -->
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f9fbfd;border-radius:18px;border:1px solid #eef2f6;margin-bottom:16px;" class="dark-feature">
                    <tr>
                      <td style="padding:16px 18px;" class="feature-cell">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                          <tr>
                            <td style="width:80px;vertical-align:middle;padding-right:12px;" align="center">
                              <img src="https://placehold.co/80x80/00897b/ffffff?text=🛡️" alt="secure" style="width:64px;height:64px;border-radius:50%;display:block;border:0;" class="feature-img">
                            </td>
                            <td style="vertical-align:middle;">
                              <h4 style="margin:0 0 4px 0;font-size:16px;font-weight:600;color:#0f172a;" class="dark-text">Verified &amp; trusted</h4>
                              <p style="margin:0;font-size:14px;color:#475569;" class="dark-muted">Every user is verified. Our rating system builds trust with every trade.</p>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>

                  <!-- Feature 3 -->
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f9fbfd;border-radius:18px;border:1px solid #eef2f6;margin-bottom:6px;" class="dark-feature">
                    <tr>
                      <td style="padding:16px 18px;" class="feature-cell">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                          <tr>
                            <td style="width:80px;vertical-align:middle;padding-right:12px;" align="center">
                              <img src="https://placehold.co/80x80/26a69a/ffffff?text=🌍" alt="global" style="width:64px;height:64px;border-radius:50%;display:block;border:0;" class="feature-img">
                            </td>
                            <td style="vertical-align:middle;">
                              <h4 style="margin:0 0 4px 0;font-size:16px;font-weight:600;color:#0f172a;" class="dark-text">Local &amp; global</h4>
                              <p style="margin:0;font-size:14px;color:#475569;" class="dark-muted">Find trade partners nearby or expand your reach across the Bartexova network.</p>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>

            <!-- ===== DIVIDER ===== -->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td style="padding:0 36px;">
                  <hr style="border:none;border-top:1px solid #eef2f6;margin:0;" class="dark-border">
                </td>
              </tr>
            </table>

            <!-- ===== FOOTER ===== -->
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
              <tr>
                <td style="padding:24px 36px 28px 36px;background:#fafcfc;border-radius:0 0 28px 28px;" class="dark-footer footer-pad">
                  <p style="margin:0 0 8px 0;font-size:13px;color:#64748b;text-align:center;" class="dark-muted">
                    Sent with ❤️ by <strong style="color:#0f172a;" class="dark-text">Bartexova Inc.</strong> • Peer‑to‑Peer Barter Community
                  </p>
                  <p style="margin:0;font-size:13px;text-align:center;">
                    <a href="https://the-orion-gd.vercel.app" style="color:#009688;text-decoration:none;font-weight:500;border-bottom:1px dotted #b2dfdb;">Visit Bartexova Support</a>
                  </p>
                  <p style="margin:12px 0 0 0;font-size:11px;color:#94a3b8;text-align:center;letter-spacing:0.2px;" class="dark-muted">
                    © 2026 Bartexova · All rights reserved.
                  </p>
                  <!-- footer image placeholder (tiny) -->
                  <div style="text-align:center;margin-top:14px;">
                    <img src="https://placehold.co/120x24/009688/ffffff?text=Bartexova+%E2%9C%94" alt="Bartexova footer" style="max-width:120px;height:auto;border:0;display:inline-block;" class="feature-img">
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
      <!-- end card -->
      <div style="height:4px;font-size:0;line-height:0;">&nbsp;</div>
    </td>
  </tr>
</table>

<!-- OUTLOOK / OLD CLIENTS FIXES -->
<!--[if (gte mso 9)|(IE)]>
  <style>
    .dark-hero { background: #00695c !important; }
    .dark-otp-box { background: #f8fafc !important; border: 2px dashed #009688 !important; }
    .dark-otp-code { color: #009688 !important; }
    .dark-warning { background: #f0fdfa !important; border-left: 5px solid #009688 !important; }
    .dark-footer { background: #fafcfc !important; }
    .dark-feature { background: #f9fbfd !important; border: 1px solid #eef2f6 !important; }
  </style>
<![endif]-->

</body>
</html>
  `;
}

/**
 * Dispatch email via HTTP API (Resend or Brevo) or Nodemailer SMTP with diagnostic handling for cloud host port blocking (Render/AWS/etc.)
 */
async function sendOtpEmailHelper(toEmail, recipientName, otp) {
  const mailSubject = 'Your Bartexova Verification OTP Code';
  const mailText = `Hi ${recipientName},\n\nYour One-Time Password (OTP) for verification is:\n\n    ${otp}\n\nThis code is valid for 10 minutes. Please do not share this code with anyone.\n\nIf you didn't request this code, please ignore this email or contact our support team.\n\nThanks,\nBartexova Team`;
  const mailHtml = generateOtpHtmlTemplate(recipientName, otp);
  const fromEmail = process.env.SMTP_USER || 'no-reply@bartexova.org';
  const fromName = 'Bartexova Team';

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
        console.log(`[Bartexova OTP] Rich HTML email delivered via Resend HTTP API to ${toEmail}`);
        return;
      }
      const errData = await res.json().catch(() => ({}));
      console.warn(`[Bartexova OTP Warning] Resend API returned ${res.status}:`, errData);
    } catch (err) {
      console.warn(`[Bartexova OTP Warning] Resend API failed: ${err.message}`);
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
        console.log(`[Bartexova OTP] Rich HTML email delivered via Brevo HTTP API to ${toEmail}`);
        return;
      }
      const errData = await res.json().catch(() => ({}));
      console.warn(`[Bartexova OTP Warning] Brevo API returned ${res.status}:`, errData);
    } catch (err) {
      console.warn(`[Bartexova OTP Warning] Brevo API failed: ${err.message}`);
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
        console.log(`[Bartexova OTP] Rich HTML email delivered via SendGrid HTTP API to ${toEmail}`);
        return;
      }
      const errData = await res.json().catch(() => ({}));
      console.warn(`[Bartexova OTP Warning] SendGrid API returned ${res.status}:`, errData);
    } catch (err) {
      console.warn(`[Bartexova OTP Warning] SendGrid API failed: ${err.message}`);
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
      console.log(`[Bartexova OTP] Rich HTML email delivered via SMTP (${smtpHost}:${smtpPort}) to ${toEmail}`);
    } catch (error) {
      console.error('[Bartexova OTP Error] Error sending email via SMTP:', error.message);
      if (error.code === 'ETIMEDOUT' || error.message.includes('timeout') || error.code === 'ESOCKET') {
        console.error(
          `[Bartexova OTP Diagnostic] Connection timeout on ${smtpHost}:${smtpPort}.\n` +
          `Notice: Cloud hosting platforms (like Render) block outbound SMTP ports 25, 465, and 587 to prevent spam.\n` +
          `Workaround: Set RESEND_API_KEY or BREVO_API_KEY in environment variables to send emails over HTTPS (Port 443), or use an unblocked HTTP email relay service.`
        );
      }
    }
  } else {
    console.log(`[Bartexova OTP] SMTP credentials not set. Dev console log active.`);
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
  if (isDisposableEmail(email)) {
    return reply.status(400).send({ error: 'Disposable or temporary email domains are not allowed on Bartexova.' });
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
  console.log(`[Bartexova OTP Dispatch] Target: ${email} | Code: ${otp}`);
  console.log(`========================================\n`);

  // Send email asynchronously in background so HTTP response is instant & non-blocking
  sendOtpEmailHelper(email, recipientName, otp).catch((err) => {
    console.error('[Bartexova OTP Error] Unexpected error in sendOtpEmailHelper:', err.message);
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
  if (isDisposableEmail(email)) {
    return reply.status(400).send({ error: 'Disposable or temporary email domains are not allowed on Bartexova.' });
  }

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
    phoneNumber, profilePhotoUrl, blockedUsers, idVerified, idVerifiedAt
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
      error: `Google account email (${googleEmail}) does not match your Bartexova account email (${userEmail}). Account emails must match so you can log in with Google in the future.`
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
    phoneNumber, profilePhotoUrl, blockedUsers, idVerifiedAt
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

// AI-Powered Dynamic Safe Public Meetup Zones Endpoint
fastify.get('/api/safe-zones/:neighborhood', async (req, _reply) => {
  const { neighborhood } = req.params;
  const { lat, lng, partnerLat, partnerLng } = req.query || {};

  const zones = await getDynamicNearbySafeZones({
    neighborhood,
    lat: lat ? parseFloat(lat) : null,
    lng: lng ? parseFloat(lng) : null,
    partnerLat: partnerLat ? parseFloat(partnerLat) : null,
    partnerLng: partnerLng ? parseFloat(partnerLng) : null
  });

  return {
    neighborhood,
    evaluationType: 'AI_DYNAMIC_LOCATION_SAFETY',
    totalSpotsFound: zones.length,
    zones
  };
});

// AI Safety Analysis for Custom User-Proposed Meetup Location
fastify.post('/api/safe-zones/analyze-custom-spot', async (req, reply) => {
  const { name, type, address, latitude, longitude } = req.body || {};

  if (!name && !type) {
    return reply.status(400).send({ error: 'Location name or venue type required for AI safety evaluation' });
  }

  const { evaluateLocationSafetyWithAI } = await import('./safeZones.js');
  const aiSafetyAudit = evaluateLocationSafetyWithAI({
    name,
    type: type || 'Public Place',
    address,
    latitude: latitude ? parseFloat(latitude) : null,
    longitude: longitude ? parseFloat(longitude) : null
  });

  return {
    success: true,
    proposedLocation: { name, type, address, latitude, longitude },
    aiSafetyAudit
  };
});


// AI Skill Trade Agenda Assistant Endpoint
fastify.post('/api/ai/suggest-agenda', async (req, _reply) => {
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

fastify.get('/api/browse', { preHandler: verifyAuthToken }, async (req, _reply) => {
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
  const title = `Bartexova Trade: ${parentTrade?.offeredByMe || 'Skill Exchange'}`;

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Bartexova Skill Trading Platform//EN',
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
  reply.header('Content-Disposition', `attachment; filename=bartexova-session-${sessionId}.ics`);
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
  if (trade.status !== 'completed') {
    return reply.status(400).send({ error: 'Cannot review a trade that is not completed' });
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

fastify.get('/api/reviews/:userId', async (req, _reply) => {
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

// ==========================================
// 3 PATHWAYS: ONLINE PLATFORMS & AI STORYTELLING LEARN ENDPOINTS
// ==========================================





const PRESET_STORY_MODULES = [
  {
    id: 'story-python-quest',
    title: 'The Code Investigator: Python Automation',
    skillTopic: 'Python Programming',
    category: 'Tech & Coding',
    difficulty: 'Beginner',
    estimatedTime: '15 mins',
    xpReward: 250,
    badgeAward: 'Python Story Master 🐍',
    synopsis: 'Step into the shoes of Alex, a tech consultant tackling a chaotic city logistics grid. Learn variables, loops, data structures, and bug fixing through interactive choices.',
    chapters: [
      {
        chapterNumber: 1,
        title: 'The Glitched Sorting Grid',
        narrative: 'Rain pours outside the central dispatch terminal. The alarm blares: thousands of packages are routing to the wrong neighborhoods because of a syntax error in the automated parser script! Senior Engineer Maya hands you the terminal tablet: "Alex, we need a clean Python list filter immediately to isolate critical medicine shipments marked priority > 8."',
        conceptCard: {
          headline: 'Python List Comprehension & Conditional Filtering',
          explanation: 'List comprehension provides a concise way to create lists based on existing lists. Syntax: `[item for item in list if item.condition]`.'
        },
        choiceOptions: [
          {
            id: 'c1_a',
            text: 'Run: priority_items = [pkg for pkg in warehouse if pkg["priority"] > 8]',
            isCorrect: true,
            feedback: 'Spot on! The list comprehension instantly isolates all critical medicine shipments. The terminal screens turn green!'
          },
          {
            id: 'c1_b',
            text: 'Run: priority_items = warehouse.filter(priority > 8)',
            isCorrect: false,
            feedback: 'Syntax Error! Python lists do not have a JS-style .filter() method directly on list instances without using the built-in filter() function or list comprehensions.'
          }
        ],
        quiz: {
          question: 'What is the index of the first element in a Python list `data = ["medical", "tech", "food"]`?',
          options: ['1', '0', '-1', 'None'],
          correctIndex: 1,
          explanation: 'Python uses 0-based indexing, so data[0] accesses "medical".'
        }
      },
      {
        chapterNumber: 2,
        title: 'The Rogue API Gateway',
        narrative: 'With package sorting restored, the dispatch drone fleet refuses to launch. The drone API returns JSON payloads with missing keys, causing null pointer exceptions! You need to safely extract the delivery_lat coordinate without crashing the loop.',
        conceptCard: {
          headline: 'Safe Dictionary Lookup with .get()',
          explanation: 'Instead of dict[key] which throws a KeyError if key is missing, dict.get(key, default) returns None or a custom fallback safely.'
        },
        choiceOptions: [
          {
            id: 'c2_a',
            text: 'Use: lat = drone_data.get("delivery_lat", 0.0)',
            isCorrect: true,
            feedback: 'Perfect execution! Missing keys gracefully fallback to 0.0 without throwing KeyErrors. The drone fleet initiates hover engines!'
          },
          {
            id: 'c2_b',
            text: 'Use: lat = drone_data["delivery_lat"] directly',
            isCorrect: false,
            feedback: 'KeyError Exception! When a drone payload omits "delivery_lat", the script crashes instantly.'
          }
        ],
        quiz: {
          question: 'What does `{"a": 1}.get("b", 42)` return in Python?',
          options: ['None', 'KeyError', '42', '1'],
          correctIndex: 2,
          explanation: 'Since key "b" is not present, .get() returns the specified default value 42.'
        }
      },
      {
        chapterNumber: 3,
        title: 'The Infinite Loop of Doom',
        narrative: 'The drone engines whine, but they refuse to leave the charging pad. You check the telemetry logs and see a `while True:` loop checking the battery without ever yielding! The CPU usage is spiking to 100%. You need to add a conditional break statement to free the main thread when battery > 90%.',
        conceptCard: {
          headline: 'Breaking out of Loops',
          explanation: 'Use the `break` keyword to exit a loop prematurely when a specific condition is met, preventing infinite execution.'
        },
        choiceOptions: [
          {
            id: 'c3_a',
            text: 'Add: `if battery > 90: break` inside the loop',
            isCorrect: true,
            feedback: 'Success! The loop exits gracefully when the drones are fully charged, and CPU usage drops to normal.'
          },
          {
            id: 'c3_b',
            text: 'Add: `while battery > 90: exit()`',
            isCorrect: false,
            feedback: 'System Crash! Calling `exit()` terminates the entire Python script, killing the drone control process.'
          }
        ],
        quiz: {
          question: 'Which keyword is used to skip the rest of the current loop iteration and move to the next one?',
          options: ['break', 'continue', 'pass', 'return'],
          correctIndex: 1,
          explanation: 'The `continue` keyword skips the current iteration and proceeds to the next iteration of the loop.'
        }
      },
      {
        chapterNumber: 4,
        title: 'The Corrupted Database',
        narrative: 'The drones are flying, but they don\'t know where to go. The SQLite database containing customer addresses is throwing a `TypeError: string indices must be integers`. It turns out the address field is stored as a stringified JSON instead of a dictionary. You need to parse it back into a Python object.',
        conceptCard: {
          headline: 'Parsing JSON in Python',
          explanation: 'Use `json.loads(string_data)` from the `json` module to convert a JSON-formatted string into a Python dictionary.'
        },
        choiceOptions: [
          {
            id: 'c4_a',
            text: 'Use: `address_dict = json.loads(customer["address"])`',
            isCorrect: true,
            feedback: 'Perfect! The JSON string is parsed into a usable dictionary, and the drones receive their coordinates.'
          },
          {
            id: 'c4_b',
            text: 'Use: `address_dict = dict(customer["address"])`',
            isCorrect: false,
            feedback: 'TypeError! You cannot cast a raw string directly to a dictionary using `dict()`. It must be parsed.'
          }
        ],
        quiz: {
          question: 'Which module must you import to use `json.loads()`?',
          options: ['import dict', 'import json', 'import parse', 'import string'],
          correctIndex: 1,
          explanation: 'The built-in `json` module handles parsing and serializing JSON data.'
        }
      },
      {
        chapterNumber: 5,
        title: 'The Drone Swarm Finale',
        narrative: 'With coordinates loaded, the drones take off! But wait... they are all trying to deliver to the exact same house because they are reading from a global variable that gets overwritten by the last customer. You need to refactor the dispatch function to use local variables and accept the customer as an argument.',
        conceptCard: {
          headline: 'Variable Scope and Functions',
          explanation: 'Global variables can be modified by multiple parts of a program, leading to unexpected behavior. Pass data explicitly as arguments to functions to use local scope.'
        },
        choiceOptions: [
          {
            id: 'c5_a',
            text: 'Define: `def dispatch(customer): local_target = customer["loc"]; launch(local_target)`',
            isCorrect: true,
            feedback: 'Mission accomplished! Each drone receives its specific local target. The swarm disperses beautifully across the city.'
          },
          {
            id: 'c5_b',
            text: 'Add `global customer_loc` inside the loop to ensure they all share it.',
            isCorrect: false,
            feedback: 'Collision Alert! Forcing global scope means every drone reads the same location. They all crash into the same house!'
          }
        ],
        quiz: {
          question: 'Variables created inside a function are part of which scope?',
          options: ['Global scope', 'Universal scope', 'Local scope', 'Module scope'],
          correctIndex: 2,
          explanation: 'Variables defined inside a function exist in the local scope and are only accessible within that function.'
        }
      }
    ]
  },
  {
    id: 'story-negotiation-quest',
    title: 'The Startup Pitch: Master Negotiator',
    skillTopic: 'Negotiation & Business Pitching',
    category: 'Business & Entrepreneurship',
    difficulty: 'Intermediate',
    estimatedTime: '12 mins',
    xpReward: 200,
    badgeAward: 'Negotiation Titan 💼',
    synopsis: 'Navigate high-stakes venture capital meetings for your green-tech startup. Master BATNA, framing, anchoring, and win-win deal structuring.',
    chapters: [
      {
        chapterNumber: 1,
        title: 'The Valuation Anchor',
        narrative: 'You stand in the glass boardroom of Horizon Ventures. Lead Partner Victoria leans back: "We like your renewable energy barter tech, but we want 40% equity for a $500,000 seed investment." Your target dilution is no more than 20% for that valuation.',
        conceptCard: {
          headline: 'Anchoring & Counter-Framing',
          explanation: 'The initial offer sets an anchor. Instead of reacting emotionally, re-anchor with market data and frame value around mutual long-term upside.'
        },
        choiceOptions: [
          {
            id: 'c1_a',
            text: 'Acknowledge their valuation, present market comps, and counter with $500,000 for 18% equity plus milestone warrants.',
            isCorrect: true,
            feedback: 'Brilliant response! Victoria nods in respect. You reset the anchor firmly around fair market valuation while demonstrating strategic maturity.'
          },
          {
            id: 'c1_b',
            text: 'Immediately accept the 40% offer to lock in the cash before they change their minds.',
            isCorrect: false,
            feedback: 'Excessive dilution! Giving up 40% in seed stage severely jeopardizes future funding rounds and founder control.'
          }
        ],
        quiz: {
          question: 'What does BATNA stand for in negotiation strategy?',
          options: [
            'Best Alternative To a Negotiated Agreement',
            'Business Analysis and Trading Network Association',
            'Basic Agreement Terms and Negotiation Assets',
            'Bounded Authority Target Negotiation Allocation'
          ],
          correctIndex: 0,
          explanation: 'BATNA (Best Alternative To a Negotiated Agreement) represents your strongest backup option if current negotiations fall through.'
        }
      }
    ]
  }
];

// 1. GET /api/learn/platforms — List online courses with filters
fastify.get('/api/learn/platforms', async (req, reply) => {
  const { search, category, platform, level, isFree } = req.query || {};

  let filtered = [...MOCK_ONLINE_COURSES];

  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(c =>
      c.title.toLowerCase().includes(q) ||
      c.provider.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.skillsLearned.some(s => s.toLowerCase().includes(q))
    );
  }

  if (category && category !== 'All') {
    filtered = filtered.filter(c => c.category.toLowerCase() === category.toLowerCase());
  }

  if (platform && platform !== 'All') {
    filtered = filtered.filter(c => c.provider.toLowerCase() === platform.toLowerCase());
  }

  if (level && level !== 'All') {
    filtered = filtered.filter(c => c.level.toLowerCase().includes(level.toLowerCase()));
  }

  if (isFree === 'true') {
    filtered = filtered.filter(c => c.isFree);
  }

  return {
    courses: filtered,
    total: filtered.length,
    platforms: ['All', 'Coursera', 'Great Learning', 'HP LIFE', 'Udemy', 'edX', 'freeCodeCamp'],
    categories: ['All', 'Tech & Coding', 'Business & Entrepreneurship', 'Soft Skills & Leadership', 'Design & UX']
  };
});

// 2. POST /api/learn/platforms/bookmark — Toggle saved course
fastify.post('/api/learn/platforms/bookmark', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  const { courseId } = req.body || {};

  if (!courseId) {
    return reply.status(400).send({ error: 'courseId is required' });
  }

  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) {
    return reply.status(404).send({ error: 'User profile not found' });
  }

  const currentSaved = currentUser.savedCourses || [];
  const exists = currentSaved.includes(courseId);
  const updatedSaved = exists ? currentSaved.filter(id => id !== courseId) : [...currentSaved, courseId];

  await db.collection('users').updateOne(
    { _id: currentUser._id },
    { $set: { savedCourses: updatedSaved } }
  );

  return {
    success: true,
    savedCourses: updatedSaved,
    isBookmarked: !exists
  };
});

// 3. GET /api/learn/stories — List AI story modules & user progress
fastify.get('/api/learn/stories', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });

  const storyProgress = currentUser?.storyProgress || {
    xp: 0,
    completedModuleIds: [],
    badgesEarned: [],
    currentChapterState: {}
  };

  return {
    modules: PRESET_STORY_MODULES,
    userProgress: storyProgress
  };
});

// 4. POST /api/learn/stories/generate — AI Storyteller Chapter Generator / Decision Evaluator
fastify.post('/api/learn/stories/generate', { preHandler: verifyAuthToken }, async (req, reply) => {
  const db = getDb();
  const { moduleId, customTopic, chapterNumber = 1, choiceId, quizAnswerIndex } = req.body || {};

  const currentUser = await db.collection('users').findOne({ firebaseUid: req.user.firebaseUid });
  if (!currentUser) {
    return reply.status(404).send({ error: 'User profile not found' });
  }

  let storyProgress = currentUser.storyProgress || {
    xp: 0,
    completedModuleIds: [],
    badgesEarned: [],
    currentChapterState: {}
  };

  // If selecting or generating custom topic story
  let selectedModule = PRESET_STORY_MODULES.find(m => m.id === moduleId);

  if (!selectedModule && customTopic) {
    // Dynamically build a custom story adventure for the user's custom topic!
    selectedModule = {
      id: `custom-story-${Date.now()}`,
      title: `The ${customTopic} Pioneer`,
      skillTopic: customTopic,
      category: 'Custom AI Story',
      difficulty: 'Adaptive',
      estimatedTime: '10 mins',
      xpReward: 300,
      badgeAward: `${customTopic} Story Specialist 🌟`,
      synopsis: `An interactive AI-guided learning narrative exploring core principles of ${customTopic} through immersive scenarios and practical decision challenges.`,
      chapters: [
        {
          chapterNumber: 1,
          title: `First Steps in ${customTopic}`,
          narrative: `You are appointed as the lead specialist for a major international initiative requiring mastery of ${customTopic}. Your team faces an urgent obstacle that requires applying foundational concepts correctly right away.`,
          conceptCard: {
            headline: `Core Principle of ${customTopic}`,
            explanation: `Effective execution of ${customTopic} relies on breaking down complex requirements into clear, systematic stages, measuring feedback, and maintaining clear communication.`
          },
          choiceOptions: [
            {
              id: 'c1_a',
              text: `Apply systematic decomposition and structured problem solving to resolve the ${customTopic} challenge.`,
              isCorrect: true,
              feedback: `Excellent choice! Systematic problem solving isolates key bottlenecks immediately.`
            },
            {
              id: 'c1_b',
              text: `Attempt an unverified shortcut without validating core requirements.`,
              isCorrect: false,
              feedback: `Unverified shortcuts introduce unexpected edge-case errors. Always validate assumptions first.`
            }
          ],
          quiz: {
            question: `What is the most effective initial approach when solving a complex problem in ${customTopic}?`,
            options: [
              'Guessing without data',
              'Decomposing the problem into structured components',
              'Ignoring documentation',
              'Delaying action indefinitely'
            ],
            correctIndex: 1,
            explanation: `Decomposing problems into manageable components is the foundational strategy across technical and professional disciplines.`
          }
        }
      ]
    };
  }

  if (!selectedModule) {
    return reply.status(404).send({ error: 'Story module not found' });
  }

  const chapterIndex = (parseInt(chapterNumber) || 1) - 1;
  const currentChapter = selectedModule.chapters[chapterIndex] || selectedModule.chapters[0];

  // Process choice / quiz feedback if provided
  let choiceFeedback = null;
  let quizFeedback = null;
  let earnedXp = 0;
  let newBadge = null;

  if (choiceId) {
    const selectedChoice = currentChapter.choiceOptions.find(c => c.id === choiceId);
    if (selectedChoice) {
      choiceFeedback = {
        isCorrect: selectedChoice.isCorrect,
        feedback: selectedChoice.feedback
      };
      if (selectedChoice.isCorrect) earnedXp += 50;
    }
  }

  if (typeof quizAnswerIndex === 'number') {
    const isQuizCorrect = quizAnswerIndex === currentChapter.quiz.correctIndex;
    quizFeedback = {
      isCorrect: isQuizCorrect,
      explanation: currentChapter.quiz.explanation
    };
    if (isQuizCorrect) earnedXp += 100;
  }

  // Check if module completed
  const isFinalChapter = chapterIndex >= selectedModule.chapters.length - 1;
  if (isFinalChapter && (choiceFeedback?.isCorrect || quizFeedback?.isCorrect)) {
    if (!storyProgress.completedModuleIds.includes(selectedModule.id)) {
      storyProgress.completedModuleIds.push(selectedModule.id);
      earnedXp += selectedModule.xpReward;
      if (selectedModule.badgeAward && !storyProgress.badgesEarned.includes(selectedModule.badgeAward)) {
        storyProgress.badgesEarned.push(selectedModule.badgeAward);
        newBadge = selectedModule.badgeAward;
      }
    }
  }

  storyProgress.xp = (storyProgress.xp || 0) + earnedXp;

  // Persist updated progress in MongoDB
  await db.collection('users').updateOne(
    { _id: currentUser._id },
    { $set: { storyProgress } }
  );

  return {
    module: selectedModule,
    chapter: currentChapter,
    totalChapters: selectedModule.chapters.length,
    choiceFeedback,
    quizFeedback,
    earnedXp,
    newBadge,
    userProgress: storyProgress
  };
});

/**
 * Dynamic AI Skill Valuation API Endpoints
 */
fastify.get('/api/valuation/evaluate', async (request, reply) => {
  const { title, category, rating, trades, badge, emailVerified } = request.query || {};

  if (!title) {
    return reply.status(400).send({ error: 'title parameter is required' });
  }

  const db = getDb();
  const evaluation = await evaluateSkillValuation({
    title,
    category: category || 'general',
    providerStats: {
      publicAvgRating: parseFloat(rating) || 4.5,
      totalCompletedTrades: parseInt(trades) || 0,
      badge: badge || null,
      emailVerified: emailVerified === 'true'
    },
    db
  });

  return evaluation;
});

fastify.post('/api/valuation/compare', async (request, reply) => {
  const { skillA, providerA, skillB, providerB } = request.body || {};

  if (!skillA || !skillA.title || !skillB || !skillB.title) {
    return reply.status(400).send({ error: 'Both skillA.title and skillB.title are required' });
  }

  const db = getDb();
  const comparison = await calculateFairExchangeRatio({
    skillA,
    providerA: providerA || {},
    skillB,
    providerB: providerB || {},
    db
  });

  return comparison;
});

/**
 * Quantum-Inspired Skill Entanglement & Trade Bundle Recommendation API
 */
fastify.post('/api/entanglement/recommend', async (request, reply) => {
  const { userA, userB } = request.body || {};

  if (!userA || !userA.skillsOffered || !userB || !userB.skillsOffered) {
    return reply.status(400).send({ error: 'Both userA and userB with skillsOffered arrays are required' });
  }

  const db = getDb();
  const bundles = await findOptimalEntangledBundles({ userA, userB, db });
  return {
    totalBundlesFound: bundles.length,
    topEntangledBundle: bundles.length > 0 ? bundles[0] : null,
    recommendedBundles: bundles
  };
});

/**
 * Unified Master Multi-Objective Trade Global Optimization API
 */
fastify.post('/api/master-optimizer/recommend', async (request, reply) => {
  const { currentUser, allUsers } = request.body || {};

  if (!currentUser || !Array.isArray(allUsers)) {
    return reply.status(400).send({ error: 'currentUser and allUsers array are required' });
  }

  const db = getDb();
  const globalOptimizedTrades = await findGlobalOptimalTrades(currentUser, allUsers, db);
  return {
    totalOptimalTradesFound: globalOptimizedTrades.length,
    topParetoTrade: globalOptimizedTrades.length > 0 ? globalOptimizedTrades[0] : null,
    optimizedRecommendations: globalOptimizedTrades
  };
});

// Start Server
// ============================================================
// LEARN PATHWAYS — Online Platform Courses Hub + AI Story Tutor
// ============================================================

// GET /api/learn/platforms — Returns filtered list of curated online courses
fastify.get('/api/learn/platforms', { preHandler: verifyAuthToken }, async (request, reply) => {
  const { search = '', category = 'All', platform = 'All', isFree = '' } = request.query || {};

  let courses = [...MOCK_ONLINE_COURSES];

  if (search.trim()) {
    const q = search.toLowerCase();
    courses = courses.filter(c =>
      c.title.toLowerCase().includes(q) ||
      c.provider.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q) ||
      (c.skillsLearned || []).some(s => s.toLowerCase().includes(q)) ||
      (c.partnerUniversity || '').toLowerCase().includes(q)
    );
  }
  if (category && category !== 'All') {
    courses = courses.filter(c => c.category === category);
  }
  if (platform && platform !== 'All') {
    courses = courses.filter(c => c.provider === platform);
  }
  if (isFree === 'true') {
    courses = courses.filter(c => c.isFree === true);
  }

  const allCategories = ['All', ...new Set(MOCK_ONLINE_COURSES.map(c => c.category))];
  const allPlatforms = ['All', ...new Set(MOCK_ONLINE_COURSES.map(c => c.provider))];

  return {
    courses,
    total: courses.length,
    categories: allCategories,
    platforms: allPlatforms
  };
});

// POST /api/learn/platforms/bookmark — Toggle bookmark a course for current user
fastify.post('/api/learn/platforms/bookmark', { preHandler: verifyAuthToken }, async (request, reply) => {
  const db = getDb();
  const { courseId } = request.body || {};
  if (!courseId) return reply.status(400).send({ error: 'courseId is required' });

  const user = await db.collection('users').findOne({ firebaseUid: request.user.firebaseUid });
  if (!user) return reply.status(404).send({ error: 'User not found' });

  const savedCourses = user.savedCourses || [];
  const isBookmarked = savedCourses.includes(courseId);
  const newSavedCourses = isBookmarked
    ? savedCourses.filter(id => id !== courseId)
    : [...savedCourses, courseId];

  await db.collection('users').updateOne(
    { firebaseUid: request.user.firebaseUid },
    { $set: { savedCourses: newSavedCourses } }
  );

  return { isBookmarked: !isBookmarked, savedCourses: newSavedCourses };
});

// ============================================================
// AI STORY TUTOR — Modules + Generation + XP + Badges
// ============================================================

// Built-in story module catalog (used when user has no custom topic)
const STORY_MODULES = [
  {
    id: 'mod-gen-ai',
    title: 'Generative AI Fundamentals',
    category: 'Tech & Coding',
    icon: '🤖',
    tagline: 'A future AI engineer navigating an algorithmic world',
    description: 'Journey through the age of artificial intelligence. Make decisions, solve problems, and master GenAI concepts through an interactive sci-fi narrative.',
    skillsLearned: ['Prompt Engineering', 'LLM Concepts', 'AI Ethics', 'Neural Networks'],
    totalChapters: 4,
    xpReward: 150,
    badgeOnComplete: 'AI Pioneer 🤖'
  },
  {
    id: 'mod-finance',
    title: 'Financial Literacy Quest',
    category: 'Finance',
    icon: '💰',
    tagline: 'From broke student to savvy investor',
    description: 'Follow Riya, a college student who inherits a small sum and must make smart financial decisions. Learn budgeting, investing, and wealth-building principles.',
    skillsLearned: ['Budgeting', 'Stock Investing', 'Compound Interest', 'Emergency Funds'],
    totalChapters: 4,
    xpReward: 120,
    badgeOnComplete: 'Finance Wizard 💰'
  },
  {
    id: 'mod-startup',
    title: 'The Startup Founder Journey',
    category: 'Business',
    icon: '🚀',
    tagline: 'Build your dream startup from a garage idea',
    description: 'You are a first-time founder with a big idea. Navigate investor pitches, product-market fit challenges, hiring decisions, and scaling pivots in this business epic.',
    skillsLearned: ['Business Modeling', 'MVP Development', 'Fundraising', 'Team Building'],
    totalChapters: 4,
    xpReward: 130,
    badgeOnComplete: 'Startup Founder 🚀'
  },
  {
    id: 'mod-cybersec',
    title: 'Cybersecurity: The Digital Heist',
    category: 'Tech & Coding',
    icon: '🛡️',
    tagline: 'A white-hat hacker vs. a shadowy threat actor',
    description: 'You are a security analyst uncovering a sophisticated cyberattack. Learn real-world cybersecurity concepts while making high-stakes decisions to protect critical infrastructure.',
    skillsLearned: ['Threat Analysis', 'Network Security', 'Phishing Prevention', 'Incident Response'],
    totalChapters: 4,
    xpReward: 140,
    badgeOnComplete: 'Cyber Guardian 🛡️'
  }
];

// GET /api/learn/stories — Returns module list and user's current progress
fastify.get('/api/learn/stories', { preHandler: verifyAuthToken }, async (request, reply) => {
  const db = getDb();
  const user = await db.collection('users').findOne({ firebaseUid: request.user.firebaseUid });
  if (!user) return reply.status(404).send({ error: 'User not found' });

  const storyProgress = user.storyProgress || { xp: 0, completedModuleIds: [], badgesEarned: [] };

  return {
    modules: STORY_MODULES,
    userProgress: storyProgress
  };
});

// POST /api/learn/stories/generate — Generate AI story chapter with quiz + choice + XP
fastify.post('/api/learn/stories/generate', { preHandler: verifyAuthToken }, async (request, reply) => {
  const db = getDb();
  const { moduleId, customTopic, chapterNumber = 1, choiceId, quizAnswerIndex } = request.body || {};

  const user = await db.collection('users').findOne({ firebaseUid: request.user.firebaseUid });
  if (!user) return reply.status(404).send({ error: 'User not found' });

  // Resolve module or build a dynamic one from customTopic
  let module = STORY_MODULES.find(m => m.id === moduleId);
  if (!module && customTopic) {
    module = {
      id: `custom-${Date.now()}`,
      title: customTopic,
      category: 'Custom Quest',
      icon: '✨',
      tagline: `An AI-powered learning adventure about ${customTopic}`,
      description: `An AI-generated immersive learning quest covering the key concepts, real-world applications, and decision challenges of ${customTopic}.`,
      skillsLearned: [customTopic, 'Critical Thinking', 'Problem Solving', 'Applied Knowledge'],
      totalChapters: 4,
      xpReward: 120,
      badgeOnComplete: `${customTopic} Expert ✨`
    };
  }

  if (!module) {
    return reply.status(400).send({ error: 'Invalid moduleId or customTopic required' });
  }

  // ---- Generate chapter content deterministically based on topic + chapter ----
  const topic = module.title;
  const skills = module.skillsLearned || [];

  const chapterTemplates = [
    {
      title: `Chapter 1: The Beginning — Introduction to ${topic}`,
      narrative: `You step into a world where ${topic} is the key to everything. Your mentor, an expert in ${skills[0] || topic}, hands you your first challenge. "Before you can master anything," they say, "you must understand the foundations." The path ahead is unclear, but your curiosity drives you forward. You notice two routes on the map — one familiar, one completely unknown.`,
      choices: [
        { id: 'c1a', text: `Study the basics of ${skills[0] || topic} thoroughly before acting`, isCorrect: true, feedback: `✅ Excellent strategic thinking! Understanding the foundation of ${skills[0] || topic} first sets you up for long-term success. You gain +15 XP for being methodical.` },
        { id: 'c1b', text: `Jump straight in and learn by trial and error`, isCorrect: false, feedback: `❌ Bold, but risky! While learning by doing has its place, skipping fundamentals in ${topic} often leads to costly mistakes. You can still recover, but take a moment to plan.` }
      ],
      quiz: {
        question: `Which of the following best describes the core principle of ${skills[0] || topic}?`,
        options: [
          `Applying ${skills[0] || topic} to solve real-world problems through structured thinking`,
          `Memorizing facts about ${topic} without understanding the "why"`,
          `Avoiding ${skills[1] || 'complex challenges'} by delegating all decisions`,
          `Using only traditional methods without exploring modern approaches`
        ],
        correctIndex: 0,
        explanation: `${skills[0] || topic} is fundamentally about structured problem solving and real-world application — not rote memorization. This insight will power your entire journey.`
      }
    },
    {
      title: `Chapter 2: The Challenge — Applying ${skills[1] || topic} in Practice`,
      narrative: `You have survived the first test, but your mentor raises the stakes. A real crisis unfolds — a team depending on you needs someone who can apply ${skills[1] || topic} under pressure. Data floods your screen. Deadlines loom. You must choose your approach carefully — the wrong move could set the project back by weeks.`,
      choices: [
        { id: 'c2a', text: `Use ${skills[1] || topic} frameworks to break the problem into smaller parts`, isCorrect: true, feedback: `✅ Brilliant! Breaking down complex problems using ${skills[1] || topic} principles is a hallmark of expert practitioners. The team breathes a sigh of relief. +20 XP.` },
        { id: 'c2b', text: `Make a quick decision based on instinct alone`, isCorrect: false, feedback: `⚠️ Instinct is valuable, but for technical decisions in ${topic}, structured analysis prevents major errors. Your team trusts you — let the framework guide you.` }
      ],
      quiz: {
        question: `In the context of ${topic}, what is the most effective way to handle complexity?`,
        options: [
          `Ignore complexity and focus only on simple cases`,
          `Decompose the problem into manageable components and solve each systematically`,
          `Wait for someone more experienced to make all decisions`,
          `Apply a single universal solution to every situation`
        ],
        correctIndex: 1,
        explanation: `Decomposition is a universal problem-solving strategy in ${topic}. By breaking complexity into smaller, manageable parts, you can apply targeted solutions and maintain quality.`
      }
    },
    {
      title: `Chapter 3: The Turning Point — ${skills[2] || 'Advanced Mastery'} Unlocked`,
      narrative: `Everything changes in Chapter 3. You've been offered a seat at the table with industry leaders who use ${skills[2] || topic} at the highest level. But first, they give you a litmus test — a scenario that requires deep understanding of both theory and real-world tradeoffs. Your choices here could define your career.`,
      choices: [
        { id: 'c3a', text: `Demonstrate mastery of ${skills[2] || topic} with confidence and data-backed reasoning`, isCorrect: true, feedback: `✅ Outstanding! Leading with evidence and expertise in ${skills[2] || topic} earns you instant credibility. The room is impressed. +25 XP unlocked!` },
        { id: 'c3b', text: `Defer all decisions to the senior leaders to avoid risk`, isCorrect: false, feedback: `⚠️ Deference has its place, but in this moment, the leaders are testing your readiness. Applying your ${topic} knowledge here was the right move — don't undersell yourself.` }
      ],
      quiz: {
        question: `What distinguishes an expert in ${topic} from a beginner?`,
        options: [
          `Experts simply have more years of experience`,
          `Experts can apply ${skills[2] || 'advanced concepts'} to novel situations with confidence and adaptability`,
          `Experts always follow rules without deviation`,
          `Experts never make mistakes`
        ],
        correctIndex: 1,
        explanation: `True expertise in ${topic} isn't just experience — it's the ability to adapt ${skills[2] || 'advanced principles'} to new, unfamiliar situations. That's the skill that defines mastery.`
      }
    },
    {
      title: `Chapter 4: The Finale — Your ${topic} Legacy`,
      narrative: `The final chapter. You stand at the summit of your ${topic} journey. Looking back, you've applied ${skills.slice(0, 3).join(', ')} to overcome every obstacle thrown at you. Now you face the ultimate test — presenting your complete project to a global audience. Your decisions in this moment will define your legacy as a ${topic} practitioner.`,
      choices: [
        { id: 'c4a', text: `Share your full journey transparently, including the failures and lessons learned`, isCorrect: true, feedback: `✅ PERFECT! Authenticity and growth mindset define the most respected practitioners in ${topic}. The audience gives you a standing ovation. Full ${module.xpReward} XP awarded! 🏆` },
        { id: 'c4b', text: `Only showcase the successes to appear polished and professional`, isCorrect: false, feedback: `⚠️ While showcasing wins matters, hiding the learning journey misses an opportunity for genuine connection and trust — the true currency in ${topic} communities.` }
      ],
      quiz: {
        question: `Which skill best summarizes the highest level of ${topic} mastery?`,
        options: [
          `Perfectly executing a predefined script without deviation`,
          `Continuous learning, adapting, and sharing knowledge with the broader community`,
          `Completing one large project and calling it done`,
          `Knowing only the theory without practical application`
        ],
        correctIndex: 1,
        explanation: `The highest form of ${topic} mastery is a cycle: learn, apply, fail, grow, and teach. This perpetual loop is what separates the truly great from the merely competent.`
      }
    }
  ];

  const chapterIdx = Math.min(chapterNumber - 1, chapterTemplates.length - 1);
  const chapter = chapterTemplates[chapterIdx];

  // --- Handle Choice Feedback ---
  let choiceFeedback = null;
  let xpEarned = 0;
  if (choiceId) {
    const chosen = chapter.choices.find(c => c.id === choiceId);
    if (chosen) {
      choiceFeedback = { isCorrect: chosen.isCorrect, feedback: chosen.feedback };
      if (chosen.isCorrect) xpEarned += 15 + (chapterIdx * 5);
    }
  }

  // --- Handle Quiz Answer ---
  let quizFeedback = null;
  if (quizAnswerIndex !== undefined && quizAnswerIndex !== null) {
    const isCorrect = quizAnswerIndex === chapter.quiz.correctIndex;
    quizFeedback = {
      isCorrect,
      correctIndex: chapter.quiz.correctIndex,
      explanation: chapter.quiz.explanation
    };
    if (isCorrect) xpEarned += 20 + (chapterIdx * 5);
  }

  // --- Update user XP and check for badge on module completion ---
  let newBadge = null;
  const storyProgress = user.storyProgress || { xp: 0, completedModuleIds: [], badgesEarned: [] };
  const newXp = (storyProgress.xp || 0) + xpEarned;
  let completedModuleIds = storyProgress.completedModuleIds || [];
  let badgesEarned = storyProgress.badgesEarned || [];

  // Award badge if final chapter completed with correct answer
  const isFinalChapter = chapterNumber >= 4;
  const justCompletedModule = isFinalChapter && (choiceFeedback?.isCorrect || quizFeedback?.isCorrect);
  if (justCompletedModule && !completedModuleIds.includes(module.id)) {
    completedModuleIds = [...completedModuleIds, module.id];
    badgesEarned = [...badgesEarned, module.badgeOnComplete];
    newBadge = module.badgeOnComplete;
    xpEarned += module.xpReward; // Bonus XP for completion
  }

  const updatedProgress = { xp: newXp, completedModuleIds, badgesEarned };
  await db.collection('users').updateOne(
    { firebaseUid: request.user.firebaseUid },
    { $set: { storyProgress: updatedProgress } }
  );

  return {
    module,
    chapter: {
      number: chapterNumber,
      title: chapter.title,
      narrative: chapter.narrative,
      choices: chapter.choices.map(c => ({ id: c.id, text: c.text })),
      quiz: { question: chapter.quiz.question, options: chapter.quiz.options }
    },
    choiceFeedback,
    quizFeedback,
    xpEarned,
    newBadge,
    isModuleComplete: justCompletedModule,
    userProgress: updatedProgress
  };
});

async function start() {
  await connectDb();

  try {
    await fastify.listen({ port: PORT, host: '0.0.0.0' });
    console.log(`[Bartexova Fastify Server] Running on port ${PORT} (http://localhost:${PORT})`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

start();
