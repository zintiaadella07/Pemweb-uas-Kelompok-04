-- Untuk database lama yang tidak ingin diimpor ulang (jalankan sekali)
USE katering_db;
ALTER TABLE pemesanan
  ADD COLUMN metode_pembayaran ENUM('transfer','tunai','e-wallet') NULL,
  ADD COLUMN tanggal_pembayaran DATE NULL,
  ADD COLUMN jumlah_bayar DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN status_pembayaran ENUM('belum bayar','lunas') NOT NULL DEFAULT 'belum bayar',
  ADD COLUMN bukti_pembayaran VARCHAR(255) NULL;
