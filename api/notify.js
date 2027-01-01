export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", process.env.ALLOWED_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) {
    return res.status(500).json({
      ok: false,
      error: "TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID belum diatur di Vercel Environment Variables"
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const text = body.formattedText;
    const tx = body.transaction || {};

    if (!text) {
      return res.status(400).json({ ok: false, error: "formattedText wajib diisi" });
    }

    const tgPayload = {
      chat_id: chatId,
      text,
      parse_mode: "HTML"
    };

    const keyboard = [];

    if (tx.invoice) {
      const inv = String(tx.invoice).trim();
      keyboard.push([
        { text: "⏳ Proses", callback_data: `st:proc:${inv}` },
        { text: "✅ Selesai", callback_data: `st:done:${inv}` },
        { text: "❌ Tolak", callback_data: `st:fail:${inv}` }
      ]);
    }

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
      tgPayload.reply_markup = { inline_keyboard: keyboard };
    }

    const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(tgPayload)
    });

    const data = await tgRes.json();
    return res.status(data.ok ? 200 : 502).json(data);
  } catch (err) {
    return res.status(400).json({ ok: false, error: err.message });
  }
}
