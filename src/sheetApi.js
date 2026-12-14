const SHEET_URL = 'https://script.google.com/macros/s/AKfycbzGysQkJXWVtrZDO-1aDGAZtqzEi4K50ASAvhyaqSp2zhVF0tB1B3Ay-CdxscuLNI5d/exec'; // <-- JANGAN LUPA GANTI DENGAN LINK /exec MILIKMU
const SHEET_TOKEN = 'rumahku-2026-aman';

async function kirimKeSheet(action, payload) {
  const res = await fetch(SHEET_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ token: SHEET_TOKEN, action, payload }),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Gagal memproses data');
  return data;
}

export async function ambilDataSheet() {
  const res = await fetch(`${SHEET_URL}?token=${encodeURIComponent(SHEET_TOKEN)}`);
  const data = await res.json();
  if (!data.ok) throw new Error(data.error || 'Gagal ambil data');
  return data;
}

export const tambahTransaksiSheet = (transaksi) => kirimKeSheet('addTransaction', transaksi);
export const editTransaksiSheet = (transaksi) => kirimKeSheet('editTransaction', transaksi);
export const hapusTransaksiSheet = (id) => kirimKeSheet('deleteTransaction', { id });
export const tambahTabunganSheet = (tabungan) => kirimKeSheet('addSaving', tabungan);
export const editTabunganSheet = (tabungan) => kirimKeSheet('editSaving', tabungan);
export const hapusTabunganSheet = (id) => kirimKeSheet('deleteSaving', { id });
