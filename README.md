# Ladybite 🐞

> **Every bite finds a home.**
> Agen AI yang membantu toko roti dan kafe kecil mengurangi sisa makanan harian tanpa merusak citra *brand*.

**Status:** 🚧 dalam pengembangan. Tampilan aplikasi untuk ketiga peran sudah bisa dicoba dengan data contoh. Kamera untuk memotret etalase dan memindai kode QR sudah berfungsi, tetapi foto asli belum dibaca AI, jadi jumlahnya diisi staf. Agen AI, login, dan pembayaran masih simulasi, sedangkan bagian *server* belum dibuat.

| | |
|---|---|
| **Kompetisi** | Tech League 2026, cabang *Software Development*, GDGoC IPB |
| **Tema** | *Agentic Era: Human-AI Collaboration in the Digital Economy* |
| **Tim** | [ISI: nama tim]. Anggota ada di bagian [Tim](#tim) |
| **Aplikasi** | [ISI: tautan unduh APK Android] |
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

Ladybite adalah aplikasi HP untuk Android dan iPhone dari satu basis kode. Pemilik, staf, dan pembeli memakai aplikasi yang sama dengan tampilan sesuai peran akun.

| Platform | Cara memakai |
|---|---|
| **Android** | Unduh dan pasang berkas APK |
| **iPhone** | Jalankan dari kode sumber saat pengembangan. Distribusi ke perangkat lain memerlukan akun Apple Developer |

## Tech Stack

| Bagian | Teknologi |
|---|---|
| Aplikasi HP | Expo (React Native), TypeScript |
| *Server* | Supabase Edge Functions |
| Basis data, login, dan foto | Supabase (PostgreSQL, Auth, Storage) |
| Validasi data | Zod |
| Agen AI | [ISI: model AI, dipilih setelah uji akurasi dan biaya] |
| Pembayaran | Midtrans Sandbox (mode uji, tanpa uang sungguhan) |
| Pembuatan APK | EAS Build |

Versi pasti setiap *library* mengikuti `package.json`.

## Prasyarat Sistem

- Node.js versi LTS dan npm
- HP Android, atau emulator dari Android Studio
- Proyek Supabase
- API key penyedia model AI
- Akun Midtrans Sandbox untuk mencoba pembayaran

## Environment Variables

**Jangan pernah mengunggah berkas `.env` ke repositori.**

**Aplikasi.** Salin `.env.example` menjadi `.env`. Nilai berawalan `EXPO_PUBLIC_` ikut terbawa di dalam aplikasi dan bisa dibaca siapa pun, jadi jangan menaruh rahasia di sini.

| Variabel | Kegunaan |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Alamat proyek Supabase |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Kunci publik Supabase |

**Server.** Salin `supabase/functions/.env.example` menjadi `supabase/functions/.env`. Nilai ini hanya disimpan di *server*.

| Variabel | Kegunaan |
|---|---|
| `AI_API_KEY` | API key penyedia model AI |
| `AI_MODEL` | Nama model yang dipakai agen |
| `MIDTRANS_SERVER_KEY` | *Server key* dari Midtrans Sandbox |

## Getting Started

### Mencoba tampilan aplikasi

Belum memerlukan berkas `.env`, Supabase, atau API key.

```bash
git clone https://github.com/StevenWidinata/ladybite.git
cd ladybite
npm install

npm run web     # buka di browser, tampilan menyesuaikan lebar layar
npm start       # pindai kode QR dengan Expo Go di HP
```

Pilih peran di layar pertama. **Mode demo** di layar yang sama dipakai untuk memajukan jam, mencoba foto contoh yang gagal dibaca, atau mengulang dari 19.00.

Kamera di browser hanya terbuka lewat `localhost` atau `https`. Pesanan masih tersimpan di satu perangkat, jadi kode QR yang dipindai harus berasal dari pesanan yang dibuat di perangkat yang sama.

```bash
npm test             # aturan toko, stok, dan persetujuan
npm run typecheck
```

### Menjalankan versi lengkap

> Perintah ini berlaku setelah bagian *server* masuk ke repositori.

```bash
# isi kedua berkas .env sebelum lanjut
cp .env.example .env
cp supabase/functions/.env.example supabase/functions/.env

# siapkan server
npx supabase login
npx supabase link
npx supabase db push --include-seed
npx supabase secrets set --env-file supabase/functions/.env
npx supabase functions deploy

# jalankan di HP Android yang tersambung USB, atau di emulator
npx expo run:android
```

Perintah terakhir memerlukan Android Studio (Android SDK) dan JDK.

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
- **Deklarasi AI:** Claude dari Anthropic membantu riset ide, penyusunan dokumentasi, desain tampilan dan maskot, serta penulisan dan *debugging* kode. Rincian penggunaannya dicantumkan pada Proposal Teknis dan Surat Pernyataan Orisinalitas.
