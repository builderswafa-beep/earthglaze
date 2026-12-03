import crypto from 'crypto';
import { NextResponse } from 'next/server';

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function getSecret() {
  return (
    process.env.ADMIN_AUTH_SECRET ||
    process.env.AUTH_SECRET ||
    'eg-admin-hmac-secret-2026-earthglaze-skincare'
  );
}

export function getAdminEmail() {
  return (process.env.ADMIN_EMAIL || 'admin@earthglaze.in').trim().toLowerCase();
}

function getAdminPassword() {
  return process.env.ADMIN_PASSWORD || 'EarthGlaze@2026';
}

function safeEqualString(a, b) {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyAdminCredentials(email, password) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const rawPassword = typeof password === 'string' ? password : '';
  if (!cleanEmail || !rawPassword) {
    return false;
  }
  return (
    safeEqualString(cleanEmail, getAdminEmail()) &&
    safeEqualString(rawPassword, getAdminPassword())
  );
}

function signPayload(encodedPayload) {
  return crypto
    .createHmac('sha256', getSecret())
    .update(encodedPayload)
    .digest('base64url');
}

export function createAdminToken(email) {
  const payload = {
    sub: 1,
    email: (email || getAdminEmail()).trim().toLowerCase(),
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

export function verifyAdminToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = signPayload(encoded);
  if (!safeEqualString(sig, expectedSig)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload || payload.role !== 'admin') return null;
    if (typeof payload.exp !== 'number' || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function requireAdminRequest(request) {
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  const payload = verifyAdminToken(token);

  if (!payload) {
    return {
      authorized: false,
      response: NextResponse.json(
        { success: false, message: 'Unauthorized. Administrator authentication required.' },
        { status: 401 }
      ),
    };
  }

  return { authorized: true, payload };
}
