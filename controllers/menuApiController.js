const menuModel = require('../models/menuModel');
const { hapusGambar } = require('../middleware/upload');

const KATEGORI = ['Makanan', 'Minuman'];

function validasi(req) {
  const body = req.body || {};
  const errors = [];

  const data = {
    nama_menu: String(body.nama_menu || '').trim(),
    kategori: body.kategori,
    harga: Number(body.harga),
    deskripsi: String(body.deskripsi || '').trim() || null,
    stok: Number(body.stok)
  };

  if (!data.nama_menu) {
    errors.push('Nama menu wajib diisi.');
  } else if (data.nama_menu.length > 100) {
    errors.push('Nama menu maksimal 100 karakter.');
  }

  if (!KATEGORI.includes(data.kategori)) {
    errors.push('Kategori harus Makanan atau Minuman.');
  }

  if (
    body.harga === undefined ||
    body.harga === '' ||
    !Number.isFinite(data.harga) ||
    data.harga <= 0
  ) {
    errors.push('Harga harus berupa angka lebih dari 0.');
  }

  if (
    body.stok === undefined ||
    body.stok === '' ||
    !Number.isInteger(data.stok) ||
    data.stok < 0
  ) {
    errors.push('Stok harus berupa bilangan bulat 0 atau lebih.');
  }

  if (req.uploadError) {
    errors.push(req.uploadError);
  }

  return { data, errors };
}

async function getAll(req, res, next) {
  try {
    const kategori = KATEGORI.includes(req.query.kategori)
      ? req.query.kategori
      : '';

    const q = String(req.query.q || '').trim();
    const menus = await menuModel.getAll({ kategori, q });

    return res.status(200).json({
      sukses: true,
      pesan: 'Data menu berhasil ditampilkan.',
      total: menus.length,
      data: menus
    });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const menu = await menuModel.getById(req.params.id);

    if (!menu) {
      return res.status(404).json({
        sukses: false,
        pesan: 'Menu tidak ditemukan.'
      });
    }

    return res.status(200).json({
      sukses: true,
      pesan: 'Detail menu berhasil ditampilkan.',
      data: menu
    });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const { data, errors } = validasi(req);

    if (errors.length > 0) {
      if (req.file) hapusGambar(req.file.filename);

      return res.status(400).json({
        sukses: false,
        pesan: 'Validasi gagal.',
        errors
      });
    }

    data.gambar = req.file ? req.file.filename : null;

    const id = await menuModel.create(data);
    const menuTerbaru = await menuModel.getById(id);

    return res.status(201).json({
      sukses: true,
      pesan: 'Menu berhasil ditambahkan.',
      insertId: id,
      data: menuTerbaru
    });
  } catch (err) {
    if (req.file) hapusGambar(req.file.filename);
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const lama = await menuModel.getById(req.params.id);

    if (!lama) {
      if (req.file) hapusGambar(req.file.filename);

      return res.status(404).json({
        sukses: false,
        pesan: 'Menu tidak ditemukan.'
      });
    }

    const { data, errors } = validasi(req);

    if (errors.length > 0) {
      if (req.file) hapusGambar(req.file.filename);

      return res.status(400).json({
        sukses: false,
        pesan: 'Validasi gagal.',
        errors
      });
    }

    data.gambar = req.file ? req.file.filename : lama.gambar;

    await menuModel.update(req.params.id, data);

    if (req.file && lama.gambar) {
      hapusGambar(lama.gambar);
    }

    const menuTerbaru = await menuModel.getById(req.params.id);

    return res.status(200).json({
      sukses: true,
      pesan: 'Menu berhasil diperbarui.',
      data: menuTerbaru
    });
  } catch (err) {
    if (req.file) hapusGambar(req.file.filename);
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const menu = await menuModel.getById(req.params.id);

    if (!menu) {
      return res.status(404).json({
        sukses: false,
        pesan: 'Menu tidak ditemukan.'
      });
    }

    await menuModel.remove(req.params.id);

    if (menu.gambar) {
      hapusGambar(menu.gambar);
    }

    return res.status(200).json({
      sukses: true,
      pesan: 'Menu berhasil dihapus.'
    });
  } catch (err) {
    if (
      err.code === 'ER_ROW_IS_REFERENCED_2' ||
      err.errno === 1451
    ) {
      return res.status(409).json({
        sukses: false,
        pesan: 'Menu tidak bisa dihapus karena masih dipakai oleh paket.'
      });
    }

    next(err);
  }
}

module.exports = {
  getAll,
  getById,
  create,
  update,
  remove
};
