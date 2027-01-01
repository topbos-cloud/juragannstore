import crypto from "crypto";

const ALLOWED_STATUS_CLASSES = new Set(["is-warning", "is-info", "is-success", "is-danger"]);
const DEFAULT_SUPABASE_URL = "https://tuwklipuzpzeritqfeqd.supabase.co";
const DEFAULT_PROJECT_REF = "tuwklipuzpzeritqfeqd";

function statusClassFromText(status) {
  const s = String(status || "").toLowerCase();
  if (s.includes("selesai") || s.includes("berhasil") || s.includes("terkirim") || s.includes("cair")) {
    return "is-success";
  }
  if (s.includes("verifikasi") || s.includes("konfirmasi") || s.includes("proses")) {
    return "is-info";
  }
  if (s.includes("gagal") || s.includes("tolak") || s.includes("batal")) {
    return "is-danger";
  }
  return "is-warning";
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getJwtRef(token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    return payload && payload.ref ? String(payload.ref) : null;
  } catch (_) {
    return null;
  }
}

const ADMIN_FAIL_WINDOW_MS = 5 * 60 * 1000;
const ADMIN_FAIL_MAX = 8;
const adminFailBuckets = new Map();

function getClientIp(req) {
  const fwd = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return fwd || req.socket?.remoteAddress || "unknown";
}

function isAdminBlocked(ip) {
  const entry = adminFailBuckets.get(ip);
  if (!entry) return false;
  if (Date.now() > entry.resetAt) {
    adminFailBuckets.delete(ip);
    return false;
  }
  return entry.count >= ADMIN_FAIL_MAX;
}

function recordAdminFail(ip) {
  const now = Date.now();
  const entry = adminFailBuckets.get(ip);
  if (!entry || now > entry.resetAt) {
    adminFailBuckets.set(ip, { count: 1, resetAt: now + ADMIN_FAIL_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", process.env.ALLOWED_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Admin-Password");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const clientIp = getClientIp(req);
  if (isAdminBlocked(clientIp)) {
    return res.status(429).json({ ok: false, error: "Terlalu banyak percobaan gagal. Coba lagi dalam 5 menit." });
  }

  const adminPassword = String(process.env.ADMIN_PASSWORD || "").trim();
  const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

  // Kunci ke proyek utama (sama dengan js/config.js) agar tidak tertimpa
  // oleh SUPABASE_URL lama dari integrasi Vercel.
  // Jika suatu saat pindah proyek, atur JURAGAN_SUPABASE_URL di Vercel.
  const rawSupabaseUrl = String(process.env.JURAGAN_SUPABASE_URL || DEFAULT_SUPABASE_URL).trim();
  let supabaseUrl = DEFAULT_SUPABASE_URL;
  let supabaseHost = `${DEFAULT_PROJECT_REF}.supabase.co`;
  let expectedRef = DEFAULT_PROJECT_REF;
  try {
    const parsed = new URL(rawSupabaseUrl);
    supabaseUrl = parsed.origin;
    supabaseHost = parsed.host;
    expectedRef = parsed.hostname.split(".")[0] || DEFAULT_PROJECT_REF;
  } catch (_) {
    supabaseUrl = DEFAULT_SUPABASE_URL;
  }

  if (!adminPassword || !serviceRoleKey) {
    return res.status(500).json({
      ok: false,
      error: "ADMIN_PASSWORD atau SUPABASE_SERVICE_ROLE_KEY belum diatur di Vercel Environment Variables."
    });
  }

  const suppliedPassword = String(req.headers["x-admin-password"] || "").trim();
  if (!safeEqual(suppliedPassword, adminPassword)) {
    recordAdminFail(clientIp);
    return res.status(401).json({ ok: false, error: "Password admin salah." });
  }
  adminFailBuckets.delete(clientIp);

  const keyRef = getJwtRef(serviceRoleKey);
  if (keyRef && keyRef !== expectedRef) {
    return res.status(500).json({
      ok: false,
      error: `SUPABASE_SERVICE_ROLE_KEY berasal dari proyek '${keyRef}', padahal website memakai proyek '${expectedRef}'. Salin service_role key dari proyek '${expectedRef}' lalu Redeploy Vercel.`
    });
  }

  const sbHeaders = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json"
  };

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const action = body.action || "list";

    if (action === "list") {
      const limit = Math.min(Math.max(Number(body.limit) || 100, 1), 200);
      const url = `${supabaseUrl}/rest/v1/transactions?select=*&order=created_at.desc&limit=${limit}`;
      const sbRes = await fetch(url, { headers: sbHeaders });
      const data = await sbRes.json();

      if (!sbRes.ok) {
        const msg = (data && data.message) || "Gagal mengambil data transaksi dari Supabase.";
        const code = (data && data.code) ? `, code: ${data.code}` : "";
        return res.status(sbRes.status).json({
          ok: false,
          error: `${msg} (host: ${supabaseHost}${code})`
        });
      }

      return res.status(200).json({ ok: true, transactions: Array.isArray(data) ? data : [] });
    }

    if (action === "update") {
      const invoice = String(body.invoice || "").trim();
      if (!invoice) {
        return res.status(400).json({ ok: false, error: "Nomor invoice wajib diisi." });
      }

      const patch = {};
      if (body.status !== undefined) {
        const cleanStatus = String(body.status).trim();
        if (!cleanStatus) {
          return res.status(400).json({ ok: false, error: "Status tidak boleh kosong." });
        }
        patch.status = cleanStatus;
        patch.status_class = ALLOWED_STATUS_CLASSES.has(body.status_class)
          ? body.status_class
          : statusClassFromText(cleanStatus);
      }
      if (body.player_id !== undefined) patch.player_id = String(body.player_id).trim();
      if (body.phone !== undefined) patch.phone = String(body.phone).trim();
      if (body.proof_url !== undefined) patch.proof_url = String(body.proof_url).trim();

      if (Object.keys(patch).length === 0) {
        return res.status(400).json({ ok: false, error: "Tidak ada data yang diubah." });
      }

      const url = `${supabaseUrl}/rest/v1/transactions?invoice=eq.${encodeURIComponent(invoice)}`;
      const sbRes = await fetch(url, {
        method: "PATCH",
        headers: { ...sbHeaders, Prefer: "return=representation" },
        body: JSON.stringify(patch)
      });
      const data = await sbRes.json();

      if (!sbRes.ok) {
        const msg = (data && data.message) || "Gagal memperbarui transaksi di Supabase.";
        const code = (data && data.code) ? `, code: ${data.code}` : "";
        return res.status(sbRes.status).json({
          ok: false,
          error: `${msg} (host: ${supabaseHost}${code})`
        });
      }

      if (!Array.isArray(data) || data.length === 0) {
        return res.status(404).json({ ok: false, error: `Transaksi ${invoice} tidak ditemukan.` });
      }

      return res.status(200).json({ ok: true, transaction: data[0] });
    }

    return res.status(400).json({ ok: false, error: `Action '${action}' tidak dikenal.` });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || "Terjadi kesalahan server." });
  }
}
