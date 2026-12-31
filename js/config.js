window.JURAGAN_CONFIG = {
  brand: {
    name: "JURAGAN STORE",
    shortName: "JS",
    tag: "Chip Store 24/7 • Tanpa Admin"
  },
  qris: {
    image: "assets/images/qris-juragan-store.png",
    downloadName: "QRIS-JURAGAN-STORE.png",
    merchantName: "STORE, DIGITAL & KREATIF",
    nmid: "ID1026601437159"
  },
  // Kontak utama (ikon WhatsApp kanan bawah & default) — sekaligus Admin Higgs Domino
  wa: {
    number: "6285123215626",
    display: "0851-2321-5626",
    csText: "Halo Admin Juragan Store, saya ingin bertanya seputar Top Up / Transaksi.",
    bongkarText: "Halo Admin Juragan Store, saya ingin konfirmasi Bongkar Chip."
  },
  // Kontak Hubungi WhatsApp Resmi (seperti tampilan sebelumnya) — sekaligus Admin Royal Dream
  waResmi: {
    number: "6282375570067",
    display: "0823-7557-0067",
    csText: "Halo Admin Resmi Juragan Store, saya ingin bertanya seputar Top Up / Transaksi.",
    bongkarText: "Halo Admin Resmi Juragan Store, saya ingin konfirmasi Bongkar Chip."
  },
  // Kontak Admin terpisah untuk Royal Dream dan Higgs Domino
  waAdmins: {
    "royal-dream": {
      label: "Admin Royal Dream",
      shortLabel: "Admin RD",
      number: "6282375570067",
      display: "0823-7557-0067",
      csText: "Halo Admin Royal Dream Juragan Store, saya ingin bertanya seputar Top Up / Bongkar Chip Royal Dream.",
      bongkarText: "Halo Admin Royal Dream Juragan Store, saya ingin konfirmasi Bongkar Chip Royal Dream."
    },
    "higgs-domino": {
      label: "Admin Higgs Domino",
      shortLabel: "Admin HD",
      number: "6285123215626",
      display: "0851-2321-5626",
      csText: "Halo Admin Higgs Domino Juragan Store, saya ingin bertanya seputar Top Up / Bongkar Chip Higgs Domino.",
      bongkarText: "Halo Admin Higgs Domino Juragan Store, saya ingin konfirmasi Bongkar Chip Higgs Domino."
    }
  },
  banners: [
    {
      id: "official",
      image: "assets/images/home/banner-royal.jpg",
      eyebrow: "Juragan Store Official",
      title: "Top Up & Bongkar Chip Cepat 24 Jam",
      desc: "Layanan resmi Juragan Store untuk Royal Dream & Higgs Domino dengan pembayaran QRIS resmi dan konfirmasi langsung ke Admin.",
      primaryHref: "#royal-dream",
      primaryLabel: "Top Up Sekarang",
      primaryIcon: "bi-gem",
      secondaryHref: "#bongkar",
      secondaryLabel: "Bongkar Chip",
      secondaryIcon: "bi-lightning-charge-fill",
      theme: "gold"
    },
    {
      id: "bongkar-chip",
      image: "assets/images/home/banner-higgs.jpg",
      eyebrow: "Tanpa Biaya Admin",
      title: "Bongkar Chip Langsung Cair Rp 0 Admin",
      desc: "Rate tinggi Royal Dream Rp 57.000/1B & Higgs Domino Rp 50.000/1B. Cair ke DANA, OVO, GoPay, atau rekening bank.",
      primaryHref: "#bongkar",
      primaryLabel: "Bongkar Chip Sekarang",
      primaryIcon: "bi-cash-coin",
      secondaryHref: "",
      secondaryLabel: "",
      secondaryIcon: "",
      theme: "emerald"
    },
    {
      id: "hubungi-admin",
      image: "",
      eyebrow: "Hubungi Admin Resmi • 24/7",
      title: "Butuh Bantuan? Hubungi Admin Resmi Juragan Store",
      desc: "Tim Customer Service kami siap membantu kendala transaksi, cek status pesanan, dan layanan VIP setiap hari.",
      theme: "sky"
    }
  ],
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
    url: "https://tuwklipuzpzeritqfeqd.supabase.co",
    anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR1d2tsaXB1enB6ZXJpdHFmZXFkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg1ODkyMzksImV4cCI6MjExNDE2NTIzOX0.qaxJH_-uCobZHJyy7v34nN2WCAchfaxhWhV1h-obzEg",
    bucket: "payment-proofs"
  },
  storageKey: "juragan_store_transactions_v1",
  gamesMeta: {
    "royal-dream": {
      key: "royal-dream",
      name: "Royal Dream",
      shortName: "RD",
      subtitle: "Koin Emas Royal Dream",
      ratePerB: 57000,
      startPrice: "Rp 10.000",
      cover: "assets/images/home/royal-bg.webp",
      foreground: "assets/images/home/royal-fg.webp",
      icon: "assets/images/home/royal-icon.webp",
      sold: "Terjual 1rb+",
      bongkarTarget: {
        id: "35665980",
        name: "juragan"
      }
    },
    "higgs-domino": {
      key: "higgs-domino",
      name: "Higgs Domino",
      shortName: "HD",
      subtitle: "Kartu & Koin Higgs Domino Island",
      ratePerB: 50000,
      startPrice: "Rp 12.000",
      cover: "assets/images/home/higgs-bg.webp",
      foreground: "assets/images/home/higgs-fg.webp",
      icon: "assets/images/home/higgs-icon.webp",
      sold: "Terjual 3rb+",
      bongkarTarget: {
        id: "1072376929",
        name: "juragan 1"
      }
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
