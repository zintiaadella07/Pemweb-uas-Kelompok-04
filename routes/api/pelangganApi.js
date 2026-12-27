const router = require('express').Router();
const c = require('../../controllers/api/pelangganApiController');

router.get('/', c.index);
router.get('/:id', c.show);
router.post('/', c.store);
router.put('/:id', c.update);
router.delete('/:id', c.destroy);

module.exports = router;