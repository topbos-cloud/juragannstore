const DEFAULT_SUPABASE_URL = "https://tuwklipuzpzeritqfeqd.supabase.co";

function isHiggsGameName(game) {
  const s = String(game || "").toLowerCase();
  return s.includes("higgs") || s.includes("domino");
}

async function tgCall(botToken, method, payload) {
  return fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const botToken = String(process.env.TELEGRAM_BOT_TOKEN || "").trim();
  const mainChatId = String(process.env.TELEGRAM_CHAT_ID || "").trim();
  const higgsChatId = String(process.env.TELEGRAM_CHAT_ID_HIGGS || "").trim();
  const webhookSecret = String(process.env.TELEGRAM_WEBHOOK_SECRET || "").trim();
  const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const supabaseUrl = String(process.env.JURAGAN_SUPABASE_URL || DEFAULT_SUPABASE_URL).trim();

  if (!botToken || !mainChatId || !serviceRoleKey) {
    return res.status(500).json({ ok: false, error: "Environment variables belum lengkap." });
  }

  // Verifikasi request memang dari Telegram (jika TELEGRAM_WEBHOOK_SECRET diisi)
  if (webhookSecret && req.headers["x-telegram-bot-api-secret-token"] !== webhookSecret) {
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }

  const update = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const cb = update.callback_query;

  // Abaikan update selain klik tombol
  if (!cb || !cb.data) {
    return res.status(200).json({ ok: true });
  }

  // Pastikan hanya admin utama atau admin Higgs Domino yang boleh mengubah status
  const chatId = String(cb.message?.chat?.id || "");
  const isMainAdmin = chatId === mainChatId;
  const isHiggsAdmin = Boolean(higgsChatId) && chatId === higgsChatId;

  if (!isMainAdmin && !isHiggsAdmin) {
    await tgCall(botToken, "answerCallbackQuery", {
      callback_query_id: cb.id,
      text: "Tidak diizinkan.",
      show_alert: true
    });
    return res.status(200).json({ ok: true });
  }

  // Parse format: st:<action>:<INVOICE>
  const parts = String(cb.data).split(":");
  if (parts[0] !== "st" || parts.length < 3) {
    await tgCall(botToken, "answerCallbackQuery", { callback_query_id: cb.id });
    return res.status(200).json({ ok: true });
  }

  const action = parts[1];
  const invoice = parts.slice(2).join(":");

  const sbHeaders = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json"
  };

  try {
    // Ambil tipe & nama game transaksi untuk validasi izin dan label Selesai yang tepat
    const getRes = await fetch(
      `${supabaseUrl}/rest/v1/transactions?select=invoice,type,game&invoice=eq.${encodeURIComponent(invoice)}`,
      { headers: sbHeaders }
    );
    const rows = await getRes.json();
    if (!Array.isArray(rows) || rows.length === 0) {
      await tgCall(botToken, "answerCallbackQuery", {
        callback_query_id: cb.id,
        text: `Invoice ${invoice} tidak ditemukan.`,
        show_alert: true
      });
      return res.status(200).json({ ok: true });
    }

    // Batasi admin Higgs Domino agar hanya bisa mengubah pesanan Higgs Domino
    if (isHiggsAdmin && !isMainAdmin && !isHiggsGameName(rows[0].game)) {
      await tgCall(botToken, "answerCallbackQuery", {
        callback_query_id: cb.id,
        text: "Hanya diizinkan untuk transaksi Higgs Domino.",
        show_alert: true
      });
      return res.status(200).json({ ok: true });
    }

    const isBongkar = rows[0].type === "bongkar";
    const statusMap = {
      proc: { status: "Sedang Diproses Admin", status_class: "is-info" },
      done: {
        status: isBongkar ? "Selesai - Dana Sudah Cair" : "Selesai - Chip Terkirim",
        status_class: "is-success"
      },
      fail: { status: "Pembayaran Ditolak", status_class: "is-danger" }
    };

    const next = statusMap[action];
    if (!next) {
      await tgCall(botToken, "answerCallbackQuery", { callback_query_id: cb.id });
      return res.status(200).json({ ok: true });
    }

    // Update ke Supabase
    const patchRes = await fetch(
      `${supabaseUrl}/rest/v1/transactions?invoice=eq.${encodeURIComponent(invoice)}`,
      {
        method: "PATCH",
        headers: { ...sbHeaders, Prefer: "return=representation" },
        body: JSON.stringify(next)
      }
    );

    if (!patchRes.ok) {
      await tgCall(botToken, "answerCallbackQuery", {
        callback_query_id: cb.id,
        text: "Gagal memperbarui status di database.",
        show_alert: true
      });
      return res.status(200).json({ ok: true });
    }

    // Hentikan loading tombol & beri notifikasi singkat
    await tgCall(botToken, "answerCallbackQuery", {
      callback_query_id: cb.id,
      text: `✅ ${invoice} → ${next.status}`
    });

    // Perbarui baris Status di pesan Telegram yang sama
    if (cb.message?.text) {
      const updatedText = cb.message.text.replace(
        /Status:\s*.*/,
        `Status: ${next.status}`
      );
      await tgCall(botToken, "editMessageText", {
        chat_id: chatId,
        message_id: cb.message.message_id,
        text: updatedText,
        reply_markup: cb.message.reply_markup
      });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    await tgCall(botToken, "answerCallbackQuery", {
      callback_query_id: cb.id,
      text: "Terjadi kesalahan server.",
      show_alert: true
    });
    return res.status(200).json({ ok: true });
  }
}
