# Ladybite 🐞

> **Every bite finds a home.**
> Agen AI yang membantu toko roti dan kafe kecil mengurangi sisa makanan harian tanpa merusak citra *brand*.

**Status:** 🚧 dalam pengembangan. Fitur dan perintah di bawah adalah rancangan versi lomba dan akan diperbarui seiring kode masuk ke repositori.

| | |
|---|---|
| **Kompetisi** | Tech League 2026, cabang *Software Development*, GDGoC IPB |
| **Tema** | *Agentic Era: Human-AI Collaboration in the Digital Economy* |
| **Tim** | [ISI: nama tim]. Anggota ada di bagian [Tim](#tim) |
| **Aplikasi** | [ISI: URL aplikasi] |
| **Video demo** | [ISI: URL video] |

## Tentang Ladybite

Menjelang tutup, pemilik toko harus menghitung sisa, menentukan diskon, dan mencari pembeli dalam waktu singkat. Sebagian mungkin memilih membuang makanan yang masih layak karena khawatir diskon membuat *brand* terlihat murahan.

Ladybite mengurus proses itu dari awal sampai makanan diambil. Agen menyusun rencana, sedangkan **pemilik tetap memutuskan** lewat tombol ACC, Ubah, atau Tolak.

**Pelanggan utama:** pemilik toko roti dan kafe kecil.

## Fitur Utama

1. **Cek sisa dari foto.** Agen menghitung sisa dagangan dari foto etalase, lalu staf mengoreksi dan memastikan makanannya masih layak.
2. **Rencana yang menjaga *brand*.** Agen memilih penawaran tertutup, paket kejutan, donasi, atau diskon terbuka sesuai aturan pemilik.
3. **Persetujuan pemilik.** Penawaran, perubahan harga, donasi, dan *refund* tidak berjalan sebelum di-ACC.
4. **Penyesuaian otomatis.** Jika penawaran belum laku, agen menyusun rencana baru dan meminta ACC lagi.
5. **Pesan, ambil, dan cegah.** Pembeli membayar dalam mode uji dan mengambil pesanan dengan kode QR. Setelah itu, agen menyarankan jumlah produksi berikutnya.

### Alur kerja

```mermaid
flowchart TD
    A[Foto etalase] --> B[Agen menghitung sisa]
    B --> C[Staf mengoreksi dan memastikan kelayakan]
    C --> D[Agen menyusun rencana sesuai aturan brand]
    D --> E{Keputusan pemilik}
    E -->|Ubah atau Tolak| D
    E -->|ACC| F[Penawaran atau donasi dijalankan]
    F --> G{Masih ada sisa?}
    G -->|Ya, masih ada waktu| D
    G -->|Tidak, atau toko tutup| H[Saran produksi berikutnya]
```

### Pembagian peran

| Agen AI | Manusia |
|---|---|
| Membaca foto dan memperkirakan sisa | Mengoreksi jumlah dan memastikan kelayakan makanan |
| Memilih dan menyesuaikan rencana | Menentukan aturan *brand* dan batas diskon |
| Menjalankan tindakan yang sudah disetujui | Memberi ACC, mengubah, atau menolak |

Aturan *brand*, batas diskon, stok, dan persetujuan diperiksa oleh kode di *server*, bukan hanya lewat instruksi kepada AI.

## Dukungan Platform

Ladybite dirancang sebagai *Progressive Web App* (PWA): satu aplikasi yang bisa dibuka di *browser* dan dipasang di perangkat.

| Platform | Cara memakai |
|---|---|
| **Web** | Buka URL aplikasi di *browser* |
| **Windows, macOS, Linux** | Buka di Chrome atau Edge, lalu pilih **Install** |
| **Android** | Buka di Chrome, lalu pilih **Install app** atau **Tambahkan ke layar utama** |
| **iPhone dan iPad** | Buka di Safari, pilih **Share**, lalu **Add to Home Screen** |

## Tech Stack

| Bagian | Teknologi |
|---|---|
| Aplikasi dan API | Next.js 16, React 19, TypeScript |
| Tampilan | Tailwind CSS 4 |
| Basis data | PostgreSQL dengan Drizzle ORM |
| Validasi data | Zod 4 |
| Agen AI | [ISI: model AI, dipilih setelah uji akurasi dan biaya] |
| Pembayaran | Midtrans Sandbox (mode uji, tanpa uang sungguhan) |
| *Deployment* | Vercel |

Versi pasti setiap *library* mengikuti `package.json`.

## Prasyarat Sistem

- Node.js 20.9 atau lebih baru
- npm
- PostgreSQL, lokal atau *cloud*
- API key penyedia model AI
- Akun Midtrans Sandbox untuk mencoba pembayaran

## Environment Variables

Salin `.env.example` menjadi `.env`, lalu isi nilainya. **Jangan pernah mengunggah `.env` ke repositori.**

| Variabel | Kegunaan |
|---|---|
| `DATABASE_URL` | Alamat koneksi PostgreSQL |
| `AI_API_KEY` | API key penyedia model AI |
| `AI_MODEL` | Nama model yang dipakai agen |
| `MIDTRANS_SERVER_KEY` | *Server key* dari Midtrans Sandbox |
| `APP_URL` | Alamat aplikasi, misalnya `http://localhost:3000` |

## Getting Started

> Perintah ini berlaku setelah kode awal aplikasi masuk ke repositori.

```bash
git clone https://github.com/StevenWidinata/ladybite.git
cd ladybite
npm install
cp .env.example .env   # isi nilainya dulu sebelum lanjut
npm run db:migrate
npm run db:seed
npm run dev
```

Di Windows PowerShell, `cp` juga dapat digunakan. Setelah aplikasi berjalan, buka `http://localhost:3000`.

## Contoh Penggunaan

Angka berikut fiktif.

1. **19.00:** staf memotret etalase. Agen menghitung 24 roti, lalu staf mengoreksinya menjadi 23.
2. Agen memperkirakan 15 roti tidak akan terjual dan mengusulkan paket kejutan khusus pelanggan terdaftar.
3. Pemilik menekan **ACC**, lalu penawaran dikirim.
4. **20.15:** baru 9 roti terjual. Agen mengusulkan donasi untuk sisanya dan meminta ACC lagi.
5. Pembeli menunjukkan kode QR di toko, lalu staf memindainya sampai status menjadi **Selesai**.
6. Agen menyarankan jumlah produksi untuk hari berikutnya.

## Akun Demo

| Peran | Akses |
|---|---|
| Pemilik toko | [ISI: tautan atau akun demo] |
| Pembeli | [ISI: tautan atau akun demo] |

Seluruh data toko, pembeli, dan transaksi pada demo adalah data sintetis.

## Tim

| Anggota | GitHub |
|---|---|
| Steven Widinata | [@StevenWidinata](https://github.com/StevenWidinata) |
| Moses Joshua Lesmana | [@moe-mj](https://github.com/moe-mj) |
| Elxinvy Caitlyn Gunawan | [@xin88vy-cloud](https://github.com/xin88vy-cloud) |
| Jonathan Jeheskiel | [@Jonathanjeheskiel](https://github.com/Jonathanjeheskiel) |

## Lisensi dan Acknowledgments

**Lisensi:** MIT. Lihat berkas `LICENSE`.

- Dibuat untuk Tech League 2026 yang diselenggarakan oleh GDGoC IPB.
- Menggunakan *library* sumber terbuka yang tercantum pada bagian Tech Stack, sesuai lisensi masing-masing.
- **Deklarasi AI:** Claude dari Anthropic membantu riset ide, penyusunan dokumentasi, dan akan membantu penulisan serta *debugging* kode. Rincian penggunaannya dicantumkan pada Proposal Teknis dan Surat Pernyataan Orisinalitas.
