# Aplikasi Pemesanan Paket Katering

UAS Pemrograman Web - Milestone 1: Modernisasi Frontend Interaktif (ES6+ & DOM).
Pengembangan dari proyek UTS: Express, EJS (SSR), MySQL, arsitektur MVC.

Repositori: https://github.com/zintiaadella07/pemweb-uas-kelompok-04

## 1. Identitas Proyek & Tim

- **Judul aplikasi:** Aplikasi Pemesanan Paket Katering
- **Kelompok:** 4
- **Mata kuliah:** Pemrograman Web, Semester Ganjil 2026/2027

| No | Nama Lengkap | NIM |
|---|---|---|
| 1 | Zintia Adella | 42530036 |
| 2 | Refi Wula Dari | 42530021 |
| 3 | Maria Stefania Missa | 42530037 |
| 4 | Adelia Surya Putri | 42530038 |

## 2. Pembagian Modul Frontend Anggota

| Anggota | Modul | Berkas JS | Fitur Interaktivitas DOM / Regex |
|---|---|---|---|
| Maria Stefania Missa | Menu | `public/js/modul-menu.js` | Custom modal hapus & detail (`classList`; tutup via Batal, klik luar, Escape), toast, event delegation `<tbody>` dengan `closest()`, validasi Regex real-time (`input` & `submit`, pesan galat via `textContent`), live search + filter kategori + penghitung data, live preview harga/gambar/jumlah karakter |
| Refi Wula Dari | Pemesanan | `public/js/modul-pemesanan.js` | Custom modal, event delegation dengan `closest()`, validasi Regex real-time (`input` & `submit`, `textContent`), live search, pratinjau pesanan |
| Adelia Surya Putri | Paket | `public/js/modul-paket.js` | Custom modal, event delegation dengan `closest()`, validasi Regex real-time (`input` & `submit`, `textContent`), live search |
| Zintia Adella | Pelanggan | `public/js/modul-pelanggan.js` | Custom modal hapus & detail (`classList`; tutup via Batal, klik luar, Escape), toast, event delegation `<tbody>` dengan `closest()`, validasi Regex real-time pada form tambah/edit (`input` & `submit`, pesan galat via `textContent`), live search (nama, HP, email, alamat) + penghitung data tampil, live preview kartu pelanggan + penghitung karakter alamat |

Berkas bersama: `public/css/ui-kit.css` (gaya modal, toast, validasi) dan `views/partials/ui-modal.ejs` (markup modal & toast).

## 3. Panduan Instalasi Lokal

1. Clone repositori, lalu masuk ke foldernya.
2. Pasang dependensi: `npm install`
3. Salin `.env.example` menjadi `.env`, lalu isi `DB_USER` dan `DB_PASSWORD` sesuai MySQL lokal.
4. Impor database: `mysql -u root -p < database.sql` (tanpa `-p` jika root tidak memakai password).
5. Jalankan: `npm run dev` (atau `npm start`), lalu buka http://localhost:3000

## Struktur proyek

- `config/` koneksi MySQL (connection pool)
- `controllers/` logika tiap modul
- `models/` query SQL (prepared statement)
- `routes/` pemetaan URL
- `views/` tampilan EJS (`partials/` untuk header, navbar, footer, modal)
- `public/` CSS, JavaScript sisi klien (`public/js/`), dan gambar
- `docs/` ERD
- `database.sql` skema tabel dan data sampel

## Alur kerja Git

- Cabang: `main` (stabil), `development` (integrasi), dan `feature/frontend-[modul]-[nama-anggota]` per anggota.
- Semua perubahan masuk ke `development` lewat Pull Request, tidak langsung ke `main`.
- Pesan commit memakai Conventional Commits, contoh: `feat(menu): add custom delete modal`.
- Jangan commit `.env` dan `node_modules/`.
HEAD
## 4. Dokumentasi API Menu (Milestone 2)

Modul Menu menggunakan REST API dengan format respons JSON
`sukses` dan `pesan`.

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | /api/menu | Mengambil seluruh data menu |
| GET | /api/menu/:id | Mengambil detail menu |
| POST | /api/menu | Menambahkan menu |
| PUT | /api/menu/:id | Memperbarui menu |
| DELETE | /api/menu/:id | Menghapus menu |

### Fitur Interaktif

- Tambah dan edit menu menggunakan Fetch API tanpa reload halaman.
- Modal konfirmasi penghapusan menu.
- Modal detail menu.
- Notifikasi toast untuk respons berhasil dan gagal.
- Preview gambar dan harga menu.
- Penggunaan format respons JSON `sukses` dan `pesan`.
=======

