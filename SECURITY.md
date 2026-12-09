# Security Policy — Bartexova

## Security Mechanisms Implemented
- **Token Verification:** Protected Fastify routes use `verifyAuthToken` (`backend/authMiddleware.js`) to validate Firebase Bearer ID tokens.
- **Input Validation:** `backend/schemas.js` uses Zod to validate user profiles, skills, and updates, and blocks known disposable email domains (`DISPOSABLE_DOMAINS`).
- **Secret Management:** Credentials (`MONGODB_URI`, `FIREBASE_SERVICE_ACCOUNT_KEY`, `SMTP_PASS`, `RESEND_API_KEY`, `BREVO_API_KEY`, `SENDGRID_API_KEY`) are loaded via `dotenv` from environment variables.

## Known Security Limitations
- **Rate Limiting:** `@fastify/rate-limit` is not currently configured on Fastify routes.
- **Standalone Mock Config:** `backend/server.js` provides fallback mock Firebase client values for local standalone execution; production deployments must supply real credentials.

## Reporting a Vulnerability
Please report security issues responsibly via GitHub Issues or by contacting the repository maintainer (`hello.theoriongd@gmail.com`, as listed in `docs/RELEASE.md` and `docs/PRIVACY_POLICY.md`). Do not publicly disclose unpatched vulnerabilities.
