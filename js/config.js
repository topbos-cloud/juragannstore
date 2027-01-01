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
  // QRIS terpisah untuk Royal Dream dan Higgs Domino.
  // Upload gambar QRIS masing-masing ke folder assets/images/ lalu ubah nama file & data di bawah.
  qrisByGame: {
    "royal-dream": {
      image: "assets/images/qris-juragan-store.png", // ganti misalnya: assets/images/qris-royal-dream.png
      downloadName: "QRIS-ROYAL-DREAM.png",
      merchantName: "STORE, DIGITAL & KREATIF",
      nmid: "ID1026601437159"
    },
    "higgs-domino": {
      image: "assets/images/qris-juragan-store.png", // ganti misalnya: assets/images/qris-higgs-domino.png
      downloadName: "QRIS-HIGGS-DOMINO.png",
      merchantName: "STORE, DIGITAL & KREATIF",
      nmid: "ID1026601437159"
    }
  },
  // Kontak utama (ikon WhatsApp kanan bawah & default) — sekaligus Admin Higgs Domino
  wa: {
    number: "6288241080036",
    display: "0882-4108-0036",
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
      number: "6288241080036",
      display: "0882-4108-0036",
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
  turnstile: {
    // Opsional: isi dengan Site Key dari Cloudflare Dashboard -> Turnstile.
    // Biarkan kosong ("") jika belum mengaktifkan Turnstile.
    siteKey: "0x4AAAAAAHNFx8sniQzR_Irz"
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
      startPrice: "Rp 10.000",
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
    { id: "DANA", name: "DANA", sub: "Instruksi otomatis DANA" },
    { id: "OVO", name: "OVO", sub: "Instruksi otomatis OVO" },
    { id: "GoPay", name: "GoPay", sub: "Instruksi otomatis GoPay" },
    { id: "ShopeePay", name: "ShopeePay", sub: "Instruksi otomatis ShopeePay" },
    { id: "BANK", name: "Transfer Bank", sub: "Pilih BCA / BRI / Mandiri / BNI" }
  ],
  paymentBanks: [
    { id: "BCA", name: "Bank BCA", shortName: "BCA", sub: "Bank Central Asia" },
    { id: "BRI", name: "Bank BRI", shortName: "BRI", sub: "Bank Rakyat Indonesia" },
    { id: "Mandiri", name: "Bank Mandiri", shortName: "Mandiri", sub: "Bank Mandiri" },
    { id: "BNI", name: "Bank BNI", shortName: "BNI", sub: "Bank Negara Indonesia" }
  ],
  // Ganti nomor rekening / e-wallet dan atas nama di bawah dengan data asli Anda
  paymentAccounts: {
    DANA: {
      label: "DANA",
      type: "ewallet",
      number: "0857-8307-5805",
      holder: "Muhammad Rizky",
      color: "#118EEA",
      note: "Buka aplikasi DANA → Kirim → Masukkan nomor di atas & transfer sesuai nominal."
    },
    OVO: {
      label: "OVO",
      type: "ewallet",
      number: "0851-2321-5626",
      holder: "JURAGAN STORE",
      color: "#4C3494",
      note: "Buka aplikasi OVO → Transfer → Ke Sesama OVO → Masukkan nomor & nominal pas."
    },
    GoPay: {
      label: "GoPay",
      type: "ewallet",
      number: "0857-8307-5805",
      holder: "Muhammad Rizky",
      color: "#00AED6",
      note: "Buka aplikasi Gojek/GoPay → Bayar/Kirim → Masukkan nomor & nominal pas."
    },
    ShopeePay: {
      label: "ShopeePay",
      type: "ewallet",
      number: "0851-2321-5626",
      holder: "JURAGAN STORE",
      color: "#EE4D2D",
      note: "Buka aplikasi Shopee → ShopeePay → Transfer ke Kontak/Nomor → Masukkan nominal pas."
    },
    BCA: {
      label: "Bank BCA",
      type: "bank",
      number: "ISI-NO-REK-BCA",
      holder: "JURAGAN STORE",
      color: "#005CAA",
      note: "Buka m-BCA / KlikBCA / ATM → Transfer ke Rekening BCA di atas sesuai nominal."
    },
    BRI: {
      label: "Bank BRI",
      type: "bank",
      number: "ISI-NO-REK-BRI",
      holder: "JURAGAN STORE",
      color: "#00529C",
      note: "Buka BRImo / ATM BRI → Transfer ke Rekening BRI di atas sesuai nominal."
    },
    Mandiri: {
      label: "Bank Mandiri",
      type: "bank",
      number: "1100023746396",
      holder: "Muhammad Rizky",
      color: "#003D79",
      note: "Buka Livin' by Mandiri / ATM → Transfer ke Rekening Mandiri di atas sesuai nominal."
    },
    BNI: {
      label: "Bank BNI",
      type: "bank",
      number: "ISI-NO-REK-BNI",
      holder: "JURAGAN STORE",
      color: "#F15A22",
      note: "Buka BNI Mobile / wondr / ATM → Transfer ke Rekening BNI di atas sesuai nominal."
    }
  },
  // Rekening / e-wallet terpisah untuk Royal Dream dan Higgs Domino.
  // Ubah nomor & atas nama di masing-masing game sesuai kebutuhan.
  // Jika ada metode yang tidak ditulis di sini, sistem otomatis memakai paymentAccounts di atas.
  paymentAccountsByGame: {
    "royal-dream": {
      DANA: {
        label: "DANA",
        type: "ewallet",
        number: "0857-8307-5805",
        holder: "Muhammad Rizky",
        color: "#118EEA",
        note: "Buka aplikasi DANA → Kirim → Masukkan nomor di atas & transfer sesuai nominal."
      },
      OVO: {
        label: "OVO",
        type: "ewallet",
        number: "0851-2321-5626",
        holder: "JURAGAN STORE",
        color: "#4C3494",
        note: "Buka aplikasi OVO → Transfer → Ke Sesama OVO → Masukkan nomor & nominal pas."
      },
      GoPay: {
        label: "GoPay",
        type: "ewallet",
        number: "0857-8307-5805",
        holder: "Muhammad Rizky",
        color: "#00AED6",
        note: "Buka aplikasi Gojek/GoPay → Bayar/Kirim → Masukkan nomor & nominal pas."
      },
      ShopeePay: {
        label: "ShopeePay",
        type: "ewallet",
        number: "0851-2321-5626",
        holder: "JURAGAN STORE",
        color: "#EE4D2D",
        note: "Buka aplikasi Shopee → ShopeePay → Transfer ke Kontak/Nomor → Masukkan nominal pas."
      },
      BCA: {
        label: "Bank BCA",
        type: "bank",
        number: "ISI-NO-REK-BCA",
        holder: "JURAGAN STORE",
        color: "#005CAA",
        note: "Buka m-BCA / KlikBCA / ATM → Transfer ke Rekening BCA di atas sesuai nominal."
      },
      BRI: {
        label: "Bank BRI",
        type: "bank",
        number: "ISI-NO-REK-BRI",
        holder: "JURAGAN STORE",
        color: "#00529C",
        note: "Buka BRImo / ATM BRI → Transfer ke Rekening BRI di atas sesuai nominal."
      },
      Mandiri: {
        label: "Bank Mandiri",
        type: "bank",
        number: "1100023746396",
        holder: "Muhammad Rizky",
        color: "#003D79",
        note: "Buka Livin' by Mandiri / ATM → Transfer ke Rekening Mandiri di atas sesuai nominal."
      },
      BNI: {
        label: "Bank BNI",
        type: "bank",
        number: "ISI-NO-REK-BNI",
        holder: "JURAGAN STORE",
        color: "#F15A22",
        note: "Buka BNI Mobile / wondr / ATM → Transfer ke Rekening BNI di atas sesuai nominal."
      }
    },
    "higgs-domino": {
      DANA: {
        label: "DANA",
        type: "ewallet",
        number: "0857-8307-5805", // ganti dengan nomor DANA khusus Higgs Domino
        holder: "Muhammad Rizky",
        color: "#118EEA",
        note: "Buka aplikasi DANA → Kirim → Masukkan nomor di atas & transfer sesuai nominal."
      },
      OVO: {
        label: "OVO",
        type: "ewallet",
        number: "0851-2321-5626", // ganti dengan nomor OVO khusus Higgs Domino
        holder: "JURAGAN STORE",
        color: "#4C3494",
        note: "Buka aplikasi OVO → Transfer → Ke Sesama OVO → Masukkan nomor & nominal pas."
      },
      GoPay: {
        label: "GoPay",
        type: "ewallet",
        number: "0857-8307-5805", // ganti dengan nomor GoPay khusus Higgs Domino
        holder: "Muhammad Rizky",
        color: "#00AED6",
        note: "Buka aplikasi Gojek/GoPay → Bayar/Kirim → Masukkan nomor & nominal pas."
      },
      ShopeePay: {
        label: "ShopeePay",
        type: "ewallet",
        number: "0851-2321-5626", // ganti dengan nomor ShopeePay khusus Higgs Domino
        holder: "JURAGAN STORE",
        color: "#EE4D2D",
        note: "Buka aplikasi Shopee → ShopeePay → Transfer ke Kontak/Nomor → Masukkan nominal pas."
      },
      BCA: {
        label: "Bank BCA",
        type: "bank",
        number: "ISI-NO-REK-BCA",
        holder: "JURAGAN STORE",
        color: "#005CAA",
        note: "Buka m-BCA / KlikBCA / ATM → Transfer ke Rekening BCA di atas sesuai nominal."
      },
      BRI: {
        label: "Bank BRI",
        type: "bank",
        number: "ISI-NO-REK-BRI",
        holder: "JURAGAN STORE",
        color: "#00529C",
        note: "Buka BRImo / ATM BRI → Transfer ke Rekening BRI di atas sesuai nominal."
      },
      Mandiri: {
        label: "Bank Mandiri",
        type: "bank",
        number: "1100023746396", // ganti dengan rekening Mandiri khusus Higgs Domino
        holder: "Muhammad Rizky",
        color: "#003D79",
        note: "Buka Livin' by Mandiri / ATM → Transfer ke Rekening Mandiri di atas sesuai nominal."
      },
      BNI: {
        label: "Bank BNI",
        type: "bank",
        number: "ISI-NO-REK-BNI",
        holder: "JURAGAN STORE",
        color: "#F15A22",
        note: "Buka BNI Mobile / wondr / ATM → Transfer ke Rekening BNI di atas sesuai nominal."
      }
    }
  }
};
