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
  // Kontak fallback umum
  wa: {
    number: "6282375570067",
    display: "0823-7557-0067",
    csText: "Halo Admin Juragan Store, saya ingin bertanya seputar Top Up / Transaksi.",
    bongkarText: "Halo Admin Juragan Store, saya ingin konfirmasi Bongkar Chip."
  },
  // Kontak Admin terpisah untuk Royal Dream dan Higgs Domino.
  // Ganti `number` (format 628xxxxxxxxxx) dan `display` sesuai masing-masing admin.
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
      number: "6282375570067",
      display: "0823-7557-0067",
      csText: "Halo Admin Higgs Domino Juragan Store, saya ingin bertanya seputar Top Up / Bongkar Chip Higgs Domino.",
      bongkarText: "Halo Admin Higgs Domino Juragan Store, saya ingin konfirmasi Bongkar Chip Higgs Domino."
    }
  },
  banners: [
    {
      id: "royal-dream",
      image: "assets/images/home/banner-royal.jpg",
      eyebrow: "Royal Dream • Tanpa Biaya Admin",
      title: "Top Up Royal Dream Mulai Rp 8.000",
      desc: "100M sampai 1B tanpa biaya admin apa pun. Harga transparan, proses cepat 24 jam, konfirmasi langsung ke Admin Royal Dream.",
      primaryHref: "#royal-dream",
      primaryLabel: "Top Up Royal Dream",
      primaryIcon: "bi-gem",
      secondaryHref: "#bongkar",
      secondaryLabel: "Bongkar Rp 57k/1B",
      secondaryIcon: "bi-lightning-charge-fill",
      theme: "gold"
    },
    {
      id: "higgs-domino",
      image: "assets/images/home/banner-higgs.jpg",
      eyebrow: "Higgs Domino Island • Tanpa Admin",
      title: "Top Up Higgs Domino Mulai Rp 10.000",
      desc: "List harga terbaru 100M sampai 1B super hemat tanpa biaya admin. Langsung diproses oleh Admin khusus Higgs Domino.",
      primaryHref: "#higgs-domino",
      primaryLabel: "Top Up Higgs Domino",
      primaryIcon: "bi-suit-spade-fill",
      secondaryHref: "#bongkar",
      secondaryLabel: "Bongkar Rp 50k/1B",
      secondaryIcon: "bi-lightning-charge-fill",
      theme: "emerald"
    },
    {
      id: "bongkar-chip",
      image: "",
      eyebrow: "Rate Bongkar Terbaru • Rp 0 Admin",
      title: "Bongkar Chip Langsung Cair Tanpa Potongan Admin",
      desc: "Royal Dream Rp 57.000 / 1B dan Higgs Domino Rp 50.000 / 1B. Pencairan cepat ke DANA, OVO, GoPay, ShopeePay, dan rekening bank.",
      primaryHref: "#bongkar",
      primaryLabel: "Mulai Bongkar Chip",
      primaryIcon: "bi-cash-coin",
      secondaryHref: "#transaksi",
      secondaryLabel: "Cek Transaksi",
      secondaryIcon: "bi-receipt",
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
      startPrice: "Rp 8.000",
      cover: "assets/images/home/royal-bg.webp",
      foreground: "assets/images/home/royal-fg.webp",
      icon: "assets/images/home/royal-icon.webp",
      sold: "Terjual 1rb+"
    },
    "higgs-domino": {
      key: "higgs-domino",
      name: "Higgs Domino",
      shortName: "HD",
      subtitle: "Kartu & Koin Higgs Domino Island",
      ratePerB: 50000,
      startPrice: "Rp 10.000",
      cover: "assets/images/home/higgs-bg.webp",
      foreground: "assets/images/home/higgs-fg.webp",
      icon: "assets/images/home/higgs-icon.webp",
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
