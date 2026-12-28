// Modul Pemesanan: CRUD dan pencarian dengan Fetch API tanpa reload
'use strict';
document.addEventListener('DOMContentLoaded', () => {
  const $ = (id) => document.getElementById(id);
  const tbody = $('tbody-pemesanan');
  if (!tbody) return;

  const API = '/api/pemesanan';
  const form = $('form-pemesanan');
  let idEdit = null;       // null = mode tambah
  let idHapus = null;
  let pencarian = null;    // AbortController pencarian terakhir

  /* ---------- helper ---------- */
  const rupiah = (n) => `Rp ${Number(n).toLocaleString('id-ID')}`;
  const tanggal = (t) => (t ? new Date(`${t}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-');
  const buat = (tag, teks, kelas) => {
    const el = document.createElement(tag);
    if (teks !== undefined) el.textContent = teks; // anti-XSS
    if (kelas) el.className = kelas;
    return el;
  };
  const toast = (pesan, tipe = 'success') => {
    const el = buat('div', pesan, `toast ${tipe}`);
    $('toast-container').appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => el.remove(), 3500);
  };

  async function minta(url, opsi) {
    const res = await fetch(url, opsi);
    const hasil = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(hasil.pesan || `HTTP Error ${res.status}`);
    return hasil;
  }
  const pesanGalat = (err) => (err instanceof TypeError ? 'Server tidak dapat dihubungi. Periksa koneksi.' : err.message);

  /* ---------- daftar: loading, success, empty, error ---------- */
  const barisInfo = (teks) => {
    const tr = buat('tr');
    const td = buat('td', teks);
    td.colSpan = 8;
    tr.appendChild(td);
    return tr;
  };

  function baris(p, i) {
    const tr = buat('tr');
    tr.dataset.id = p.id_pemesanan;
    tr.dataset.nama = p.nama_pelanggan;
    [i + 1, p.nama_pelanggan, p.nama_paket, tanggal(p.tanggal_acara), p.jumlah_paket, rupiah(p.total_harga), p.status_pembayaran]
      .forEach((isi) => tr.appendChild(buat('td', isi)));
    const aksi = buat('td');
    [['detail', 'Detail', 'btn'], ['edit', 'Edit', 'btn'], ['hapus', 'Hapus', 'btn btn-danger']].forEach(([act, label, kelas]) => {
      const b = buat('button', label, kelas);
      b.type = 'button';
      b.dataset.action = act;
      aksi.appendChild(b);
    });
    tr.appendChild(aksi);
    return tr;
  }

  async function muatDaftar() {
    if (pencarian) pencarian.abort();
    const ini = new AbortController();
    pencarian = ini;
    const param = new URLSearchParams({ q: $('cari-pemesanan').value.trim(), status: $('filter-status').value });
    $('kotak-galat').classList.add('hidden');
    $('status-muat').textContent = 'Memuat data...';
    tbody.replaceChildren(barisInfo('⏳ Memuat...'));
    try {
      const { data } = await minta(`${API}?${param}`, { signal: ini.signal });
      const frag = document.createDocumentFragment();
      data.forEach((p, i) => frag.appendChild(baris(p, i)));
      tbody.replaceChildren(data.length ? frag : barisInfo('Belum ada data pemesanan yang cocok.'));
      $('status-muat').textContent = `Menampilkan ${data.length} pemesanan`;
    } catch (err) {
      if (err.name === 'AbortError') return;
      tbody.replaceChildren();
      $('status-muat').textContent = '';
      $('pesan-galat').textContent = pesanGalat(err);
      $('kotak-galat').classList.remove('hidden');
    }
  }

  /* ---------- validasi regex real-time ---------- */
  const aturan = {
    id_pelanggan: [/^\d+$/, 'Pelanggan wajib dipilih.'],
    id_paket: [/^\d+$/, 'Paket wajib dipilih.'],
    tanggal_acara: [/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, 'Tanggal acara wajib diisi.'],
    jumlah_paket: [/^[1-9]\d{0,3}$/, 'Jumlah harus angka bulat 1 sampai 9999.'],
    metode_pembayaran: [/^(transfer|tunai|e-wallet)?$/, 'Metode tidak valid.'],
  };

  const kotakGalat = (input) => {
    let kotak = input.parentElement.querySelector('.error-msg');
    if (!kotak) kotak = input.parentElement.appendChild(buat('small', '', 'error-msg'));
    return kotak;
  };

  function cek(input) {
    const [pola, pesan] = aturan[input.name];
    let galat = pola.test(input.value) ? '' : pesan;
    if (!galat && input.name === 'tanggal_acara' && input.min && input.value < input.min) galat = 'Tanggal acara tidak boleh sebelum hari ini.';
    if (input.name === 'metode_pembayaran' && !input.value && $('status_pembayaran').value === 'lunas') galat = 'Metode wajib diisi jika status lunas.';
    kotakGalat(input).textContent = galat;
    input.classList.toggle('is-invalid', Boolean(galat));
    input.classList.toggle('is-valid', !galat);
    return !galat;
  }

  const hitung = () => {
    const paket = $('id_paket');
    const harga = Number(paket.options[paket.selectedIndex]?.dataset.harga || 0);
    const n = Number($('jumlah_paket').value);
    $('estimasi').textContent = harga && n > 0 ? rupiah(harga * n) : '-';
  };

  /* ---------- form tambah / edit ---------- */
  const hariIni = $('tanggal_acara').min;

  function bukaForm(data) {
    idEdit = data ? data.id_pemesanan : null;
    form.reset();
    form.querySelectorAll('.is-valid, .is-invalid').forEach((el) => el.classList.remove('is-valid', 'is-invalid'));
    form.querySelectorAll('.error-msg').forEach((el) => { el.textContent = ''; });
    if (data) {
      ['id_pelanggan', 'id_paket', 'tanggal_acara', 'jumlah_paket', 'status_pembayaran', 'metode_pembayaran', 'tanggal_pembayaran']
        .forEach((k) => { $(k).value = data[k] ?? ''; });
    }
    // tanggal lama boleh dipertahankan saat edit
    $('tanggal_acara').min = data && data.tanggal_acara < hariIni ? data.tanggal_acara : hariIni;
    $('judul-form').textContent = data ? `Edit Pemesanan #${idEdit}` : 'Pemesanan Baru';
    $('panel-form').classList.remove('hidden');
    hitung();
    $('panel-form').scrollIntoView({ behavior: 'smooth' });
  }
  const tutupForm = () => { $('panel-form').classList.add('hidden'); idEdit = null; };

  form.addEventListener('input', (e) => {
    if (aturan[e.target.name]) cek(e.target);
    if (e.target.name === 'status_pembayaran') cek($('metode_pembayaran'));
    hitung();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const hasil = Object.keys(aturan).map((nama) => cek($(nama)));
    if (hasil.includes(false)) return;

    const tombol = $('btn-simpan');
    tombol.disabled = true;
    tombol.textContent = 'Menyimpan...';
    $('galat-form').textContent = '';
    try {
      const payload = Object.fromEntries(new FormData(form));
      delete payload.bukti_pembayaran; // file dikirim terpisah
      const hasilSimpan = await minta(idEdit ? `${API}/${idEdit}` : API, {
        method: idEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      // kalau upload gagal, simpan berikutnya menjadi edit (tidak membuat data ganda)
      idEdit = hasilSimpan.data.id_pemesanan;
      const file = $('bukti_pembayaran').files[0];
      if (file) {
        const fd = new FormData();
        fd.append('bukti_pembayaran', file);
        await minta(`${API}/${idEdit}/bukti`, { method: 'POST', body: fd });
      }
      toast(hasilSimpan.pesan);
      tutupForm();
      await muatDaftar();
    } catch (err) {
      $('galat-form').textContent = `${pesanGalat(err)} Tekan Simpan untuk mencoba lagi.`;
    } finally {
      tombol.disabled = false;
      tombol.textContent = 'Simpan';
    }
  });

  /* ---------- modal ---------- */
  const modal = $('modal-konfirmasi');
  const detail = $('modal-detail');
  const buka = (m) => { m.classList.add('show'); m.setAttribute('aria-hidden', 'false'); };
  const tutup = () => [modal, detail].forEach((m) => { m.classList.remove('show'); m.setAttribute('aria-hidden', 'true'); });
  $('modal-batal').addEventListener('click', tutup);
  $('detail-tutup').addEventListener('click', tutup);
  [modal, detail].forEach((m) => m.addEventListener('click', (e) => { if (e.target === m) tutup(); }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') tutup(); });

  $('modal-ya').addEventListener('click', async () => {
    const tombol = $('modal-ya');
    tombol.disabled = true;
    try {
      const { pesan } = await minta(`${API}/${idHapus}`, { method: 'DELETE' });
      toast(pesan);
      if (String(idEdit) === String(idHapus)) tutupForm();
      tutup();
      await muatDaftar();
    } catch (err) {
      tutup();
      toast(pesanGalat(err), 'error');
    } finally {
      tombol.disabled = false;
    }
  });

  function tampilDetail(p) {
    $('detail-judul').textContent = `Detail Pemesanan #${p.id_pemesanan}`;
    const isi = [
      ['Pelanggan', p.nama_pelanggan], ['No. telepon', p.no_telepon], ['Alamat', p.alamat || '-'],
      ['Paket', p.nama_paket], ['Tanggal acara', tanggal(p.tanggal_acara)], ['Jumlah', p.jumlah_paket],
      ['Total', rupiah(p.total_harga)], ['Status', p.status_pembayaran], ['Metode', p.metode_pembayaran || '-'],
      ['Isi paket', p.isi_paket.map((m) => m.nama_menu).join(', ') || '-'],
    ].map(([label, nilai]) => buat('p', `${label}: ${nilai}`));
    if (p.bukti_pembayaran) {
      const a = buat('a', 'Lihat bukti pembayaran');
      a.href = `/uploads/bukti/${encodeURIComponent(p.bukti_pembayaran)}`;
      a.target = '_blank';
      isi.push(a);
    }
    $('detail-isi').replaceChildren(...isi);
    buka(detail);
  }

  /* ---------- event delegation ---------- */
  tbody.addEventListener('click', async (e) => {
    const tombol = e.target.closest('[data-action]');
    if (!tombol) return;
    const { id, nama } = tombol.closest('tr').dataset;
    if (tombol.dataset.action === 'hapus') {
      idHapus = id;
      $('modal-pesan').textContent = `Hapus pemesanan milik ${nama}?`;
      buka(modal);
      return;
    }
    tombol.disabled = true;
    try {
      const { data } = await minta(`${API}/${id}`);
      if (tombol.dataset.action === 'edit') bukaForm(data);
      else tampilDetail(data);
    } catch (err) {
      toast(pesanGalat(err), 'error');
    } finally {
      tombol.disabled = false;
    }
  });

  /* ---------- pencarian (debounce) ---------- */
  let jeda;
  $('cari-pemesanan').addEventListener('input', () => { clearTimeout(jeda); jeda = setTimeout(muatDaftar, 350); });
  $('filter-status').addEventListener('change', muatDaftar);
  $('form-filter').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(jeda); muatDaftar(); });
  $('btn-tambah').addEventListener('click', () => bukaForm());
  $('btn-batal-form').addEventListener('click', tutupForm);
  $('btn-retry').addEventListener('click', muatDaftar);

  muatDaftar();
});
