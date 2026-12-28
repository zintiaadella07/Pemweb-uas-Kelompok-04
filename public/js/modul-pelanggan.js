// UAS Milestone 2 - modul Pelanggan: CRUD + pencarian via Fetch API tanpa reload
'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const $ = (id) => document.getElementById(id);
  const buatEl = (tag, teks, kelas) => {
    const el = document.createElement(tag);
    if (teks !== undefined) el.textContent = teks; // textContent = anti-XSS
    if (kelas) el.className = kelas;
    return el;
  };

  /* ===== 1. CUSTOM MODAL + TOAST ===== */
  const modalKonfirmasi = $('modal-konfirmasi');
  const modalDetail = $('modal-detail');
  const toastBox = $('toast-container');
  let onConfirm = null;

  const bukaOverlay = (el) => {
    el.classList.add('show');
    el.setAttribute('aria-hidden', 'false');
  };
  const tutupOverlay = (el) => {
    el.classList.remove('show');
    el.setAttribute('aria-hidden', 'true');
  };

  const bukaKonfirmasi = (pesan, callback) => {
    $('modal-pesan').textContent = pesan;
    onConfirm = callback;
    bukaOverlay(modalKonfirmasi);
    $('modal-batal').focus();
  };

  $('modal-ya').addEventListener('click', () => {
    const cb = onConfirm;
    onConfirm = null;
    tutupOverlay(modalKonfirmasi);
    if (typeof cb === 'function') cb();
  });
  $('modal-batal').addEventListener('click', () => {
    onConfirm = null;
    tutupOverlay(modalKonfirmasi);
  });
  $('detail-tutup').addEventListener('click', () => tutupOverlay(modalDetail));

  document.querySelectorAll('.modal-overlay').forEach((overlay) => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        onConfirm = null;
        tutupOverlay(overlay);
      }
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    onConfirm = null;
    document.querySelectorAll('.modal-overlay.show').forEach(tutupOverlay);
  });

  const toast = (pesan, tipe = 'success') => {
    const el = buatEl('div', pesan, `toast ${tipe}`);
    toastBox.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 300);
    }, 3500);
  };

  /* ===== 2. KOMUNIKASI API ===== */
  const API = '/api/pelanggan';

  async function panggilAPI(url, opsi = {}) {
    let res;
    try {
      res = await fetch(url, { signal: AbortSignal.timeout(10000), ...opsi });
    } catch (err) {
      if (err.name === 'AbortError') throw err;
      throw new Error('Tidak dapat terhubung ke server. Periksa koneksimu.');
    }
    const hasil = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(hasil.pesan || `HTTP Error ${res.status}`);
    return hasil;
  }

  /* ===== 3. DAFTAR + PENCARIAN (5 UI state) ===== */
  const tbody = $('tbody-pelanggan');
  const inputCari = $('cari-pelanggan');
  const statusDaftar = $('status-daftar');
  const btnRetry = $('btn-retry');
  let controller = null;

  const setStatusDaftar = (jenis, pesan = '') => {
    statusDaftar.className = jenis;
    statusDaftar.textContent = pesan;
    if (jenis === 'loading') statusDaftar.prepend(buatEl('span', undefined, 'spinner'));
    btnRetry.classList.toggle('hidden', jenis !== 'error');
  };

  const buatBaris = (p, nomor) => {
    const tr = document.createElement('tr');
    tr.dataset.id = p.id_pelanggan;
    tr.dataset.nama = p.nama_pelanggan;
    tr.dataset.hp = p.no_telepon;
    tr.dataset.email = p.email || '';
    tr.dataset.alamat = p.alamat || '';
    [nomor, p.nama_pelanggan, p.no_telepon, p.email || '-', p.alamat || '-']
      .forEach((nilai) => tr.append(buatEl('td', nilai)));

    const aksi = buatEl('div', undefined, 'aksi-buttons');
    [['edit', 'Edit', 'btn-edit'], ['detail', 'Detail', 'btn-edit'], ['hapus', 'Hapus', 'btn-hapus']]
      .forEach(([action, label, kelas]) => {
        const tombol = buatEl('button', label, kelas);
        tombol.type = 'button';
        tombol.dataset.action = action;
        aksi.append(tombol);
      });
    const td = buatEl('td', undefined, 'aksi-column');
    td.append(aksi);
    tr.append(td);
    return tr;
  };

  async function muatDaftar() {
    controller?.abort(); // batalkan pencarian lama
    controller = new AbortController();
    const { signal } = controller;
    const q = inputCari.value.trim();
    setStatusDaftar('loading', 'Memuat data...');
    try {
      const { data } = await panggilAPI(`${API}?q=${encodeURIComponent(q)}`, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
      });
      if (signal.aborted) return;
      const fragment = document.createDocumentFragment();
      data.forEach((p, i) => fragment.append(buatBaris(p, i + 1)));
      tbody.replaceChildren(fragment);
      if (data.length === 0) {
        setStatusDaftar('empty', q ? 'Tidak ada pelanggan yang cocok.' : 'Belum ada data pelanggan.');
      } else {
        setStatusDaftar('success', `Menampilkan ${data.length} data pelanggan`);
      }
    } catch (err) {
      if (signal.aborted) return;
      tbody.replaceChildren();
      setStatusDaftar('error', err.message);
    }
  }

  let jeda;
  inputCari.addEventListener('input', () => {
    clearTimeout(jeda);
    jeda = setTimeout(muatDaftar, 350); // debounce
  });
  $('form-cari').addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(jeda);
    muatDaftar();
  });
  btnRetry.addEventListener('click', muatDaftar);

  /* ===== 4. FORM TAMBAH / EDIT + VALIDASI REGEX ===== */
  const form = $('form-pelanggan');
  const panel = $('panel-form');
  const btnSimpan = $('btn-simpan');
  let idEdit = null;

  const ATURAN = {
    nama: {
      wajib: true,
      re: /^\p{L}[\p{L}\s.,'-]{1,99}$/u,
      pesan: "Nama 2-100 karakter, hanya huruf, spasi, dan tanda . , ' -",
    },
    no_hp: {
      wajib: true,
      re: /^(?:\+62|62|0)8[1-9]\d{6,10}$/,
      pesan: 'Nomor HP tidak valid. Contoh: 081234567890.',
    },
    email: {
      wajib: false,
      re: /^(?=.{1,100}$)[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
      pesan: 'Format email tidak valid. Contoh: nama@email.com',
    },
    alamat: {
      wajib: false,
      re: /^[^<>]{0,500}$/,
      pesan: 'Alamat maksimal 500 karakter dan tidak boleh memuat < atau >.',
    },
  };

  const setStatus = (input, valid, pesan) => {
    input.classList.toggle('is-valid', valid === true);
    input.classList.toggle('is-invalid', valid === false);
    const err = input.closest('.form-group').querySelector('.error-msg');
    err.textContent = valid === false ? pesan : '';
  };

  const validasiField = (input) => {
    const aturan = ATURAN[input.name];
    const nilai = input.value.trim();
    if (nilai === '' && !aturan.wajib) {
      setStatus(input, null, '');
      return true;
    }
    if (nilai === '') {
      setStatus(input, false, `${input.dataset.label} wajib diisi.`);
      return false;
    }
    const ok = aturan.re.test(nilai);
    setStatus(input, ok, aturan.pesan);
    return ok;
  };

  const semuaField = [...form.querySelectorAll('[name]')];

  const updatePreview = () => {
    [['nama', 'pv-nama'], ['no_hp', 'pv-hp'], ['email', 'pv-email'], ['alamat', 'pv-alamat']]
      .forEach(([name, id]) => {
        $(id).textContent = form.elements[name].value.trim() || '-';
      });
    const panjang = form.elements.alamat.value.length;
    $('hitung-alamat').textContent = `${panjang}/500`;
    $('hitung-alamat').classList.toggle('over', panjang > 500);
  };

  form.addEventListener('input', (e) => {
    if (e.target.matches('[name]')) validasiField(e.target);
    updatePreview();
  });

  const bukaForm = (data) => {
    idEdit = data?.id_pelanggan ?? null;
    form.reset();
    semuaField.forEach((el) => setStatus(el, null, ''));
    if (data) {
      form.elements.nama.value = data.nama_pelanggan;
      form.elements.no_hp.value = data.no_telepon;
      form.elements.email.value = data.email || '';
      form.elements.alamat.value = data.alamat || '';
    }
    $('judul-form').textContent = data ? 'Edit Pelanggan' : 'Tambah Pelanggan';
    panel.classList.remove('hidden');
    updatePreview();
    form.elements.nama.focus();
  };
  const tutupForm = () => {
    idEdit = null;
    panel.classList.add('hidden');
  };

  $('btn-tambah').addEventListener('click', () => bukaForm());
  $('btn-batal-form').addEventListener('click', tutupForm);

  form.addEventListener('submit', async (event) => {
    event.preventDefault(); // tanpa reload
    if (btnSimpan.disabled) return;
    const hasil = semuaField.map(validasiField);
    const pertamaSalah = semuaField.find((_, i) => !hasil[i]);
    if (pertamaSalah) {
      pertamaSalah.focus();
      toast('Periksa kembali isian formulir.', 'error');
      return;
    }
    const payload = Object.fromEntries(new FormData(form));
    const id = idEdit;
    btnSimpan.disabled = true; // anti double-submit
    btnSimpan.textContent = 'Menyimpan...';
    try {
      const res = await panggilAPI(id ? `${API}/${id}` : API, {
        method: id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      toast(res.pesan);
      tutupForm();
      await muatDaftar();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      btnSimpan.disabled = false;
      btnSimpan.textContent = 'Simpan';
    }
  });

  /* ===== 5. EVENT DELEGATION: Edit, Detail, Hapus ===== */
  const tampilkanDetail = (tr) => {
    const dl = buatEl('dl', undefined, 'detail-list');
    [['Nama', 'nama'], ['Nomor HP', 'hp'], ['Email', 'email'], ['Alamat', 'alamat']]
      .forEach(([label, kunci]) => dl.append(buatEl('dt', label), buatEl('dd', tr.dataset[kunci] || '-')));
    $('detail-judul').textContent = 'Detail Pelanggan';
    $('detail-isi').replaceChildren(dl);
    bukaOverlay(modalDetail);
  };

  tbody.addEventListener('click', async (event) => {
    const tombol = event.target.closest('[data-action]');
    if (!tombol) return;
    const tr = tombol.closest('tr');
    const { id, nama } = tr.dataset;

    if (tombol.dataset.action === 'detail') return tampilkanDetail(tr);

    if (tombol.dataset.action === 'hapus') {
      return bukaKonfirmasi(`Hapus pelanggan "${nama}"? Tindakan ini tidak dapat dibatalkan.`, async () => {
        tombol.disabled = true;
        try {
          const res = await panggilAPI(`${API}/${id}`, { method: 'DELETE' });
          toast(res.pesan);
          if (idEdit === Number(id)) tutupForm();
          await muatDaftar();
        } catch (err) {
          toast(err.message, 'error');
        } finally {
          tombol.disabled = false;
        }
      });
    }

    tombol.disabled = true;
    try {
      const { data } = await panggilAPI(`${API}/${id}`);
      bukaForm(data);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      tombol.disabled = false;
    }
  });

  muatDaftar();
});