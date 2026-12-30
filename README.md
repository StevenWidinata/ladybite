# Ladybite 🐞

> **Every bite finds a home.**
> Agen AI yang membantu toko roti dan kafe kecil mengurangi sisa makanan harian tanpa merusak citra *brand*.

**Status:** 🚧 dalam pengembangan. Tampilan aplikasi untuk ketiga peran sudah bisa dicoba dengan data contoh. AI menghitung roti dari foto etalase, lalu staf mengoreksinya. Kode QR pesanan bisa dipindai dengan kamera. Agen AI menyusun rencana lewat *tool calling* di *server* kecil yang untuk sementara dijalankan di komputer sendiri. Data malam ini dan riwayatnya tersimpan di perangkat. Layar masuk dan daftar sudah ada tetapi belum aktif, pembayaran masih simulasi, dan basis data belum dipasang.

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
5. **Pesan, ambil, dan cegah.** Pembeli membayar dalam mode uji dan mengambil pesanan dengan kode QR. Setelah itu, aplikasi menyarankan jumlah produksi berikutnya.
6. **Kabar roti murah.** Pembeli yang mengizinkan mendapat notifikasi saat penawaran di-ACC. Untuk sekarang hanya di perangkat yang sama, selama aplikasi terbuka.
7. **Dampak dan riwayat.** Setiap malam yang selesai dicatat: roti terjual, didonasikan, tersisa, uang yang kembali, dan perkiraan emisi. Data contoh ditandai dan tidak dicampur dengan data toko.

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

Aturan *brand*, batas diskon, dan stok diperiksa oleh kode di *server* saat agen mengajukan rencana, lalu diperiksa lagi di aplikasi sebelum dan saat pemilik menekan ACC. Instruksi kepada AI saja tidak pernah dianggap cukup.

### Cara kerja agen

Model memilih sendiri alat yang dipakai dan urutannya. Setiap pemanggilan alat tampil di layar pemilik pada bagian **Langkah agen**.

| Alat | Kegunaan |
|---|---|
| `get_time_to_close` | Sisa waktu sampai toko tutup |
| `get_leftovers` | Roti yang berisiko sisa atau belum terjual |
| `get_brand_rules` | Batas diskon, harga terendah, dan jenis rencana yang diizinkan |
| `get_sales_history` | Perkiraan roti yang biasanya masih laku |
| `get_offer_status` | Hasil penawaran yang sedang berjalan |
| `get_owner_feedback` | Usulan yang ditolak pemilik dan alasannya |
| `list_donation_partners` | Penerima donasi |
| `propose_plan` | Mengajukan rencana. Jika melanggar aturan, alasannya dikembalikan supaya agen memperbaikinya |
| `report_no_plan` | Melaporkan bahwa aturan tidak mengizinkan rencana apa pun |

Penghitung foto memakai alat `report_count`. Roti yang meragukan ditandai supaya staf menghitungnya lagi, dan foto yang gelap, buram, atau tanpa roti ditolak alih-alih ditebak. Foto dikecilkan di HP sebelum dikirim dan tidak disimpan oleh *server* Ladybite.

Tidak ada alat untuk mengubah harga, stok, atau penawaran, jadi agen tidak bisa menjalankan apa pun tanpa ACC. Jika AI tidak bisa dihubungi, pemilik dapat mencoba lagi atau memakai rencana cadangan dari aturan tetap, yang ditandai bukan buatan AI.

### Cara menghitung dampak

- **Roti selamat** adalah roti berisiko sisa yang akhirnya terjual atau didonasikan. Pembelian dari pembeli simulasi mode demo disebutkan terpisah di layar.
- **Saran produksi** adalah rata-rata produksi maksimal 7 malam terakhir dikurangi 60% rata-rata sisanya. Pemilik tetap harus menekan ACC.
- **Emisi** adalah perkiraan kasar: jumlah roti selamat × 60 g (asumsi kami) × 977 g CO2e per 800 g roti. Angka 977 g adalah batas bawah dari [Espinoza-Orias dkk. (2011)](https://doi.org/10.1007/s11367-011-0271-0) untuk roti tawar di Inggris.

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
| Agen AI | Gemini 3 Flash lewat Interactions API, dengan Gemini 3.1 Flash-Lite dan 3.5 Flash-Lite sebagai cadangan |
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
| `EXPO_PUBLIC_AGENT_URL` | Alamat *server* agen. Boleh kosong saat mencoba di browser pada komputer yang sama |
| `EXPO_PUBLIC_SUPABASE_URL` | Alamat proyek Supabase |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Kunci publik Supabase |

**Server.** Salin `supabase/functions/.env.example` menjadi `supabase/functions/.env`. Nilai ini hanya disimpan di *server*.

| Variabel | Kegunaan |
|---|---|
| `AI_API_KEY` | API key Gemini dari [Google AI Studio](https://aistudio.google.com/apikey) |
| `AI_MODEL` | Model utama lalu cadangannya, dipisah koma. Kosong berarti memakai bawaan |
| `ALLOWED_ORIGINS` | Alamat web yang boleh memakai agen. Kosong berarti hanya `localhost` |
| `MIDTRANS_SERVER_KEY` | *Server key* dari Midtrans Sandbox |

## Getting Started

### Mencoba tampilan aplikasi

Belum memerlukan Supabase. Tanpa API key semua layar tetap bisa dicoba, tetapi staf menghitung sendiri dan rencananya memakai rencana cadangan.

```bash
git clone https://github.com/StevenWidinata/ladybite.git
cd ladybite
npm install

npm run web     # buka di browser, tampilan menyesuaikan lebar layar
npm start       # pindai kode QR dengan Expo Go di HP
```

Untuk menyalakan agen AI, isi `AI_API_KEY`, lalu jalankan *server*-nya di terminal kedua:

```bash
cp supabase/functions/.env.example supabase/functions/.env
npm run agent
```

Saat mencoba di HP, jalankan `HOST=0.0.0.0 npm run agent` dan isi `EXPO_PUBLIC_AGENT_URL` dengan `http://<alamat IP komputer>:8787/agent`.

Pilih peran di layar pertama. **Mode demo** di layar yang sama dipakai untuk memajukan jam, mencoba foto contoh yang terlalu gelap, atau mengulang dari 19.00. Riwayat malam tetap tersimpan saat mengulang, dan bisa dihapus di halaman **Dampak**.

Kamera di browser hanya terbuka lewat `localhost` atau `https`. Pesanan masih tersimpan di satu perangkat, jadi kode QR yang dipindai harus berasal dari pesanan yang dibuat di perangkat yang sama.

```bash
npm test             # aturan toko, stok, persetujuan, dan agen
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
