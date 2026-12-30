export const SEED_NOTIFICATIONS = [
  {
    id: 'ntf-demo-01',
    notif_type: 'promo',
    target_audience: 'all',
    title: 'Promo Pakan & Pasir Kucing Depok Diskon 15%',
    message: 'Gunakan pengiriman Kurir Toko Depok untuk pengantaran di hari yang sama mulai Rp 10.000.',
    action_url: 'toko.html',
    is_published: 1
  },
  {
    id: 'ntf-demo-02',
    notif_type: 'event',
    target_audience: 'buyers',
    title: 'Jakarta Cat Expo 2026 — Tiket Early Bird Dibuka',
    message: 'Dapatkan diskon 20% tiket masuk dan kompetisi grooming di Hall B JCC Senayan.',
    action_url: 'event.html',
    is_published: 1
  },
  {
    id: 'ntf-demo-03',
    notif_type: 'system',
    target_audience: 'sellers',
    title: 'Jam Operasional Rekber & Pencairan Dana',
    message: 'Verifikasi pembayaran & pencairan dana Rekber diproses setiap hari pukul 09.00 - 16.00 WIB.',
    action_url: 'transaksi-rekber.html',
    is_published: 1
  }
] as const;

export const SEED_REPORTS = [
  {
    id: 'rpt-demo-01',
    ticket_code: 'TKT-901241',
    kind: 'listing_report',
    target_ref: 'iklan-bsh-1',
    reporter_name: 'Galih Pratama',
    reporter_phone: '081299007711',
    subject: 'Mohon verifikasi sertifikat pedigree WCF pada iklan BSH',
    message: 'Saya tertarik transaksi lewat Rekber, mohon admin pastikan dokumen pedigree penjual valid.',
    admin_reply: 'Sudah kami konfirmasi dengan Cattery Royal Kemang, sertifikat WCF asli terlampir.',
    status: 'resolved'
  },
  {
    id: 'rpt-demo-02',
    ticket_code: 'TKT-901242',
    kind: 'cs_message',
    target_ref: 'TRX-TOKO-260705',
    reporter_name: 'Andi Pratama',
    reporter_phone: '081288901122',
    subject: 'Tanya jadwal kurir toko ke Cimanggis',
    message: 'Halo min, kalau order sebelum jam 14.00 apakah dikirim hari ini ke Pasir Gunung Selatan?',
    admin_reply: '',
    status: 'open'
  }
] as const;
