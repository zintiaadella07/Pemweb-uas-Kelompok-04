const fs = require('fs');
const path = require('path');
const model = require('../../models/pemesananModel');
const { validate, buildData, lookup, toInputDate, STATUS } = require('../pemesananController');

const BUKTI_DIR = path.join(__dirname, '..', '..', 'public', 'uploads', 'bukti');
const hapusFile = (nama) => { if (nama) fs.unlink(path.join(BUKTI_DIR, nama), () => {}); };

const balas = (res, status, pesan, data) =>
  res.status(status).json({
    sukses: status < 400,
    pesan,
    ...(Array.isArray(data) && { total: data.length }),
    ...(data !== undefined && { data })
  });

const idValid = (id) => /^[1-9]\d*$/.test(id);
const tidakAda = (res) => balas(res, 404, 'Pemesanan tidak ditemukan.');
const cari = (id) => (idValid(id) ? model.getById(id) : null);

// tanggal dikirim sebagai YYYY-MM-DD supaya tidak bergeser karena zona waktu
const rapikan = (p) => ({
  ...p,
  tanggal_pemesanan: toInputDate(p.tanggal_pemesanan),
  tanggal_pengiriman: toInputDate(p.tanggal_pengiriman),
  tanggal_acara: toInputDate(p.tanggal_acara),
  tanggal_pembayaran: toInputDate(p.tanggal_pembayaran)
});

// semua field diubah ke teks yang sudah di-trim
const bersihkan = (body) =>
  Object.fromEntries(Object.entries(body || {}).map(([k, v]) => [k, String(v ?? '').trim()]));

async function periksa(body, existing) {
  const errors = validate(body, existing);
  const format = /^\d{4}-\d{2}-\d{2}$/;
  if (body.tanggal_acara && !format.test(body.tanggal_acara)) errors.push('Format tanggal acara tidak valid.');
  if (body.tanggal_pembayaran && !format.test(body.tanggal_pembayaran)) errors.push('Format tanggal pembayaran tidak valid.');
  const paket = await lookup(body, errors);
  return { errors, paket };
}

exports.index = async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const status = STATUS.includes(req.query.status) ? req.query.status : '';
    const rows = await model.getAll({ q, status });
    balas(res, 200, 'Data berhasil dimuat', rows.map(rapikan));
  } catch (err) { next(err); }
};

exports.show = async (req, res, next) => {
  try {
    const row = await cari(req.params.id);
    if (!row) return tidakAda(res);
    const isi_paket = await model.getIsiPaket(row.id_paket);
    balas(res, 200, 'Data berhasil dimuat', { ...rapikan(row), isi_paket });
  } catch (err) { next(err); }
};

exports.store = async (req, res, next) => {
  try {
    const body = bersihkan(req.body);
    const { errors, paket } = await periksa(body);
    if (errors.length) return balas(res, 400, `Validasi gagal: ${errors.join(' ')}`);
    const id = await model.create(buildData(body, paket, null));
    balas(res, 201, 'Pemesanan berhasil ditambahkan', rapikan(await model.getById(id)));
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const existing = await cari(req.params.id);
    if (!existing) return tidakAda(res);
    const body = bersihkan(req.body);
    const { errors, paket } = await periksa(body, existing);
    if (errors.length) return balas(res, 400, `Validasi gagal: ${errors.join(' ')}`);
    await model.update(req.params.id, buildData(body, paket, existing.bukti_pembayaran));
    balas(res, 200, 'Pemesanan berhasil diperbarui', rapikan(await model.getById(req.params.id)));
  } catch (err) { next(err); }
};

exports.destroy = async (req, res, next) => {
  try {
    const existing = await cari(req.params.id);
    if (!existing) return tidakAda(res);
    const jumlah = await model.remove(req.params.id);
    if (jumlah === 0) return tidakAda(res);
    hapusFile(existing.bukti_pembayaran);
    balas(res, 200, 'Pemesanan berhasil dihapus');
  } catch (err) { next(err); }
};

exports.bukti = async (req, res, next) => {
  const baru = req.file && req.file.filename;
  try {
    if (req.uploadError) return balas(res, 400, req.uploadError);
    const existing = await cari(req.params.id);
    if (!existing) { hapusFile(baru); return tidakAda(res); }
    if (!baru) return balas(res, 400, 'File bukti pembayaran wajib dipilih.');
    await model.updateBukti(req.params.id, baru);
    hapusFile(existing.bukti_pembayaran);
    balas(res, 200, 'Bukti pembayaran tersimpan', rapikan(await model.getById(req.params.id)));
  } catch (err) { hapusFile(baru); next(err); }
};
