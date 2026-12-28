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

  function tampilkanToast(teks, jenis = 'success') {
    if (!toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast ${jenis}`;
    toast.textContent = teks;

    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3000);
  }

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

    if (!file) {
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