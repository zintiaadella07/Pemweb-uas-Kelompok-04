
document.addEventListener('DOMContentLoaded', () => {
  const formFilter = document.getElementById('form-filter');
  const cariMenu = document.getElementById('cari-menu');
  const filterKategori = document.getElementById('filter-kategori');
  const resetFilter = document.getElementById('reset-filter');
  const tbody = document.getElementById('tbody-menu');
  const jumlah = document.getElementById('jumlah-tampil');
  const pesan = document.getElementById('pesan-menu');
  const kosong = document.getElementById('baris-kosong');

  const modal = document.getElementById('modal-konfirmasi');
  const modalPesan = document.getElementById('modal-pesan');
  const modalBatal = document.getElementById('modal-batal');
  const modalYa = document.getElementById('modal-ya');

  const detail = document.getElementById('modal-detail');
  const detailIsi = document.getElementById('detail-isi');
  const detailTutup = document.getElementById('detail-tutup');
  const toastContainer = document.getElementById('toast-container');

  let daftarMenu = [];
  let nomorPermintaan = 0;
  let idHapus = null;
  let timerPencarian = null;

  function toast(teks, jenis = 'info') {
    if (!toastContainer) return;

    const elemen = document.createElement('div');
    elemen.className = `toast ${jenis}`;
    elemen.textContent = teks;
    toastContainer.appendChild(elemen);

    requestAnimationFrame(() => elemen.classList.add('show'));

    setTimeout(() => {
      elemen.classList.remove('show');
      setTimeout(() => elemen.remove(), 300);
    }, 3000);
  }

  function bukaModal(elemen) {
    elemen.classList.add('show');
    elemen.setAttribute('aria-hidden', 'false');
  }

  function tutupModal(elemen) {
    elemen.classList.remove('show');
    elemen.setAttribute('aria-hidden', 'true');
  }

  function batalHapus() {
    idHapus = null;
    tutupModal(modal);
  }

  modalBatal.addEventListener('click', batalHapus);
  detailTutup.addEventListener('click', () => tutupModal(detail));

  modal.addEventListener('click', (e) => {
    if (e.target === modal) batalHapus();
  });

  detail.addEventListener('click', (e) => {
    if (e.target === detail) tutupModal(detail);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      batalHapus();
      tutupModal(detail);
    }
  });

  function rupiah(nilai) {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(Number(nilai));
  }

  function buatTombol(teks, aksi, id) {
    const tombol = document.createElement('button');
    tombol.type = 'button';
    tombol.textContent = teks;
    tombol.dataset.action = aksi;
    tombol.dataset.id = id;
    return tombol;
  }

  function tambahKolom(baris, isi) {
    const kolom = document.createElement('td');
    kolom.textContent = isi;
    baris.appendChild(kolom);
    return kolom;
  }

  function tampilkanMenu(menus) {
    const fragment = document.createDocumentFragment();

    daftarMenu = menus;
    jumlah.textContent = `Jumlah menu: ${menus.length}`;
    kosong.hidden = menus.length > 0;

    menus.forEach((menu, index) => {
      const baris = document.createElement('tr');

      tambahKolom(baris, index + 1);

      const kolomGambar = tambahKolom(baris, '');

      if (menu.gambar) {
        const gambar = document.createElement('img');
        gambar.src = '/uploads/menu/' +
          encodeURIComponent(menu.gambar);
        gambar.width = 80;
        gambar.alt = menu.nama_menu;
        kolomGambar.appendChild(gambar);
      } else {
        kolomGambar.textContent = '-';
      }

      tambahKolom(baris, menu.nama_menu);
      tambahKolom(baris, menu.kategori);
      tambahKolom(baris, rupiah(menu.harga));
      tambahKolom(baris, menu.stok);
      tambahKolom(baris, menu.deskripsi || '-');

      const aksi = tambahKolom(baris, '');

      aksi.appendChild(buatTombol('Detail', 'detail', menu.id));
      aksi.appendChild(document.createTextNode(' '));

      const edit = document.createElement('a');
      edit.href = `/menu/edit/${menu.id}`;
      edit.textContent = 'Edit';
      aksi.appendChild(edit);

      aksi.appendChild(document.createTextNode(' '));
      aksi.appendChild(buatTombol('Hapus', 'hapus', menu.id));

      fragment.appendChild(baris);
    });

    tbody.replaceChildren(fragment);
  }

  function tampilkanLoading() {
    const spinner = document.createElement('span');
    spinner.className = 'spinner';
    spinner.setAttribute('aria-hidden', 'true');

    pesan.replaceChildren(
      spinner,
      document.createTextNode(' Memuat data menu...')
    );
  }

  async function muatMenu() {
    const permintaan = ++nomorPermintaan;
    const params = new URLSearchParams();

    if (cariMenu.value.trim()) {
      params.set('q', cariMenu.value.trim());
    }

    if (filterKategori.value) {
      params.set('kategori', filterKategori.value);
    }

    tampilkanLoading();

    try {
      const response = await fetch(`/api/menu?${params.toString()}`);

      let hasil;

      try {
        hasil = await response.json();
      } catch {
        throw new Error('Server memberikan respons yang tidak valid.');
      }

      if (!response.ok || !hasil.sukses) {
        throw new Error(hasil.pesan || 'Gagal mengambil data menu.');
      }

      if (permintaan !== nomorPermintaan) return;

      tampilkanMenu(hasil.data);
      pesan.textContent = '';

    } catch (error) {
      if (permintaan !== nomorPermintaan) return;

      const pesanError = error instanceof TypeError
        ? 'Tidak dapat terhubung ke server. Periksa koneksi internet dan coba lagi.'
        : error.message;

      pesan.textContent = pesanError + ' ';

      const tombolCobaLagi = document.createElement('button');
      tombolCobaLagi.type = 'button';
      tombolCobaLagi.textContent = 'Coba lagi';
      tombolCobaLagi.addEventListener('click', muatMenu);
      pesan.appendChild(tombolCobaLagi);

      toast(pesanError, 'error');
    }
  }

  formFilter.addEventListener('submit', (event) => {
    event.preventDefault();
    clearTimeout(timerPencarian);
    muatMenu();
  });

  cariMenu.addEventListener('input', () => {
    clearTimeout(timerPencarian);
    timerPencarian = setTimeout(muatMenu, 350);
  });

  filterKategori.addEventListener('change', () => {
    clearTimeout(timerPencarian);
    muatMenu();
  });

  resetFilter.addEventListener('click', () => {
    clearTimeout(timerPencarian);
    cariMenu.value = '';
    filterKategori.value = '';
    muatMenu();
  });

  tbody.addEventListener('click', async (event) => {
    const tombol = event.target.closest('button[data-action]');
    if (!tombol) return;

    const id = tombol.dataset.id;
    const aksi = tombol.dataset.action;

    if (aksi === 'detail') {
      try {
        const response = await fetch(`/api/menu/${id}`);
        const hasil = await response.json();

        if (!response.ok || !hasil.sukses) {
          throw new Error(hasil.pesan || 'Menu tidak ditemukan.');
        }

        const menu = hasil.data;
        detailIsi.replaceChildren();

        if (menu.gambar) {
          const gambar = document.createElement('img');
          gambar.src = '/uploads/menu/' +
            encodeURIComponent(menu.gambar);
          gambar.alt = menu.nama_menu;
          gambar.className = 'detail-img';
          detailIsi.appendChild(gambar);
        }

        const daftar = document.createElement('dl');
        daftar.className = 'detail-list';

        const dataDetail = [
          ['Nama Menu', menu.nama_menu],
          ['Kategori', menu.kategori],
          ['Harga', rupiah(menu.harga)],
          ['Stok', menu.stok],
          ['Deskripsi', menu.deskripsi || '-']
        ];

        dataDetail.forEach(([label, nilai]) => {
          const dt = document.createElement('dt');
          const dd = document.createElement('dd');

          dt.textContent = label;
          dd.textContent = nilai;

          daftar.append(dt, dd);
        });

        detailIsi.appendChild(daftar);
        bukaModal(detail);

      } catch (error) {
        toast(
          error instanceof TypeError
            ? 'Tidak dapat terhubung ke server.'
            : error.message,
          'error'
        );
      }
    }

    if (aksi === 'hapus') {
      const menu = daftarMenu.find(item => String(item.id) === id);
      idHapus = id;

      modalPesan.textContent =
        `Yakin ingin menghapus ${menu?.nama_menu || 'menu ini'}?`;

      bukaModal(modal);
    }
  });

  modalYa.addEventListener('click', async () => {
    if (idHapus === null) return;

    const id = idHapus;
    modalYa.disabled = true;

    try {
      const response = await fetch(`/api/menu/${id}`, {
        method: 'DELETE'
      });

      const hasil = await response.json();

      if (!response.ok || !hasil.sukses) {
        throw new Error(hasil.pesan || 'Gagal menghapus menu.');
      }

      batalHapus();
      await muatMenu();
      toast(hasil.pesan, 'success');

    } catch (error) {
      batalHapus();

      toast(
        error instanceof TypeError
          ? 'Tidak dapat terhubung ke server.'
          : error.message,
        'error'
      );

    } finally {
      modalYa.disabled = false;
    }
  });

  const flash = document.getElementById('flash-data');

  muatMenu().then(() => {
    if (flash && flash.dataset.pesan) {
      toast(flash.dataset.pesan, 'success');
    }
  });
});
