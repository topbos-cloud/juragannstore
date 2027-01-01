(function () {
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function formatTelegramMessage(eventType, tx) {
    var titles = {
      topup_created: "🛒 <b>PESANAN TOP UP BARU</b>",
      topup_proof_uploaded: "📎 <b>BUKTI TRANSFER DIUNGGAH</b>",
      topup_payment_claimed: "💬 <b>KONFIRMASI BAYAR (TOP UP)</b>",
      bongkar_created: "⚡ <b>TIKET BONGKAR CHIP BARU</b>",
      bongkar_proof_uploaded: "📎 <b>BUKTI PENGIRIMAN CHIP DIUNGGAH</b>",
      bongkar_chip_sent_claimed: "💬 <b>KONFIRMASI KIRIM CHIP (BONGKAR)</b>"
    };

    var header = titles[eventType] || "🔔 <b>NOTIFIKASI TRANSAKSI</b>";
    var lines = [
      header,
      "━━━━━━━━━━━━━━━━━━",
      "<b>Invoice:</b> <code>" + escapeHtml(tx.invoice) + "</code>",
      "<b>Game:</b> " + escapeHtml(tx.game),
      "<b>ID Pengguna:</b> <code>" + escapeHtml(tx.player_id) + "</code>"
    ];

    if (tx.type === "bongkar") {
      lines.push("<b>Jumlah Chip:</b> " + escapeHtml(tx.chipB) + "B");
      if (tx.targetId) {
        lines.push("<b>ID Tujuan Kirim:</b> <code>" + escapeHtml(tx.targetId) + "</code>" + (tx.targetName ? " (" + escapeHtml(tx.targetName) + ")" : ""));
      }
      lines.push("<b>Tujuan Pencairan:</b> " + escapeHtml(tx.payment_method));
      lines.push("<b>Total Dana Cair:</b> " + escapeHtml(tx.total_price || tx.price));
    } else {
      lines.push("<b>Paket:</b> " + escapeHtml(tx.package_name));
      lines.push("<b>Metode:</b> " + escapeHtml(tx.payment_method));
      lines.push("<b>Total Bayar:</b> " + escapeHtml(tx.total_price || tx.price));
      lines.push("<b>WhatsApp:</b> " + escapeHtml(tx.phone));
    }

    if (tx.proofName) {
      lines.push("<b>Bukti File:</b> " + escapeHtml(tx.proofName));
    }
    if (tx.proofUrl) {
      lines.push("<b>Link Bukti:</b> " + escapeHtml(tx.proofUrl));
    }

    lines.push("<b>Status:</b> " + escapeHtml(tx.status));
    lines.push("<b>Waktu:</b> " + escapeHtml(tx.created_at));
    return lines.join("\n");
  }

  function notify(eventType, tx) {
    var cfg = (window.JURAGAN_CONFIG && window.JURAGAN_CONFIG.telegram) || {};
    if (!cfg.enabled || !tx) return Promise.resolve(false);

    var tsInput = document.querySelector('input[name="cf-turnstile-response"]');
    var payload = {
      event: eventType,
      transaction: tx,
      turnstileToken: tsInput ? tsInput.value : "",
      formattedText: formatTelegramMessage(eventType, tx),
      sentAt: new Date().toISOString()
    };

    if (cfg.mode === "direct" && cfg.botToken && cfg.chatId) {
      var apiUrl = "https://api.telegram.org/bot" + encodeURIComponent(cfg.botToken) + "/sendMessage";
      return fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: cfg.chatId,
          text: payload.formattedText,
          parse_mode: "HTML"
        })
      }).then(function (res) {
        return res.ok;
      }).catch(function () {
        return false;
      });
    }

    if (cfg.webhookUrl) {
      return fetch(cfg.webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).then(function (res) {
        return res.ok;
      }).catch(function () {
        return false;
      });
    }

    return Promise.resolve(false);
  }

  window.JURAGAN_TELEGRAM = {
    notify: notify,
    formatTelegramMessage: formatTelegramMessage
  };
})();
