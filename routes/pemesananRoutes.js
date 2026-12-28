// routes/pemesananRoutes.js  (Refi Wulan Dari)
// Semua path ditulis lengkap, jadi di app.js pasang dengan:  app.use('/', pemesananRoutes);
const express = require('express');
const c = require('../controllers/pemesananController');
const uploadBukti = require('../middleware/uploadBukti');

const router = express.Router();

router.get('/pemesanan', c.index);
router.get('/pemesanan/tambah', c.tambahForm);   // harus sebelum /:id
router.post('/pemesanan', uploadBukti, c.store);
router.get('/pemesanan/:id', c.show);
router.get('/pemesanan/:id/edit', c.editForm);
router.put('/pemesanan/:id', uploadBukti, c.update);
router.delete('/pemesanan/:id', c.destroy);
router.get('/pelanggan/:id/riwayat', c.riwayat);

module.exports = router;