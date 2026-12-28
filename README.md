## Anggota
| Nama | NIM |
|---|---|
| Refi Wula Dari | 42530021 |
| Maria Stefania Missa | 42530037 |
| Adelia Surya Putri | 42530038 |
| Zintia Adella | 42530036 |

## Pembagian Modul Frontend
| Anggota | Modul | Berkas JS | Fitur |
|---|---|---|---|
| Maria Stefania Missa | Menu | public/js/modul-menu.js | Modal, event delegation, validasi regex, live search, live preview |
| Refi Wula Dari | Pemesanan | public/js/modul-pemesanan.js | Modal, event delegation, validasi regex, live search, estimasi total |
| Adelia Surya Putri | Paket | public/js/modul-paket.js | [isi setelah jadi] |
| Zintia Adella | Pelanggan | public/js/modul-pelanggan.js | [isi setelah jadi] |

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