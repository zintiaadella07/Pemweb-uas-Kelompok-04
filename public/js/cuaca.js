'use strict';
(() => {
  const URL_CUACA = 'https://api.open-meteo.com/v1/forecast?latitude=-8.65&longitude=115.22'
    + '&daily=temperature_2m_max,precipitation_probability_max&timezone=Asia%2FMakassar&forecast_days=3';
  const status = document.getElementById('cuaca-status');
  const daftar = document.getElementById('cuaca-daftar');
  const retry = document.getElementById('cuaca-retry');

  async function muatCuaca() {
    status.textContent = 'Memuat cuaca...';
    retry.classList.add('hidden');
    retry.disabled = true;
    try {
      const res = await fetch(URL_CUACA, { signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`HTTP Error ${res.status}`);
      const { daily } = await res.json();
      const items = daily.time.map((tanggal, i) => {
        const li = document.createElement('li');
        li.textContent = `${tanggal}: maks ${daily.temperature_2m_max[i]}°C, `
          + `peluang hujan ${daily.precipitation_probability_max[i]}%`;
        return li;
      });
      daftar.replaceChildren(...items);
      status.textContent = items.length ? '' : 'Data cuaca kosong.';
    } catch (err) {
      console.error(err);
      daftar.replaceChildren();
      status.textContent = 'Cuaca gagal dimuat. Periksa koneksi internet.';
      retry.classList.remove('hidden');
    } finally {
      retry.disabled = false;
    }
  }

  retry.addEventListener('click', muatCuaca);
  muatCuaca();
})();