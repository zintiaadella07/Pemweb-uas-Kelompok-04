const express = require('express');
const menuApiController = require('../controllers/menuApiController');
const { uploadGambar } = require('../middleware/upload');

const router = express.Router();

router.get('/', menuApiController.getAll);
router.get('/:id', menuApiController.getById);
router.post('/', uploadGambar, menuApiController.create);
router.put('/:id', uploadGambar, menuApiController.update);
router.delete('/:id', menuApiController.remove);

module.exports = router;