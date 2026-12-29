const http = require("http");
const fs = require("fs");
const path = require("path");

// Muat .env secara sederhana tanpa dependency eksternal
const envPath = path.join(__dirname, ".env");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

const PORT = Number(process.env.PORT || 3001);
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";
const ADMIN_CHAT_ID = process.env.TELEGRAM_CHAT_ID || "";
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "*";

if (!BOT_TOKEN) {
  console.warn("[WARN] TELEGRAM_BOT_TOKEN belum diisi di .env. Server tetap jalan tetapi belum bisa mengirim ke Telegram.");
}

async function telegramApi(method, body) {
  if (!BOT_TOKEN) return { ok: false, description: "BOT_TOKEN kosong" };
  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  return res.json();
}

function buildInlineKeyboard(tx) {
  if (!tx || !tx.phone) return undefined;
  let waNum = String(tx.phone).replace(/\D/g, "");
  if (waNum.startsWith("0")) waNum = "62" + waNum.slice(1);
  if (!waNum || waNum.length < 8) return undefined;

  return {
    inline_keyboard: [
      [
        {
          text: "💬 Hubungi Customer via WhatsApp",
          url: `https://wa.me/${waNum}`
        }
      ]
    ]
  };
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, service: "juragan-store-telegram-bot" }));
    return;
  }

  if (req.method === "POST" && req.url === "/api/notify") {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) req.destroy();
    });

    req.on("end", async () => {
      try {
        const data = JSON.parse(raw || "{}");
        const text = data.formattedText;
        const tx = data.transaction || {};

        if (!text) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: "formattedText wajib diisi" }));
          return;
        }

        if (!BOT_TOKEN || !ADMIN_CHAT_ID) {
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: "TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID belum dikonfigurasi" }));
          return;
        }

        const tgPayload = {
          chat_id: ADMIN_CHAT_ID,
          text,
          parse_mode: "HTML"
        };
        const kb = buildInlineKeyboard(tx);
        if (kb) tgPayload.reply_markup = kb;

        const tgRes = await telegramApi("sendMessage", tgPayload);
        res.writeHead(tgRes.ok ? 200 : 502, { "Content-Type": "application/json" });
        res.end(JSON.stringify(tgRes));
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ ok: false, error: "Not found" }));
});

// Long-polling sederhana agar admin bisa cek Chat ID via /start atau /id
let offset = 0;
async function pollTelegramCommands() {
  if (!BOT_TOKEN) return;
  try {
    const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/getUpdates?timeout=25&offset=${offset}`);
    const data = await res.json();
    if (data.ok && Array.isArray(data.result)) {
      for (const upd of data.result) {
        offset = upd.update_id + 1;
        const msg = upd.message;
        if (!msg || !msg.text) continue;
        const chatId = msg.chat.id;
        const cmd = msg.text.trim().split(/\s+/)[0].toLowerCase();
        if (cmd === "/start" || cmd === "/id") {
          await telegramApi("sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text:
              `👋 <b>Bot Notifikasi JURAGAN STORE aktif!</b>\n\n` +
              `Chat ID Anda: <code>${chatId}</code>\n` +
              `Masukkan Chat ID ini ke <code>TELEGRAM_CHAT_ID</code> pada file <code>.env</code>.`
          });
        } else if (cmd === "/status") {
          await telegramApi("sendMessage", {
            chat_id: chatId,
            parse_mode: "HTML",
            text: `✅ <b>Server Notifikasi Juragan Store</b> berjalan normal di port <code>${PORT}</code>.`
          });
        }
      }
    }
  } catch (_) {
    // Abaikan error jaringan sementara lalu coba lagi
  } finally {
    setTimeout(pollTelegramCommands, 1000);
  }
}

server.listen(PORT, () => {
  console.log(`[Juragan Store Bot] Server notifikasi berjalan di http://localhost:${PORT}`);
  if (BOT_TOKEN) {
    console.log("[Juragan Store Bot] Long-polling Telegram aktif (/start, /id, /status).");
    pollTelegramCommands();
  }
});
