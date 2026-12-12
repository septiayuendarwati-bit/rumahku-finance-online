const SHEET_URL = 'https://script.google.com/macros/s/AKfycbzGysQkJXWVtrZDO-1aDGAZtqzEi4K50ASAvhyaqSp2zhVF0tB1B3Ay-CdxscuLNI5d/exec';
const SHEET_TOKEN = 'rumahku-2026-aman';

export async function ambilDataSheet() {
  const res = await fetch(
    `${SHEET_URL}?token=${encodeURIComponent(SHEET_TOKEN)}`
  );
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Gagal ambil data');
  return data;
}

export async function tambahTransaksiSheet(transaksi) {
  const res = await fetch(SHEET_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      token: SHEET_TOKEN,
      action: 'addTransaction',
      payload: transaksi,
    }),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Gagal simpan transaksi');
  return data;
}
