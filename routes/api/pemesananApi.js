// REST API Pemesanan (Refi), dipasang di /api/pemesanan
const express = require('express');
const c = require('../../controllers/api/pemesananApiController');
const uploadBukti = require('../../middleware/uploadBukti');

const router = express.Router();

router.get('/', c.index);
router.get('/:id', c.show);
router.post('/', c.store);
router.put('/:id', c.update);
router.delete('/:id', c.destroy);
router.post('/:id/bukti', uploadBukti, c.bukti);

module.exports = router;
