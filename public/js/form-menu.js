document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('form-menu');
  if (!form) return;

  const pesan = document.getElementById('pesan-form');
  const harga = document.getElementById('harga');
  const gambar = document.getElementById('gambar');
  const preview = document.getElementById('preview-gambar');
  const previewHarga = document.getElementById('preview-harga');
  const tombol = form.querySelector('button[type="submit"]');
  const toastContainer = document.getElementById('toast-container');

  let previewUrl = null;
  const BATAS_GAMBAR = 2 * 1024 * 1024;

  const ATURAN = {
    nama_menu: {
      re: /^[\p{L}\p{N}][\p{L}\p{N}\s.,'&()\/-]{0,99}$/u,
      pesan: 'Nama menu harus 1-100 karakter.'
    },
    kategori: {
      re: /^(Makanan|Minuman)$/,
      pesan: 'Pilih kategori Makanan atau Minuman.'
    },
    harga: {
      re: /^[1-9]\d{0,7}$/,
      pesan: 'Harga harus berupa angka bulat lebih dari 0.'
    },
    stok: {
      re: /^(0|[1-9]\d{0,5})$/,
      pesan: 'Stok harus berupa bilangan bulat 0 atau lebih.'
    },
    deskripsi: {
      re: /^[^<>]{0,500}$/,
      pesan: 'Deskripsi maksimal 500 karakter tanpa tanda < atau >.'
    }
  };

  function tampilkanToast(teks, jenis = 'success') {
    if (!toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast ${jenis}`;
    toast.textContent = teks;

    toastContainer.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }

  function validasiField(input) {
    if (input.type === 'file') {
      const file = input.files[0];

      if (!file) return '';

      if (!/\.(jpe?g|png)$/i.test(file.name)) {
        return 'Gambar harus berformat JPG, JPEG, atau PNG.';
      }

      if (file.size > BATAS_GAMBAR) {
        return 'Ukuran gambar maksimal 2 MB.';
      }

      return '';
    }

    const aturan = ATURAN[input.name];
    if (!aturan) return '';

    const nilai = input.value.trim();

    if (!nilai && input.name === 'deskripsi') return '';
    if (!nilai) return `${input.name} wajib diisi.`;

    return aturan.re.test(nilai) ? '' : aturan.pesan;
  }

  form.addEventListener('input', (event) => {
    if (!event.target.name) return;

    const error = validasiField(event.target);
    event.target.classList.toggle('is-invalid', !!error);
  });

  function tampilkanHarga() {
    previewHarga.textContent = harga.value
      ? new Intl.NumberFormat('id-ID', {
          style: 'currency',
          currency: 'IDR',
          maximumFractionDigits: 0
        }).format(Number(harga.value))
      : '';
  }

  harga.addEventListener('input', tampilkanHarga);
  tampilkanHarga();

  gambar.addEventListener('change', () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }

    const file = gambar.files[0];

    if (!file || validasiField(gambar)) {
      preview.hidden = true;
      preview.removeAttribute('src');
      return;
    }

    previewUrl = URL.createObjectURL(file);
    preview.src = previewUrl;
    preview.hidden = false;
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const fields = form.querySelectorAll('[name]');

    for (const field of fields) {
      const error = validasiField(field);

      if (error) {
        pesan.textContent = error;
        tampilkanToast(error, 'error');
        field.focus();
        return;
      }
    }

    const isEdit = form.dataset.mode === 'edit';

    const url = isEdit
      ? `/api/menu/${form.dataset.id}`
      : '/api/menu';

    const method = isEdit ? 'PUT' : 'POST';
    const data = new FormData(form);

    tombol.disabled = true;
    pesan.textContent = 'Menyimpan data...';

    try {
      const response = await fetch(url, {
        method: method,
        body: data
      });

      const hasil = await response.json();

      if (!response.ok || !hasil.sukses) {
        const detail = Array.isArray(hasil.errors)
          ? hasil.errors.join(' ')
          : '';

        throw new Error(
          detail || hasil.pesan || 'Gagal menyimpan menu.'
        );
      }

      const pesanSukses = hasil.pesan ||
        'Menu berhasil disimpan.';

      pesan.textContent = pesanSukses;
      tampilkanToast(pesanSukses, 'success');

      if (!isEdit) {
        form.reset();

        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
          previewUrl = null;
        }

        preview.hidden = true;
        preview.removeAttribute('src');
        tampilkanHarga();
      }

    } catch (error) {
      pesan.textContent = error.message;
      tampilkanToast(error.message, 'error');

    } finally {
      tombol.disabled = false;
    }
  });
});
EOF