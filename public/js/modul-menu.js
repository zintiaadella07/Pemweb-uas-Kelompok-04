document.addEventListener('DOMContentLoaded', () => {
  const formFilter = document.getElementById('form-filter');
  const cariMenu = document.getElementById('cari-menu');
  const filterKategori = document.getElementById('filter-kategori');
  const resetFilter = document.getElementById('reset-filter');
  const tbody = document.getElementById('tbody-menu');
  const jumlah = document.getElementById('jumlah-tampil');
  const pesan = document.getElementById('pesan-menu');
  const kosong = document.getElementById('baris-kosong');

  let daftarMenu = [];
  let nomorPermintaan = 0;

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
    tbody.replaceChildren();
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

      aksi.appendChild(
        buatTombol('Detail', 'detail', menu.id)
      );

      aksi.appendChild(document.createTextNode(' '));

      const edit = document.createElement('a');
      edit.href = `/menu/edit/${menu.id}`;
      edit.textContent = 'Edit';
      aksi.appendChild(edit);

      aksi.appendChild(document.createTextNode(' '));

      aksi.appendChild(
        buatTombol('Hapus', 'hapus', menu.id)
      );

      baris.appendChild(aksi);
      tbody.appendChild(baris);
    });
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

    pesan.textContent = 'Memuat data menu...';

    try {
      const response = await fetch(
        `/api/menu?${params.toString()}`
      );

      const hasil = await response.json();

      if (!response.ok || !hasil.success) {
        throw new Error(
          hasil.message || 'Gagal mengambil data menu.'
        );
      }

      if (permintaan !== nomorPermintaan) return;

      tampilkanMenu(hasil.data);
      pesan.textContent = '';

    } catch (error) {
      if (permintaan !== nomorPermintaan) return;

      pesan.textContent = error.message;
    }
  }

  formFilter.addEventListener('submit', (event) => {
    event.preventDefault();
    muatMenu();
  });

  filterKategori.addEventListener('change', () => {
    muatMenu();
  });

  resetFilter.addEventListener('click', () => {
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

        if (!response.ok || !hasil.success) {
          throw new Error(
            hasil.message || 'Menu tidak ditemukan.'
          );
        }

        const menu = hasil.data;

        alert(
          `Nama Menu: ${menu.nama_menu}\n` +
          `Kategori: ${menu.kategori}\n` +
          `Harga: ${rupiah(menu.harga)}\n` +
          `Stok: ${menu.stok}\n` +
          `Deskripsi: ${menu.deskripsi || '-'}`
        );

      } catch (error) {
        pesan.textContent = error.message;
      }
    }

    if (aksi === 'hapus') {
      const menu = daftarMenu.find(
        item => String(item.id) === id
      );

      const setuju = confirm(
        `Yakin ingin menghapus ${menu?.nama_menu || 'menu ini'}?`
      );

      if (!setuju) return;

      tombol.disabled = true;

      try {
        const response = await fetch(`/api/menu/${id}`, {
          method: 'DELETE'
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.success) {
          throw new Error(
            hasil.message || 'Gagal menghapus menu.'
          );
        }

        await muatMenu();
        pesan.textContent = hasil.message;

      } catch (error) {
        pesan.textContent = error.message;
        tombol.disabled = false;
      }
    }
  });

  const flash = document.getElementById('flash-data');

  muatMenu().then(() => {
    if (flash && flash.dataset.pesan) {
      pesan.textContent = flash.dataset.pesan;
    }
  });
});