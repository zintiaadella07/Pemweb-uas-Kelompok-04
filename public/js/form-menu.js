document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('form-menu');
  if (!form) return;

  const pesan = document.getElementById('pesan-form');
  const harga = document.getElementById('harga');
  const gambar = document.getElementById('gambar');
  const preview = document.getElementById('preview-gambar');
  const previewHarga = document.getElementById('preview-harga');
  const tombol = form.querySelector('button[type="submit"]');

  let previewUrl = null;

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
    if (previewUrl) URL.revokeObjectURL(previewUrl);

    const file = gambar.files[0];

    if (!file) {
      preview.hidden = true;
      return;
    }

    previewUrl = URL.createObjectURL(file);
    preview.src = previewUrl;
    preview.hidden = false;
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const mode = form.dataset.mode;
    const isEdit = mode === 'edit';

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

      if (!response.ok || !hasil.success) {
        const detail = hasil.errors
          ? hasil.errors.join(' ')
          : '';

        throw new Error(
          detail || hasil.message || 'Gagal menyimpan menu.'
        );
      }

      pesan.textContent = hasil.message;

      const status = isEdit ? 'ubah' : 'tambah';

      window.location.href = `/menu?status=${status}`;

    } catch (error) {
      pesan.textContent = error.message;
      tombol.disabled = false;
    }
  });
});