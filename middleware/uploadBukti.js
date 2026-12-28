// Upload bukti pembayaran (dipakai route halaman dan route API)
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const dir = path.join(__dirname, '..', 'public', 'uploads', 'bukti');
fs.mkdirSync(dir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, dir),
    filename: (req, file, cb) =>
      cb(null, `bukti-${Date.now()}-${Math.round(Math.random() * 1e6)}${path.extname(file.originalname).toLowerCase()}`)
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const okExt = ['.jpg', '.jpeg', '.png', '.pdf'].includes(path.extname(file.originalname).toLowerCase());
    const okMime = ['image/jpeg', 'image/png', 'application/pdf'].includes(file.mimetype);
    okExt && okMime ? cb(null, true) : cb(new Error('Bukti pembayaran harus berformat JPG, PNG, atau PDF.'));
  }
});

// error upload diteruskan lewat req.uploadError
module.exports = (req, res, next) => {
  upload.single('bukti_pembayaran')(req, res, (err) => {
    if (err) req.uploadError = err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran bukti pembayaran maksimal 2 MB.' : err.message;
    next();
  });
};
