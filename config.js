// GET  /api/config  -> { launchAt, inviteUrl }   (public, everyone can read)
// POST /api/config  -> admin only; body { password, action: "check" } or { password, launchAt, inviteUrl }
// The password is checked here on the server against the ADMIN_PASSWORD environment variable.

const crypto = require('crypto');

const KEY = 'global-era-countdown';
const DEFAULTS = { launchAt: '2026-12-28T17:00:00Z', inviteUrl: '' };

function storage() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

async function redis(command) {
  const s = storage();
  if (!s) throw new Error('storage_not_configured');
  const r = await fetch(s.url, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + s.token, 'Content-Type': 'application/json' },
    body: JSON.stringify(command)
  });
  if (!r.ok) throw new Error('storage_error_' + r.status);
  const j = await r.json();
  if (j.error) throw new Error('storage_error');
  return j.result;
}

function clean(input) {
  const out = { launchAt: DEFAULTS.launchAt, inviteUrl: '' };
  if (input && typeof input.launchAt === 'string') {
    const d = new Date(input.launchAt);
    if (!isNaN(d.getTime())) out.launchAt = d.toISOString();
  }
  if (input && typeof input.inviteUrl === 'string' && /^https:\/\//i.test(input.inviteUrl.trim())) {
    out.inviteUrl = input.inviteUrl.trim().slice(0, 500);
  }
  return out;
}

function samePassword(given, expected) {
  const a = crypto.createHash('sha256').update(String(given)).digest();
  const b = crypto.createHash('sha256').update(String(expected)).digest();
  return crypto.timingSafeEqual(a, b);
}

function readBody(req) {
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }
  return body && typeof body === 'object' ? body : {};
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    let cfg = DEFAULTS;
    try {
      const raw = await redis(['GET', KEY]);
      if (raw) cfg = clean(JSON.parse(raw));
    } catch (e) {
      cfg = DEFAULTS;
    }
    return res.status(200).json(cfg);
  }

  if (req.method === 'POST') {
    const expected = process.env.ADMIN_PASSWORD;
    if (!expected) return res.status(500).json({ error: 'password_not_configured' });

    const body = readBody(req);
    if (typeof body.password !== 'string' || !samePassword(body.password, expected)) {
      await new Promise(function (r) { setTimeout(r, 700); });
      return res.status(401).json({ error: 'wrong_password' });
    }
    if (body.action === 'check') return res.status(200).json({ ok: true });

    const d = new Date(body.launchAt);
    if (typeof body.launchAt !== 'string' || isNaN(d.getTime())) {
      return res.status(400).json({ error: 'invalid_date' });
    }
    const invite = typeof body.inviteUrl === 'string' ? body.inviteUrl.trim() : '';
    if (invite && !/^https:\/\//i.test(invite)) {
      return res.status(400).json({ error: 'invalid_invite' });
    }
    const next = clean({ launchAt: d.toISOString(), inviteUrl: invite });
    try {
      await redis(['SET', KEY, JSON.stringify(next)]);
    } catch (e) {
      return res.status(500).json({ error: 'storage_unavailable' });
    }
    return res.status(200).json(next);
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'method_not_allowed' });
};
