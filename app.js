require('dotenv').config();
const path = require('path');
const express = require('express');
const methodOverride = require('method-override');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.json()); // BARU
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/paket', require('./routes/apiPaketRoutes')); // BARU
app.use('/', require('./routes/indexRoutes'));
app.use('/menu', require('./routes/menuRoutes'));
app.use('/api/menu', require('./routes/menuApiRoutes'));
app.use('/paket', require('./routes/paketRoutes'));
app.use('/pelanggan', require('./routes/pelangganRoutes'));
app.use('/api/pelanggan', require('./routes/api/pelangganApi'));
app.use('/api/pemesanan', require('./routes/api/pemesananApi'));
app.use('/', require('./routes/pemesananRoutes'));

app.use((req, res) => {
  if (req.path.startsWith('/api/menu')) {
    return res.status(404).json({
      success: false,
      message: 'Endpoint tidak ditemukan.'
    });
  }

  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({
      sukses: false,
      pesan: 'Endpoint tidak ditemukan.'
    });
  }

  res.status(404).render('error', {
    title: 'Halaman tidak ditemukan',
    pesan: 'Halaman yang kamu cari tidak ada.'
  });
});

app.use((err, req, res, next) => {
  console.error(err);

  if (req.path.startsWith('/api/menu')) {
    const status = err.type === 'entity.parse.failed' ? 400 : 500;

    return res.status(status).json({
      success: false,
      message: status === 400
        ? 'Format JSON tidak valid.'
        : 'Terjadi kesalahan pada server.'
    });
  }

  if (req.originalUrl.startsWith('/api/')) {
    const status = err.type === 'entity.parse.failed' ? 400 : 500;
    const pesan = status === 400
      ? 'Format JSON tidak valid.'
      : 'Terjadi kesalahan pada server.';

    return res.status(status).json({
      sukses: false,
      pesan
    });
  }

  res.status(500).render('error', {
    title: 'Terjadi kesalahan',
    pesan: 'Terjadi kesalahan pada server. Silakan coba lagi.'
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});