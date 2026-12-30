(function () {
  var client = null;
  var activeChannel = null;

  function getCfg() {
    return (window.JURAGAN_CONFIG && window.JURAGAN_CONFIG.supabase) || {};
  }

  function isEnabled() {
    var cfg = getCfg();
    return Boolean(cfg.url && cfg.anonKey && window.supabase && typeof window.supabase.createClient === "function");
  }

  function getClient() {
    if (!isEnabled()) return null;
    if (!client) {
      var cfg = getCfg();
      client = window.supabase.createClient(cfg.url, cfg.anonKey);
    }
    return client;
  }

  function statusClassFromText(status) {
    var s = String(status || "").toLowerCase();
    if (s.indexOf("selesai") !== -1 || s.indexOf("berhasil") !== -1 || s.indexOf("terkirim") !== -1 || s.indexOf("cair") !== -1) {
      return "is-success";
    }
    if (s.indexOf("verifikasi") !== -1 || s.indexOf("konfirmasi") !== -1 || s.indexOf("proses") !== -1) {
      return "is-info";
    }
    if (s.indexOf("gagal") !== -1 || s.indexOf("tolak") !== -1 || s.indexOf("batal") !== -1) {
      return "is-danger";
    }
    return "is-warning";
  }

  function toDbRow(tx) {
    return {
      invoice: tx.invoice,
      type: tx.type || "topup",
      game: tx.game,
      source_route: tx.sourceRoute || "",
      player_id: tx.player_id,
      phone: tx.phone || "",
      package_name: tx.package_name,
      price: tx.price || "",
      admin_fee: tx.admin_fee || "",
      total_price: tx.total_price || "",
      payment_method: tx.payment_method || "",
      payout_method: tx.payoutMethod || "",
      payout_number: tx.payoutNumber || "",
      payout_holder: tx.payoutHolder || "",
      chip_b: tx.chipB || null,
      status: tx.status,
      status_class: tx.statusClass || statusClassFromText(tx.status),
      proof_name: tx.proofName || "",
      proof_url: tx.proofUrl || "",
      expires_at: tx.expires_at || null,
      created_at_label: tx.created_at || ""
    };
  }

  function fromDbRow(row) {
    if (!row) return null;
    return {
      type: row.type,
      invoice: row.invoice,
      game: row.game,
      sourceRoute: row.source_route,
      player_id: row.player_id,
      phone: row.phone,
      package_name: row.package_name,
      price: row.price,
      admin_fee: row.admin_fee,
      total_price: row.total_price,
      payment_method: row.payment_method,
      payoutMethod: row.payout_method,
      payoutNumber: row.payout_number,
      payoutHolder: row.payout_holder,
      chipB: row.chip_b,
      status: row.status,
      statusClass: statusClassFromText(row.status),
      proofName: row.proof_name || "",
      proofUrl: row.proof_url || "",
      expires_at: row.expires_at,
      created_at: row.created_at_label || (row.created_at ? new Date(row.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "")
    };
  }

  function saveTransaction(tx) {
    var sb = getClient();
    if (!sb || !tx) return Promise.resolve(null);
    return sb.from("transactions").insert(toDbRow(tx)).select().single().then(function (res) {
      if (res.error) {
        console.error("[JURAGAN_SUPABASE] saveTransaction error:", res.error);
        return null;
      }
      return res.data ? fromDbRow(res.data) : null;
    }).catch(function (err) {
      console.error("[JURAGAN_SUPABASE] saveTransaction exception:", err);
      return null;
    });
  }

  function updateTransaction(invoice, patch) {
    var sb = getClient();
    if (!sb || !invoice) return Promise.resolve(null);
    var dbPatch = {};
    if (patch.status !== undefined) {
      dbPatch.status = patch.status;
      dbPatch.status_class = patch.statusClass || statusClassFromText(patch.status);
    }
    if (patch.proofName !== undefined) dbPatch.proof_name = patch.proofName;
    if (patch.proofUrl !== undefined) dbPatch.proof_url = patch.proofUrl;
    return sb.from("transactions").update(dbPatch).eq("invoice", invoice).select().single().then(function (res) {
      if (res.error) {
        console.error("[JURAGAN_SUPABASE] updateTransaction error:", res.error);
        return null;
      }
      return res.data ? fromDbRow(res.data) : null;
    }).catch(function (err) {
      console.error("[JURAGAN_SUPABASE] updateTransaction exception:", err);
      return null;
    });
  }

  function uploadProof(invoice, file) {
    var sb = getClient();
    if (!sb || !file) return Promise.resolve(null);
    var bucket = getCfg().bucket || "payment-proofs";
    var ext = (file.name && file.name.indexOf(".") !== -1) ? file.name.split(".").pop().toLowerCase() : "png";
    var filePath = invoice + "-" + Date.now() + "." + ext;

    return sb.storage.from(bucket).upload(filePath, file, { upsert: true }).then(function (res) {
      if (res.error) {
        console.error("[JURAGAN_SUPABASE] uploadProof error:", res.error);
        return null;
      }
      var pub = sb.storage.from(bucket).getPublicUrl(filePath);
      return {
        proofName: file.name,
        proofUrl: pub && pub.data ? pub.data.publicUrl : ""
      };
    }).catch(function (err) {
      console.error("[JURAGAN_SUPABASE] uploadProof exception:", err);
      return null;
    });
  }

  function fetchTransactions() {
    var sb = getClient();
    if (!sb) return Promise.resolve(null);
    return sb.from("transactions").select("*").order("created_at", { ascending: false }).limit(50).then(function (res) {
      if (res.error) {
        console.error("[JURAGAN_SUPABASE] fetchTransactions error:", res.error);
        return null;
      }
      if (!Array.isArray(res.data)) return null;
      return res.data.map(fromDbRow);
    }).catch(function (err) {
      console.error("[JURAGAN_SUPABASE] fetchTransactions exception:", err);
      return null;
    });
  }

  function unsubscribe() {
    var sb = getClient();
    if (sb && activeChannel) {
      sb.removeChannel(activeChannel);
      activeChannel = null;
    }
  }

  function subscribeTransactions(filterInvoice, onUpdate) {
    var sb = getClient();
    if (!sb || typeof onUpdate !== "function") return;
    unsubscribe();

    var opts = { event: "*", schema: "public", table: "transactions" };
    if (filterInvoice) {
      opts.filter = "invoice=eq." + filterInvoice;
    }

    activeChannel = sb
      .channel("juragan-tx-" + (filterInvoice || "all"))
      .on("postgres_changes", opts, function (payload) {
        if (payload && payload.new) {
          onUpdate(fromDbRow(payload.new), payload.eventType);
        }
      })
      .subscribe();
  }

  window.JURAGAN_SUPABASE = {
    isEnabled: isEnabled,
    statusClassFromText: statusClassFromText,
    saveTransaction: saveTransaction,
    updateTransaction: updateTransaction,
    uploadProof: uploadProof,
    fetchTransactions: fetchTransactions,
    subscribeTransactions: subscribeTransactions,
    unsubscribe: unsubscribe
  };
})();
