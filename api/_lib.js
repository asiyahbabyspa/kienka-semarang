import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { head, put } from '@vercel/blob';

export const CONFIG_BLOB_PATH = 'kienka-config.json';
export const ANALYTICS_BLOB_PATH = 'kienka-analytics.json';
const SESSION_COOKIE = 'kienka_admin_session';
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

export function getEnvSecret() {
  return process.env.ADMIN_SESSION_SECRET || 'kienka-dev-fallback-secret-change-in-vercel';
}

export function getAdminPassword() {
  return process.env.ADMIN_PASSWORD || '';
}

function sha256Buf(str) {
  return crypto.createHash('sha256').update(String(str)).digest();
}

export function timingSafeCompare(a, b) {
  return crypto.timingSafeEqual(sha256Buf(a), sha256Buf(b));
}

function signPayload(payloadB64) {
  return crypto
    .createHmac('sha256', getEnvSecret())
    .update(payloadB64)
    .digest('base64url');
}

export function createSessionToken() {
  const payload = {
    role: 'admin',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function parseCookies(req) {
  const raw = req.headers?.cookie || '';
  const out = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

export function verifyAdmin(req) {
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE];
  if (!token || !token.includes('.')) return false;
  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) return false;
  const expected = signPayload(payloadB64);
  if (!timingSafeCompare(sig, expected)) return false;
  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (payload.role !== 'admin') return false;
    if (typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function setSessionCookieHeader(res, token) {
  const isHttps = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_TTL_SEC}`,
  ];
  if (isHttps) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookieHeader(res) {
  const isHttps = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
  const parts = [
    `${SESSION_COOKIE}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isHttps) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export async function readBodyJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body);
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

export async function loadDefaultConfig() {
  const filePath = path.join(process.cwd(), 'data', 'default-config.json');
  const raw = await fs.readFile(filePath, 'utf8');
  return JSON.parse(raw);
}

export async function readBlobJson(pathname, fallbackFn) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return fallbackFn();
  }
  try {
    const meta = await head(pathname);
    if (!meta || !meta.url) return fallbackFn();
    const bust = meta.uploadedAt ? new Date(meta.uploadedAt).getTime() : Date.now();
    const resp = await fetch(`${meta.url}?v=${bust}`, { cache: 'no-store' });
    if (!resp.ok) return fallbackFn();
    return await resp.json();
  } catch {
    return fallbackFn();
  }
}

export async function writeBlobJson(pathname, data) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error('Penyimpanan Vercel Blob (BLOB_READ_WRITE_TOKEN) belum aktif.');
  }
  return await put(pathname, JSON.stringify(data, null, 2), {
    access: 'public',
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: 'application/json; charset=utf-8',
    cacheControlMaxAge: 60,
  });
}

// Strict JB Raya / Kienka Semarang Guardrails
const FORBIDDEN_RULES = [
  { label: 'Shopee', regex: /\bshopee\b/i },
  { label: 'Tokopedia', regex: /\btokopedia\b/i },
  { label: 'TikTok Shop', regex: /\btiktok\s*shop\b/i },
  { label: 'Lazada', regex: /\blazada\b/i },
  { label: 'Blibli', regex: /\bblibli\b/i },
  { label: 'Bukalapak', regex: /\bbukalapak\b/i },
  { label: 'WARNALokal', regex: /warnalokal/i },
  { label: 'EOS', regex: /\beos\b/i },
  { label: '21 Desember / 21 Des', regex: /\b21\s*des(ember)?\b/i },
];

export function checkGuardrails(config) {
  const violations = [];
  function walk(node, fieldPath) {
    if (typeof node === 'string') {
      // Skip image/data URLs so random hashes don't trigger false positives
      if (/^(https?:\/\/|data:|\.?\/assets\/)/i.test(node.trim())) {
        // Still forbid marketplace URLs
        for (const r of FORBIDDEN_RULES.slice(0, 6)) {
          if (r.regex.test(node)) {
            violations.push({ term: r.label, field: fieldPath });
          }
        }
        return;
      }
      for (const r of FORBIDDEN_RULES) {
        if (r.regex.test(node)) {
          violations.push({ term: r.label, field: fieldPath });
        }
      }
    } else if (Array.isArray(node)) {
      node.forEach((item, idx) => walk(item, `${fieldPath}[${idx}]`));
    } else if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) {
        walk(v, fieldPath ? `${fieldPath}.${k}` : k);
      }
    }
  }
  walk(config, '');
  return { ok: violations.length === 0, violations };
}

export function getWibDateKey(date = new Date()) {
  const wibMs = date.getTime() + 7 * 60 * 60 * 1000;
  return new Date(wibMs).toISOString().slice(0, 10);
}
