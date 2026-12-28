const model = require('../../models/pelangganModel');

const balas = (res, status, pesan, data, extra = {}) =>
  res.status(status).json({
    sukses: status < 400,
    pesan,
    ...extra,
    ...(Array.isArray(data) && { total: data.length }),
    ...(data !== undefined && { data })
  });

const teks = (v) => (typeof v === 'string' ? v.trim() : '');

function validasi(body = {}) {
  const data = {
    nama: teks(body.nama),
    no_hp: teks(body.no_hp),
    email: teks(body.email),
    alamat: teks(body.alamat)
  };
  let galat = null;
  if (!/^\p{L}[\p{L}\s.,'-]{1,99}$/u.test(data.nama)) galat = 'nama wajib 2-100 karakter huruf.';
  else if (!/^(?:\+62|62|0)8[1-9]\d{6,10}$/.test(data.no_hp)) galat = 'nomor HP tidak valid.';
  else if (data.email && !/^(?=.{1,100}$)[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) galat = 'format email tidak valid.';
  else if (!/^[^<>]{0,500}$/.test(data.alamat)) galat = 'alamat maksimal 500 karakter tanpa < atau >.';
  return { data, galat };
}

const idValid = (id) => /^[1-9]\d*$/.test(id);
const tidakAda = (res) => balas(res, 404, 'Pelanggan tidak ditemukan.');

exports.index = async (req, res, next) => {
  try {
    balas(res, 200, 'Data berhasil dimuat', await model.getAll(teks(req.query.q)));
  } catch (err) { next(err); }
};

exports.show = async (req, res, next) => {
  try {
    const row = idValid(req.params.id) && await model.getById(req.params.id);
    if (!row) return tidakAda(res);
    balas(res, 200, 'Data berhasil dimuat', row);
  } catch (err) { next(err); }
};

exports.store = async (req, res, next) => {
  try {
    const { data, galat } = validasi(req.body);
    if (galat) return balas(res, 400, `Validasi gagal: ${galat}`);
    const id = await model.create(data);
    balas(res, 201, 'Pelanggan berhasil ditambahkan', await model.getById(id), { insertId: id });
  } catch (err) { next(err); }
};

exports.update = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!idValid(id) || !(await model.getById(id))) return tidakAda(res);
    const { data, galat } = validasi(req.body);
    if (galat) return balas(res, 400, `Validasi gagal: ${galat}`);
    await model.update(id, data);
    balas(res, 200, 'Pelanggan berhasil diperbarui', await model.getById(id));
  } catch (err) { next(err); }
};

exports.destroy = async (req, res, next) => {
  try {
    if (!idValid(req.params.id)) return tidakAda(res);
    const result = await model.remove(req.params.id);
    if (result.affectedRows === 0) return tidakAda(res);
    balas(res, 200, 'Pelanggan berhasil dihapus');
  } catch (err) {
    if (err.errno === 1451) {
      return balas(res, 409, 'Pelanggan tidak bisa dihapus karena masih memiliki pemesanan.');
    }
    next(err);
  }
};