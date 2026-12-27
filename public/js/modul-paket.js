'use strict';
document.addEventListener('DOMContentLoaded', () => {
  const $ = (id) => document.getElementById(id);
  const form = $('form-paket');
  if (!form || form.dataset.siap) return;
  form.dataset.siap = '1';
  const tbody = document.querySelector('tbody');
  const modal = $('dialog-hapus');
  let editId = null;
  let hapusId = null;
  let permintaan = 0;

  async function api(url, opsi) {
    const res = await fetch(url, opsi);
    const hasil = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(hasil.pesan || `HTTP Error ${res.status}`);
    return hasil;
  }
  const pesanGalat = (err) => (err instanceof TypeError ? 'Tidak bisa terhubung ke server.' : err.message);

  function notif(teks, gagal = false) {
    $('notif').textContent = teks;
    $('notif').className = `pesan ${gagal ? 'pesan-error' : 'pesan-sukses'}`;
    $('notif').hidden = false;
  }

  function baris(p, i) {
    const tr = document.createElement('tr');
    const sel = (isi) => {
      const td = document.createElement('td');
      td.append(isi);
      tr.append(td);
      return td;
    };
    const tombol = (teks, aksi) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = teks;
      b.dataset.action = aksi;
      b.dataset.id = p.id;
      return b;
    };
    sel(String(i + 1));
    if (p.gambar) {
      const img = document.createElement('img');
      img.src = `/uploads/paket/${encodeURIComponent(p.gambar)}`;
      img.width = 80;
      img.alt = 'Gambar paket';
      sel(img);
    } else sel('-');
    sel(p.nama_paket);
    sel(`Rp ${Number(p.harga).toLocaleString('id-ID')}`);
    sel(`${p.kapasitas} orang`);
    sel(Number(p.tersedia) ? 'Tersedia' : 'Tidak tersedia');
    sel(p.deskripsi || '-');
    sel(tombol('Edit', 'edit')).append(' ', tombol('Hapus', 'hapus'));
    tr.dataset.nama = p.nama_paket;
    return tr;
  }

  // 5 UI state: idle, loading, success, empty, error + retry
  async function muat() {
    const nomor = ++permintaan;
    const spinner = document.createElement('span');
    spinner.className = 'spinner';
    $('status').replaceChildren(spinner, ' Memuat data...');
    $('btn-ulang').hidden = true;
    try {
      const { data } = await api(`/api/paket?q=${encodeURIComponent($('cari').value.trim())}`);
      if (nomor !== permintaan) return;
      const frag = document.createDocumentFragment();
      data.forEach((p, i) => frag.append(baris(p, i)));
      tbody.replaceChildren(frag);
      $('status').textContent = data.length === 0 ? 'Paket tidak ditemukan.' : `Menampilkan ${data.length} paket`;
    } catch (err) {
      if (nomor !== permintaan) return;
      tbody.replaceChildren();
      $('status').textContent = pesanGalat(err);
      $('btn-ulang').hidden = false;
    }
  }

  // Validasi regex real-time
  const aturan = {
    nama_paket: [/^\s*\S.{0,99}$/, 'Nama paket wajib diisi, maksimal 100 karakter.'],
    deskripsi: [/^[^<>]*$/, 'Deskripsi tidak boleh memuat < atau >.'],
    harga: [/^[1-9]\d{0,7}$/, 'Harga harus angka bulat lebih dari 0.'],
    kapasitas: [/^[1-9]\d{0,4}$/, 'Kapasitas harus angka bulat minimal 1.'],
  };
  function cek(input) {
    const [pola, pesan] = aturan[input.name];
    const valid = pola.test(input.value);
    let kotak = input.nextElementSibling;
    if (!kotak || !kotak.classList.contains('error-msg')) {
      kotak = document.createElement('small');
      kotak.className = 'error-msg';
      input.after(kotak);
    }
    kotak.textContent = valid ? '' : pesan;
    input.classList.toggle('is-invalid', !valid);
    input.classList.toggle('is-valid', valid);
    return valid;
  }
  form.addEventListener('input', (e) => { if (aturan[e.target.name]) cek(e.target); });

  function bukaForm(p) {
    form.reset();
    form.querySelectorAll('.error-msg').forEach((el) => el.remove());
    form.querySelectorAll('.is-valid, .is-invalid').forEach((el) => el.classList.remove('is-valid', 'is-invalid'));
    editId = p ? p.id : null;
    $('judul-form').textContent = p ? 'Edit Paket' : 'Tambah Paket';
    if (p) {
      form.elements.nama_paket.value = p.nama_paket;
      form.elements.deskripsi.value = p.deskripsi || '';
      form.elements.harga.value = Math.round(Number(p.harga));
      form.elements.kapasitas.value = p.kapasitas;
      form.elements.tersedia.value = Number(p.tersedia);
    }
    form.hidden = false;
    form.scrollIntoView();
  }
  $('btn-tambah').addEventListener('click', () => bukaForm());
  $('btn-tutup').addEventListener('click', () => { form.hidden = true; });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const hasil = Object.keys(aturan).map((n) => cek(form.elements[n]));
    if (hasil.includes(false)) return;

    // JSON untuk data biasa; FormData hanya bila ada gambar
    const data = new FormData(form);
    const adaGambar = form.elements.gambar.files.length > 0;
    let body = data;
    let headers = {};
    if (!adaGambar) {
      data.delete('gambar');
      body = JSON.stringify(Object.fromEntries(data));
      headers = { 'Content-Type': 'application/json' };
    }

    $('btn-simpan').disabled = true;
    $('btn-simpan').textContent = 'Menyimpan...';
    try {
      const r = await api(editId ? `/api/paket/${editId}` : '/api/paket', {
        method: editId ? 'PUT' : 'POST', headers, body,
      });
      notif(r.pesan);
      form.hidden = true;
      await muat();
    } catch (err) {
      notif(`${pesanGalat(err)} Silakan tekan Simpan untuk mencoba lagi.`, true);
    } finally {
      $('btn-simpan').disabled = false;
      $('btn-simpan').textContent = 'Simpan';
    }
  });

  // Event delegation
  tbody.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    if (b.dataset.action === 'hapus') {
      hapusId = b.dataset.id;
      $('hapus-pesan').textContent = `Hapus paket "${b.closest('tr').dataset.nama}"?`;
      modal.showModal();
      return;
    }
    b.disabled = true;
    try {
      const { data } = await api(`/api/paket/${b.dataset.id}`);
      bukaForm(data);
    } catch (err) {
      notif(pesanGalat(err), true);
    } finally {
      b.disabled = false;
    }
  });

  const tutup = () => modal.close();
  $('hapus-batal').addEventListener('click', tutup);
  modal.addEventListener('click', (e) => { if (e.target === modal) tutup(); });
  $('hapus-ya').addEventListener('click', async () => {
    $('hapus-ya').disabled = true;
    try {
      const r = await api(`/api/paket/${hapusId}`, { method: 'DELETE' });
      notif(r.pesan);
      if (String(editId) === hapusId) form.hidden = true;
      await muat();
    } catch (err) {
      notif(pesanGalat(err), true);
    } finally {
      $('hapus-ya').disabled = false;
      tutup();
    }
  });

  let jeda;
  $('cari').addEventListener('input', () => {
    clearTimeout(jeda);
    jeda = setTimeout(muat, 300);
  });
  $('btn-ulang').addEventListener('click', muat);
  muat();
});
