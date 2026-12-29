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
    number: "6288241080036",
    display: "0882-4108-0036",
    csText: "Halo Admin Juragan Store, saya ingin bertanya seputar Top Up / Transaksi.",
    bongkarText: "Halo Admin Juragan Store, saya ingin konfirmasi Bongkar Chip."
  },
  telegram: {
    enabled: true,
    // Mode "webhook" (direkomendasikan): kirim ke backend relay agar BOT_TOKEN aman.
    // Mode "direct" (hanya untuk testing pribadi): kirim langsung ke Telegram Bot API.
    mode: "webhook",
    webhookUrl: "https://juragannstore.vercel.app",
    botToken: "9254808324:AAFKqe-XY7bvewHky_bfbdMbPVbeBAvaCP4",
    chatId: ""
  },
  storageKey: "juragan_store_transactions_v1",
  gamesMeta: {
    "royal-dream": {
      key: "royal-dream",
      name: "Royal Dream",
      subtitle: "Koin Emas Royal Dream",
      ratePerB: 57000,
      Id: 35665980,
      cover: "assets/images/game-royal-dream.svg",
      sold: "Terjual 1rb+"
    },
    "higgs-domino": {
      key: "higgs-domino",
      name: "Higgs Domino",
      subtitle: "Kartu & Koin Higgs Domino",
      ratePerB: 50000,
      Id: 1050264869,
      cover: "assets/images/game-higgs-domino.svg",
      sold: "Terjual 3rb+"
    }
  },
  paymentMethods: [
    { id: "QRIS", name: "QRIS All Payment", sub: "Scan semua e-wallet & bank" },
    { id: "DANA", name: "DANA", sub: "088241080036" },
    { id: "OVO", name: "OVO", sub: "088241080036" },
    { id: "GoPay", name: "GoPay", sub: "088241080036" },
    { id: "ShopeePay", name: "ShopeePay", sub: "088241080036" },
    { id: "BCA", name: "Transfer Bank", sub: "BCA / BRI / Mandiri" }
  ]
};
