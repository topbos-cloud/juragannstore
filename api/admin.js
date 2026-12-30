import crypto from "crypto";

const ALLOWED_STATUS_CLASSES = new Set(["is-warning", "is-info", "is-success", "is-danger"]);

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

  const adminPassword = String(process.env.ADMIN_PASSWORD || "").trim();
  const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const rawSupabaseUrl = String(process.env.SUPABASE_URL || "https://tuwklipuzpzeritqfeqd.supabase.co").trim();
  let supabaseUrl = "https://tuwklipuzpzeritqfeqd.supabase.co";
  let supabaseHost = "tuwklipuzpzeritqfeqd.supabase.co";
  try {
    const parsed = new URL(rawSupabaseUrl);
    supabaseUrl = parsed.origin;
    supabaseHost = parsed.host;
  } catch (_) {
    supabaseUrl = rawSupabaseUrl.replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
    supabaseHost = supabaseUrl;
  }

  if (!adminPassword || !serviceRoleKey) {
    return res.status(500).json({
      ok: false,
      error: "ADMIN_PASSWORD atau SUPABASE_SERVICE_ROLE_KEY belum diatur di Vercel Environment Variables."
    });
  }

  const suppliedPassword = String(req.headers["x-admin-password"] || "").trim();
  if (!safeEqual(suppliedPassword, adminPassword)) {
    return res.status(401).json({ ok: false, error: "Password admin salah." });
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
        return res.status(sbRes.status).json({
          ok: false,
          error: (data && data.message) || "Gagal memperbarui transaksi di Supabase."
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
