const router = require('express').Router();

router.get('/', (req, res) => res.render('pelanggan/index', { title: 'Pelanggan' }));
router.get('/tambah', (req, res) => res.redirect('/pelanggan'));

module.exports = router;