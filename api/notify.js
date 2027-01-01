const DEFAULT_SUPABASE_URL = "https://tuwklipuzpzeritqfeqd.supabase.co";

const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_REQUESTS = 10;
const rateBuckets = new Map();

function getClientIp(req) {
  const fwd = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return fwd || req.socket?.remoteAddress || "unknown";
}

function isRateLimited(ip) {
  const now = Date.now();
  const entry = rateBuckets.get(ip);
  if (!entry || now > entry.resetAt) {
    if (rateBuckets.size > 1000) {
      const firstKey = rateBuckets.keys().next().value;
      if (firstKey) rateBuckets.delete(firstKey);
    }
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_MAX_REQUESTS;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function isHiggsDomino(tx) {
  const hay = `${tx.game || ""} ${tx.source_route || tx.sourceRoute || ""}`.toLowerCase();
  return hay.includes("higgs") || hay.includes("domino");
}

const ALLOWED_EVENTS = new Set([
  "topup_created",
  "topup_proof_uploaded",
  "topup_payment_claimed",
  "bongkar_created",
  "bongkar_proof_uploaded",
  "bongkar_chip_sent_claimed"
]);

function formatTelegramMessage(eventType, tx) {
  const titles = {
    topup_created: "🛒 <b>PESANAN TOP UP BARU</b>",
    topup_proof_uploaded: "📎 <b>BUKTI TRANSFER DIUNGGAH</b>",
    topup_payment_claimed: "💬 <b>KONFIRMASI BAYAR (TOP UP)</b>",
    bongkar_created: "⚡ <b>TIKET BONGKAR CHIP BARU</b>",
    bongkar_proof_uploaded: "📎 <b>BUKTI PENGIRIMAN CHIP DIUNGGAH</b>",
    bongkar_chip_sent_claimed: "💬 <b>KONFIRMASI KIRIM CHIP (BONGKAR)</b>"
  };

  const header = titles[eventType] || "🔔 <b>NOTIFIKASI TRANSAKSI</b>";
  const lines = [
    header,
    "━━━━━━━━━━━━━━━━━━",
    `<b>Invoice:</b> <code>${escapeHtml(tx.invoice)}</code>`,
    `<b>Game:</b> ${escapeHtml(tx.game)}`,
    `<b>ID Pengguna:</b> <code>${escapeHtml(tx.player_id)}</code>`
  ];

  if (tx.type === "bongkar") {
    lines.push(`<b>Jumlah Chip:</b> ${escapeHtml(tx.chip_b ?? tx.chipB)}B`);
    if (tx.payout_method || tx.payment_method) {
      lines.push(`<b>Tujuan Pencairan:</b> ${escapeHtml(tx.payout_method || tx.payment_method)}`);
    }
    if (tx.payout_number) {
      lines.push(`<b>No. Tujuan:</b> <code>${escapeHtml(tx.payout_number)}</code>`);
    }
    if (tx.payout_holder) {
      lines.push(`<b>Atas Nama:</b> ${escapeHtml(tx.payout_holder)}`);
    }
    lines.push(`<b>Total Dana Cair:</b> ${escapeHtml(tx.total_price || tx.price)}`);
  } else {
    lines.push(`<b>Paket:</b> ${escapeHtml(tx.package_name)}`);
    lines.push(`<b>Metode:</b> ${escapeHtml(tx.payment_method)}`);
    lines.push(`<b>Total Bayar:</b> ${escapeHtml(tx.total_price || tx.price)}`);
    lines.push(`<b>WhatsApp:</b> ${escapeHtml(tx.phone)}`);
  }

  const proofName = tx.proof_name || tx.proofName;
  const proofUrl = tx.proof_url || tx.proofUrl;
  if (proofName) {
    lines.push(`<b>Bukti File:</b> ${escapeHtml(proofName)}`);
  }
  if (proofUrl && /^https:\/\//i.test(String(proofUrl))) {
    lines.push(`<b>Link Bukti:</b> ${escapeHtml(proofUrl)}`);
  }

  lines.push(`<b>Status:</b> ${escapeHtml(tx.status)}`);
  lines.push(`<b>Waktu:</b> ${escapeHtml(tx.created_at_label || tx.created_at)}`);
  return lines.join("\n");
}

async function verifyTurnstileToken(token, secret, ip) {
  if (!secret) return true;
  if (!token) return false;
  try {
    const form = new URLSearchParams({
      secret,
      response: String(token),
      remoteip: ip
    });
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      signal: AbortSignal.timeout(8000)
    });
    const data = await res.json();
    return Boolean(data && data.success);
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  const allowedOrigin = String(process.env.ALLOWED_ORIGIN || "").trim() || "*";
  res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const clientIp = getClientIp(req);
  if (isRateLimited(clientIp)) {
    return res.status(429).json({ ok: false, error: "Terlalu banyak permintaan. Coba lagi nanti." });
  }

  const botToken = String(process.env.TELEGRAM_BOT_TOKEN || "").trim();
  const mainChatId = String(process.env.TELEGRAM_CHAT_ID || "").trim();
  const higgsChatId = String(process.env.TELEGRAM_CHAT_ID_HIGGS || "").trim();
  const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const supabaseUrl = String(process.env.JURAGAN_SUPABASE_URL || DEFAULT_SUPABASE_URL).trim();
  const turnstileSecret = String(process.env.TURNSTILE_SECRET_KEY || "").trim();

  if (!botToken || !mainChatId) {
    return res.status(500).json({
      ok: false,
      error: "TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID belum diatur di Vercel Environment Variables"
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const eventType = ALLOWED_EVENTS.has(body.event) ? body.event : "topup_created";
    const clientTx = body.transaction || {};
    const invoice = String(clientTx.invoice || "").trim();

    if (!invoice || invoice.length > 64) {
      return res.status(400).json({ ok: false, error: "Nomor invoice wajib diisi." });
    }

    // Jika TURNSTILE_SECRET_KEY aktif, verifikasi token Turnstile untuk event pembuatan pesanan baru
    if (turnstileSecret && (eventType === "topup_created" || eventType === "bongkar_created")) {
      const turnstileOk = await verifyTurnstileToken(body.turnstileToken, turnstileSecret, clientIp);
      if (!turnstileOk) {
        return res.status(403).json({ ok: false, error: "Verifikasi anti-bot Turnstile gagal." });
      }
    }

    // Ambil data asli dari Supabase jika SUPABASE_SERVICE_ROLE_KEY tersedia (mencegah spoofing harga/pesan)
    // Retry singkat untuk menghindari race condition sesaat setelah INSERT dari browser
    let tx = clientTx;
    if (serviceRoleKey) {
      let foundRow = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        const sbRes = await fetch(
          `${supabaseUrl}/rest/v1/transactions?select=*&invoice=eq.${encodeURIComponent(invoice)}&limit=1`,
          {
            headers: {
              apikey: serviceRoleKey,
              Authorization: `Bearer ${serviceRoleKey}`
            },
            signal: AbortSignal.timeout(8000)
          }
        );
        if (sbRes.ok) {
          const rows = await sbRes.json();
          if (Array.isArray(rows) && rows.length > 0) {
            foundRow = rows[0];
            break;
          }
        }
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 600));
        }
      }
      if (!foundRow) {
        return res.status(404).json({ ok: false, error: "Transaksi tidak ditemukan di database." });
      }
      tx = foundRow;
    }

    // Bangun pesan HTML di server (tidak mempercayai formattedText mentah dari client)
    const safeText = formatTelegramMessage(eventType, tx);

    const basePayload = {
      text: safeText,
      parse_mode: "HTML"
    };

    const keyboard = [];
    const safeInv = String(tx.invoice || invoice).trim();
    keyboard.push([
      { text: "⏳ Proses", callback_data: `st:proc:${safeInv}` },
      { text: "✅ Selesai", callback_data: `st:done:${safeInv}` },
      { text: "❌ Tolak", callback_data: `st:fail:${safeInv}` }
    ]);

    if (tx.phone) {
      let waNum = String(tx.phone).replace(/\D/g, "");
      if (waNum.startsWith("0")) waNum = "62" + waNum.slice(1);
      if (waNum.length >= 8) {
        keyboard.push([
          { text: "💬 Hubungi Customer via WhatsApp", url: `https://wa.me/${waNum}` }
        ]);
      }
    }

    if (keyboard.length > 0) {
      basePayload.reply_markup = { inline_keyboard: keyboard };
    }

    const targetChatIds = [mainChatId];
    if (higgsChatId && higgsChatId !== mainChatId && isHiggsDomino(tx)) {
      targetChatIds.push(higgsChatId);
    }

    const results = await Promise.all(
      targetChatIds.map(async (chatId) => {
        try {
          const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...basePayload, chat_id: chatId }),
            signal: AbortSignal.timeout(8000)
          });
          const data = await tgRes.json();
          return { chat_id: chatId, ok: Boolean(data.ok), data };
        } catch (err) {
          return { chat_id: chatId, ok: false, error: err.message };
        }
      })
    );

    const anyOk = results.some((r) => r.ok);
    return res.status(anyOk ? 200 : 502).json({
      ok: anyOk,
      sent: results.length,
      results
    });
  } catch (err) {
    return res.status(400).json({ ok: false, error: err.message });
  }
}
