window.JURAGAN_CONFIG = {
  brand: {
    name: "JURAGAN STORE",
    shortName: "JS",
    tag: "Chip Store 24/7"
  },
  qris: {
    image: "assets/images/qris-juragan-store.png",
    downloadName: "QRIS-JURAGAN-STORE.png",
    merchantName: "STORE, DIGITAL & KREATIF",
    nmid: "ID1026601437159"
  },
  wa: {
    number: "6282375570067",
    display: "0823-7557-0067",
    csText: "Halo Admin Juragan Store, saya ingin bertanya seputar Top Up / Transaksi.",
    bongkarText: "Halo Admin Juragan Store, saya ingin konfirmasi Bongkar Chip."
  },
  telegram: {
    enabled: true,
    // Mode "webhook" (direkomendasikan): kirim ke backend relay agar BOT_TOKEN aman.
    // Otomatis pakai /api/notify saat di Vercel, atau localhost:3001 saat testing lokal.
    mode: "webhook",
    webhookUrl: (typeof window !== "undefined" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"))
      ? "http://localhost:3001/api/notify"
      : "/api/notify",
    botToken: "",
    chatId: ""
  },
  supabase: {
    // Isi dengan Project URL dan anon public key dari Dashboard Supabase -> Project Settings -> API
    url: "https://tuwklipuzpzeritqfeqd.supabase.co/rest/v1/",
    anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR1d2tsaXB1enB6ZXJpdHFmZXFkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg1ODkyMzksImV4cCI6MjExNDE2NTIzOX0.qaxJH_-uCobZHJyy7v34nN2WCAchfaxhWhV1h-obzEg",
    bucket: "payment-proofs"
  },
  storageKey: "juragan_store_transactions_v1",
  gamesMeta: {
    "royal-dream": {
      key: "royal-dream",
      name: "Royal Dream",
      subtitle: "Koin Emas Royal Dream",
      ratePerB: 62000,
      cover: "assets/images/game-royal-dream.svg",
      sold: "Terjual 1rb+"
    },
    "higgs-domino": {
      key: "higgs-domino",
      name: "Higgs Domino",
      subtitle: "Kartu & Koin Higgs Domino",
      ratePerB: 60000,
      cover: "assets/images/game-higgs-domino.svg",
      sold: "Terjual 3rb+"
    }
  },
  paymentMethods: [
    { id: "QRIS", name: "QRIS All Payment", sub: "Scan semua e-wallet & bank" },
    { id: "DANA", name: "DANA", sub: "Verifikasi via Admin WA" },
    { id: "OVO", name: "OVO", sub: "Verifikasi via Admin WA" },
    { id: "GoPay", name: "GoPay", sub: "Verifikasi via Admin WA" },
    { id: "ShopeePay", name: "ShopeePay", sub: "Verifikasi via Admin WA" },
    { id: "BCA", name: "Transfer Bank", sub: "BCA / BRI / Mandiri" }
  ]
};