---

# Milestone 2: REST API & Fetch API

## Kontrak API Pelanggan (Zintia Adella, 42530036)

| Method | Endpoint | Fungsi | Status |
|---|---|---|---|
| GET | `/api/pelanggan?q=` | Daftar dan pencarian | 200, 500 |
| GET | `/api/pelanggan/:id` | Detail | 200, 404, 500 |
| POST | `/api/pelanggan` | Tambah | 201, 400, 500 |
| PUT | `/api/pelanggan/:id` | Ubah | 200, 400, 404, 500 |
| DELETE | `/api/pelanggan/:id` | Hapus | 200, 404, 409, 500 |

Status 409: pelanggan masih memiliki pemesanan.

Contoh body POST dan PUT:

```json
{"nama":"Ni Made Ayu","no_hp":"081234567801","email":"ayu@example.com","alamat":"Denpasar"}
```

Contoh respons sukses (GET `/api/pelanggan/1`):

```json
{"sukses":true,"pesan":"Data berhasil dimuat","data":{"id_pelanggan":1,"nama_pelanggan":"Ni Made Ayu","no_telepon":"081234567801","email":"ayu@example.com","alamat":"Jl. Sunset Road No. 12, Denpasar"}}
```

Contoh respons galat:

```json
{"sukses":false,"pesan":"Pelanggan tidak ditemukan."}
```

## Public REST API Eksternal

- **Nama:** Open-Meteo (gratis, tanpa API key)
- **URL:** `https://api.open-meteo.com/v1/forecast`
- **Alasan:** membantu merencanakan pengantaran katering di Denpasar saat hujan.
- **Cara kerja:** dipanggil langsung dari client (`public/js/cuaca.js`), dengan status loading, pesan galat, dan tombol coba lagi.

## Pengujian API

Jalankan `npm run dev`, lalu uji dengan Thunder Client atau Postman, contoh: `GET http://localhost:3000/api/pelanggan`

## Kontrak API Pemesanan (Refi Wula Dari, 42530021)

| Method | Endpoint | Fungsi | Status |
|---|---|---|---|
| GET | `/api/pemesanan?q=&status=` | Daftar, pencarian, filter | 200, 500 |
| GET | `/api/pemesanan/:id` | Detail beserta isi paket | 200, 404, 500 |
| POST | `/api/pemesanan` | Tambah | 201, 400, 500 |
| PUT | `/api/pemesanan/:id` | Ubah | 200, 400, 404, 500 |
| DELETE | `/api/pemesanan/:id` | Hapus | 200, 404, 500 |
| POST | `/api/pemesanan/:id/bukti` | Upload bukti (multipart, field `bukti_pembayaran`) | 200, 400, 404, 500 |

Total harga dihitung di server. Contoh body POST dan PUT:

```json
{"id_pelanggan":"1","id_paket":"1","tanggal_acara":"2027-01-10","jumlah_paket":"2","status_pembayaran":"lunas","metode_pembayaran":"transfer"}
```

Contoh respons sukses (POST):

```json
{"sukses":true,"pesan":"Pemesanan berhasil ditambahkan","data":{"id_pemesanan":6,"nama_pelanggan":"Ni Made Ayu","nama_paket":"Paket Hemat","jumlah_paket":2,"total_harga":"500000.00","status_pembayaran":"lunas"}}
```

Contoh respons galat:

```json
{"sukses":false,"pesan":"Pemesanan tidak ditemukan."} 
```

## Kontrak API Paket (Adelia Surya Putri, 42530038)

| Method | Endpoint | Fungsi | Status |
|---|---|---|---|
| GET | `/api/paket?q=` | Daftar dan pencarian | 200, 500 |
| GET | `/api/paket/:id` | Detail | 200, 404, 500 |
| POST | `/api/paket` | Tambah | 201, 400, 500 |
| PUT | `/api/paket/:id` | Ubah | 200, 400, 404, 500 |
| DELETE | `/api/paket/:id` | Hapus | 200, 404, 409, 500 |

Contoh body POST dan PUT:

```json
{"nama_paket":"Paket Tes","deskripsi":"Contoh","harga":"100000","kapasitas":"10","tersedia":"1"}
```

Contoh respons sukses:

```json
{"sukses":true,"pesan":"Paket berhasil ditambahkan.","insertId":4,"data":{"id":4,"nama_paket":"Paket Tes","harga":"100000.00","kapasitas":10,"tersedia":1}}
```

Contoh respons galat:

```json
{"sukses":false,"pesan":"Paket tidak ditemukan."}
```
>>>>>>> origin/development
