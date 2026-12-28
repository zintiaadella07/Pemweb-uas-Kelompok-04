const express = require('express');
const db = require('../config/db'); // SESUAIKAN dengan require db di paketController.js
const { uploadGambarPaket } = require('../middleware/upload');

const router = express.Router();

const kirim = (res, status, pesan, extra = {}) =>
  res.status(status).json({ sukses: status < 400, pesan, ...extra });

// Bungkus handler: error asli dicatat di server, klien hanya menerima pesan umum
const aman = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    console.error(err);
    kirim(res, 500, 'Terjadi kesalahan pada server.');
  }
};

const cari = async (id) => {
  const [rows] = await db.query('SELECT * FROM paket WHERE id = ?', [id]);
  return rows[0];
};

function validasi(body = {}) {
  const data = {
    nama_paket: String(body.nama_paket || '').trim(),
    deskripsi: String(body.deskripsi || '').trim(),
    harga: Number(body.harga),
    kapasitas: Number(body.kapasitas),
    tersedia: String(body.tersedia) === '0' ? 0 : 1,
  };
  let galat = '';
  if (!data.nama_paket || data.nama_paket.length > 100) galat = 'Nama paket wajib diisi, maksimal 100 karakter.';
  else if (/[<>]/.test(data.deskripsi)) galat = 'Deskripsi tidak boleh memuat < atau >.';
  else if (!(data.harga > 0 && data.harga < 100000000)) galat = 'Harga harus angka lebih dari 0.';
  else if (!(Number.isInteger(data.kapasitas) && data.kapasitas >= 1 && data.kapasitas <= 99999)) galat = 'Kapasitas harus angka bulat minimal 1.';
  return { data, galat };
}

router.get('/', aman(async (req, res) => {
  const q = String(req.query.q || '').trim();
  const [rows] = await db.query('SELECT * FROM paket WHERE nama_paket LIKE ? ORDER BY id', [`%${q}%`]);
  kirim(res, 200, 'Data berhasil dimuat', { total: rows.length, data: rows });
}));

router.get('/:id', aman(async (req, res) => {
  const paket = await cari(req.params.id);
  if (!paket) return kirim(res, 404, 'Paket tidak ditemukan.');
  kirim(res, 200, 'Data berhasil dimuat', { data: paket });
}));

router.post('/', uploadGambarPaket, aman(async (req, res) => {
  const { data, galat } = validasi(req.body);
  if (galat) return kirim(res, 400, galat);
  const [hasil] = await db.query(
    'INSERT INTO paket (nama_paket, deskripsi, harga, kapasitas, tersedia, gambar) VALUES (?, ?, ?, ?, ?, ?)',
    [data.nama_paket, data.deskripsi, data.harga, data.kapasitas, data.tersedia, req.file ? req.file.filename : null]
  );
  kirim(res, 201, 'Paket berhasil ditambahkan.', { insertId: hasil.insertId, data: await cari(hasil.insertId) });
}));

router.post('/', uploadGambarPaket, aman(async (req, res) => {
  if (req.uploadError) return kirim(res, 400, req.uploadError);
  const { data, galat } = validasi(req.body);

router.put('/:id', uploadGambarPaket, aman(async (req, res) => {
  const lama = await cari(req.params.id);
  if (!lama) return kirim(res, 404, 'Paket tidak ditemukan.');
  const { data, galat } = validasi(req.body);
  if (galat) return kirim(res, 400, galat);
  await db.query(
    'UPDATE paket SET nama_paket = ?, deskripsi = ?, harga = ?, kapasitas = ?, tersedia = ?, gambar = ? WHERE id = ?',
    [data.nama_paket, data.deskripsi, data.harga, data.kapasitas, data.tersedia, req.file ? req.file.filename : lama.gambar, lama.id]
  );
  kirim(res, 200, 'Paket berhasil diperbarui.', { data: await cari(lama.id) });
}));

router.put('/:id', uploadGambarPaket, aman(async (req, res) => {
  if (req.uploadError) return kirim(res, 400, req.uploadError);
  const lama = await cari(req.params.id);

router.delete('/:id', aman(async (req, res) => {
  try {
    const [hasil] = await db.query('DELETE FROM paket WHERE id = ?', [req.params.id]);
    if (hasil.affectedRows === 0) return kirim(res, 404, 'Paket tidak ditemukan.');
    kirim(res, 200, 'Paket berhasil dihapus.');
  } catch (err) {
    if (err.code !== 'ER_ROW_IS_REFERENCED_2') throw err;
    kirim(res, 409, 'Paket tidak bisa dihapus karena sudah pernah dipesan.');
  }
}));

// Error upload tetap dibalas JSON, bukan halaman HTML
router.use((err, req, res, next) => {
  console.error(err);
  kirim(res, 400, 'Gambar gagal diunggah. Gunakan JPG/PNG dengan ukuran yang sesuai.');
});

module.exports = router;
