const TOKOGAME_ROYAL_DREAM_PRODUCT_ID = "685c26703fd78b08ab8bff47";
const TOKOGAME_VALIDATE_URL = "https://api.tokogame.com/core/v1/orders/validate-order";
const TOPBOS_CHECK_URL = "https://www.topbos.com/api/v1/webInfull/getPkgInfo";

const CACHE_TTL_MS = 60 * 1000;
const cache = new Map();

function normalizeGame(input) {
  const s = String(input || "").trim().toLowerCase();
  if (s === "rd" || s.includes("royal") || s.includes("dream")) return "royal-dream";
  if (s === "hd" || s.includes("higgs") || s.includes("domino")) return "higgs-domino";
  return "";
}

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached(key, value) {
  if (cache.size > 500) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

function safeJsonParse(raw) {
  if (typeof raw !== "string") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function checkHiggsDomino(userId) {
  const params = new URLSearchParams({
    userId,
    languageType: "2",
    timestamp: String(Date.now())
  });

  const res = await fetch(`${TOPBOS_CHECK_URL}?${params.toString()}`, {
    method: "GET",
    headers: {
      Accept: "application/json, text/plain, */*",
      "Accept-Language": "id-ID,id;q=0.9,en;q=0.8",
      Referer: "https://www.topbos.com/m/shop",
      Origin: "https://www.topbos.com"
    },
    signal: AbortSignal.timeout(10000)
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload) {
    return {
      statusCode: 502,
      body: {
        ok: false,
        game: "higgs-domino",
        userId,
        error: "Gagal membaca respons dari Topbos.",
        upstreamStatus: res.status
      }
    };
  }

  const inner = safeJsonParse(payload.data);
  const innerData = inner && typeof inner === "object" ? inner.data : null;
  const isValid = Number(payload.code) === 0 && (!inner || Number(inner.code) === 0);

  const nickname =
    (innerData && (innerData.nickName || innerData.nickname || innerData.userName || innerData.name)) ||
    (inner && (inner.nickName || inner.nickname)) ||
    payload.nickName ||
    payload.nickname ||
    null;

  const level = innerData && typeof innerData.level === "number" ? innerData.level : null;
  const vip =
    innerData && (innerData.vip !== undefined && innerData.vip !== null && innerData.vip !== "")
      ? innerData.vip
      : (innerData && (innerData.vipLevel !== undefined && innerData.vipLevel !== null && innerData.vipLevel !== "")
          ? innerData.vipLevel
          : null);
  const banned = innerData && typeof innerData.banned === "boolean" ? innerData.banned : null;
  const accountStatus = banned === true
    ? "Diblokir / Banned"
    : banned === false
      ? "Aktif"
      : isValid
        ? "Terverifikasi"
        : "Tidak Valid";

  return {
    statusCode: 200,
    body: {
      ok: true,
      game: "higgs-domino",
      source: "topbos.com",
      userId,
      valid: isValid,
      nickname,
      level,
      vip,
      banned,
      accountStatus,
      message: isValid
        ? (nickname ? `ID terverifikasi — Nickname: ${nickname}` : "ID terverifikasi")
        : (payload.message || "ID tidak ditemukan atau tidak valid."),
      unavailableFields: {
        nickname: nickname ? undefined : "Tidak selalu dikembalikan oleh endpoint getPkgInfo Topbos.",
        level: level !== null ? undefined : "Tidak tersedia pada endpoint publik Topbos.",
        vip: vip !== null ? undefined : "Tidak tersedia pada endpoint publik Topbos.",
        banned: banned !== null ? undefined : "Tidak tersedia pada endpoint publik Topbos."
      }
    }
  };
}

async function checkRoyalDream(userId) {
  const authToken = String(process.env.TOKOGAME_AUTH_TOKEN || "").trim();
  if (!authToken) {
    return {
      statusCode: 501,
      body: {
        ok: false,
        game: "royal-dream",
        source: "tokogame.com",
        userId,
        valid: null,
        nickname: null,
        level: null,
        banned: null,
        error: "Endpoint validasi Tokogame membutuhkan token autentikasi (TOKOGAME_AUTH_TOKEN belum diatur di Vercel Environment Variables)."
      }
    };
  }

  const encryptedAnswers = Buffer.from(`userid:${userId}`, "utf8").toString("base64");
  const params = new URLSearchParams({
    productId: TOKOGAME_ROYAL_DREAM_PRODUCT_ID,
    encryptedAnswers
  });

  const res = await fetch(`${TOKOGAME_VALIDATE_URL}?${params.toString()}`, {
    method: "GET",
    headers: {
      Accept: "application/json, text/plain, */*",
      "Accept-Language": "id-ID,id;q=0.9,en;q=0.8",
      Referer: "https://www.tokogame.com/id-id/digital/royal-dream-coins-chips",
      Origin: "https://www.tokogame.com",
      Authorization: `Bearer ${authToken}`
    },
    signal: AbortSignal.timeout(10000)
  });

  const payload = await res.json().catch(() => null);
  if (res.status === 401 || res.status === 403) {
    return {
      statusCode: res.status,
      body: {
        ok: false,
        game: "royal-dream",
        source: "tokogame.com",
        userId,
        valid: null,
        nickname: null,
        level: null,
        banned: null,
        error: (payload && payload.message) || "Token Tokogame tidak valid atau sudah kedaluwarsa."
      }
    };
  }

  if (!res.ok || !payload) {
    return {
      statusCode: 502,
      body: {
        ok: false,
        game: "royal-dream",
        source: "tokogame.com",
        userId,
        error: (payload && payload.message) || "Gagal membaca respons dari Tokogame.",
        upstreamStatus: res.status
      }
    };
  }

  const data = payload.data && typeof payload.data === "object" ? payload.data : {};
  const nickname =
    data.username || data.nickname || data.nickName || data.accountName || data.name || null;
  const isValid = typeof data.isValid === "boolean"
    ? data.isValid
    : Boolean(nickname || payload.status === 200);
  const level = typeof data.level === "number" ? data.level : null;
  const vip =
    data.vip !== undefined && data.vip !== null && data.vip !== ""
      ? data.vip
      : (data.vipLevel !== undefined && data.vipLevel !== null && data.vipLevel !== ""
          ? data.vipLevel
          : null);
  const banned = typeof data.banned === "boolean" ? data.banned : null;
  const accountStatus = banned === true
    ? "Diblokir / Banned"
    : banned === false
      ? "Aktif"
      : isValid
        ? "Terverifikasi"
        : "Tidak Valid";

  return {
    statusCode: 200,
    body: {
      ok: true,
      game: "royal-dream",
      source: "tokogame.com",
      userId,
      valid: isValid,
      nickname,
      level,
      vip,
      banned,
      accountStatus,
      message: isValid
        ? (nickname ? `ID terverifikasi — Nickname: ${nickname}` : "ID terverifikasi")
        : (payload.message || "ID tidak ditemukan atau tidak valid."),
      unavailableFields: {
        level: level !== null ? undefined : "Tidak tersedia pada respons publik Tokogame.",
        vip: vip !== null ? undefined : "Tidak tersedia pada respons publik Tokogame.",
        banned: banned !== null ? undefined : "Tidak tersedia pada respons publik Tokogame."
      }
    }
  };
}

const CHECK_RATE_WINDOW_MS = 60 * 1000;
const CHECK_RATE_MAX = 15;
const checkRateBuckets = new Map();

function getCheckClientIp(req) {
  const fwd = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return fwd || req.socket?.remoteAddress || "unknown";
}

function isCheckRateLimited(ip) {
  const now = Date.now();
  const entry = checkRateBuckets.get(ip);
  if (!entry || now > entry.resetAt) {
    if (checkRateBuckets.size > 1000) {
      const firstKey = checkRateBuckets.keys().next().value;
      if (firstKey) checkRateBuckets.delete(firstKey);
    }
    checkRateBuckets.set(ip, { count: 1, resetAt: now + CHECK_RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > CHECK_RATE_MAX;
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", process.env.ALLOWED_ORIGIN || "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=30");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  if (isCheckRateLimited(getCheckClientIp(req))) {
    return res.status(429).json({ ok: false, error: "Terlalu banyak permintaan cek ID. Tunggu sebentar." });
  }

  const rawBody = req.method === "POST"
    ? (typeof req.body === "string" ? safeJsonParse(req.body) || {} : (req.body || {}))
    : (req.query || {});

  const game = normalizeGame(rawBody.game);
  const userId = String(rawBody.userId || rawBody.playerId || rawBody.id || "").trim();

  if (!game) {
    return res.status(400).json({
      ok: false,
      error: "Parameter 'game' wajib diisi: 'royal-dream' atau 'higgs-domino'."
    });
  }

  if (!/^[0-9]{1,20}$/.test(userId)) {
    return res.status(400).json({
      ok: false,
      error: "Parameter 'userId' harus berupa angka (1-20 digit)."
    });
  }

  const cacheKey = `${game}:${userId}`;
  const cached = getCached(cacheKey);
  if (cached) {
    return res.status(cached.statusCode).json({ ...cached.body, cached: true });
  }

  try {
    const result = game === "higgs-domino"
      ? await checkHiggsDomino(userId)
      : await checkRoyalDream(userId);

    if (result.statusCode === 200) {
      setCached(cacheKey, result);
    }

    return res.status(result.statusCode).json(result.body);
  } catch (err) {
    return res.status(504).json({
      ok: false,
      game,
      userId,
      error: err && err.name === "TimeoutError"
        ? "Koneksi ke server tujuan timeout."
        : (err && err.message) || "Terjadi kesalahan server."
    });
  }
}
