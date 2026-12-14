import { useEffect, useMemo, useState } from "react";
import "./App.css";
import {
  ambilDataSheet,
  tambahTransaksiSheet,
  editTransaksiSheet,
  hapusTransaksiSheet,
  tambahTabunganSheet,
  editTabunganSheet,
  hapusTabunganSheet
} from './sheetApi';




const STORAGE_KEY = "rumahku_transactions";
const BUDGET_KEY = "rumahku_budget";

const incomeCategories = ["Gaji", "Bonus", "Usaha", "Hadiah", "Lainnya"];
const expenseCategories = [
  "Makanan",
  "Belanja",
  "Transportasi",
  "Pendidikan",
  "Kesehatan",
  "Rumah Tangga",
  "Hiburan",
  "Bon Exootees",
  "Tabungan",
  "Iuran Sekolah",
];


function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function readTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "-";
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function App() {
  const [transactions, setTransactions] = useState(readTransactions);
  const [budget, setBudget] = useState(() => {
    const saved = Number(localStorage.getItem(BUDGET_KEY));
    return Number.isFinite(saved) && saved > 0 ? saved : 5000000;
  });
  const [type, setType] = useState("Pengeluaran");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Makanan");
  const [date, setDate] = useState(localDateString());
  const [note, setNote] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [query, setQuery] = useState("");
  const [filterType, setFilterType] = useState("Semua");const [reportMonth, setReportMonth] = useState(localDateString().slice(0, 7));
  const [notice, setNotice] = useState("");
    // --- STATE & FUNGSI TABUNGAN ---
  const [savings, setSavings] = useState([]);
  const [savingType, setSavingType] = useState("Setor");
  const [savingAmount, setSavingAmount] = useState("");
  const [savingDate, setSavingDate] = useState(localDateString());
  const [savingNote, setSavingNote] = useState("");

  const totalTabungan = useMemo(() => {
    return savings.reduce((acc, item) => {
      return item.type === "Setor" ? acc + item.amount : acc - item.amount;
    }, 0);
  }, [savings]);

  const [editingSavingId, setEditingSavingId] = useState(null);

  function resetSavingForm() {
    setEditingSavingId(null);
    setSavingType("Setor");
    setSavingAmount("");
    setSavingDate(localDateString());
    setSavingNote("");
  }

  function handleSavingSubmit(e) {
    e.preventDefault();
    const num = Math.round(Number(savingAmount));
    if (!num || num <= 0) return;

    const idSav = editingSavingId || `SAV-${Date.now()}`;
    const itemTabungan = {
      id: idSav,
      date: savingDate,
      type: savingType,
      amount: num,
      note: savingNote.trim(),
    };

    // Transaksi pasangan otomatis (Setor = Pengeluaran, Tarik = Pemasukan)
    const txPasangan = {
      id: `TX-${idSav}`,
      date: savingDate,
      type: savingType === "Setor" ? "Pengeluaran" : "Pemasukan",
      amount: num,
      category: savingType === "Setor" ? "Tabungan" : "Lainnya",
      note: savingNote.trim()
        ? `${savingType} Tabungan: ${savingNote.trim()}`
        : `${savingType} Tabungan`,
    };

    const payloadSheetTx = {
      id: txPasangan.id,
      date: txPasangan.date,
      type: txPasangan.type,
      amount: txPasangan.amount,
      walletId: '',
      toWalletId: '',
      categoryId: txPasangan.category,
      note: txPasangan.note,
    };

    if (!editingSavingId) {
      setSavings((prev) => [itemTabungan, ...prev]);
      setTransactions((prev) => [txPasangan, ...prev]);
      setNotice(`Tabungan (${savingType}) dicatat & otomatis masuk ${txPasangan.type.toLowerCase()}.`);

      tambahTabunganSheet(itemTabungan).catch(() =>
        setNotice("Tabungan tersimpan di layar, tapi gagal kirim ke Google Sheets.")
      );
      tambahTransaksiSheet(payloadSheetTx).catch(() => {});
    } else {
      setSavings((prev) =>
        prev.map((item) => (item.id === editingSavingId ? itemTabungan : item))
      );
      setTransactions((prev) =>
        prev.map((item) => (item.id === txPasangan.id ? txPasangan : item))
      );
      setNotice("Data tabungan & transaksi terkait diperbarui.");

      editTabunganSheet(itemTabungan).catch(() =>
        setNotice("Perubahan tersimpan di layar, tapi gagal update Google Sheets.")
      );
      editTransaksiSheet(payloadSheetTx).catch(() => {});
    }
    resetSavingForm();
  }

  function editSaving(item) {
    setEditingSavingId(item.id);
    setSavingType(item.type);
    setSavingAmount(String(item.amount));
    setSavingDate(item.date);
    setSavingNote(item.note || "");
  }

  function deleteSaving(id) {
    if (window.confirm("Yakin ingin menghapus catatan tabungan ini? (Transaksi terkait juga akan terhapus)")) {
      setSavings((prev) => prev.filter((item) => item.id !== id));
      setTransactions((prev) => prev.filter((item) => item.id !== `TX-${id}`));
      if (editingSavingId === id) resetSavingForm();
      setNotice("Catatan tabungan & transaksi terkait dihapus.");

      hapusTabunganSheet(id).catch(() =>
        setNotice("Terhapus di layar, tapi gagal menghapus di Google Sheets.")
      );
      hapusTransaksiSheet(`TX-${id}`).catch(() => {});
    }
  }

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    } catch {
      setNotice("Penyimpanan browser penuh. Ekspor cadangan data Anda.");
    }
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem(BUDGET_KEY, String(budget));
  }, [budget]);
 useEffect(() => {
  ambilDataSheet()
    .then((data) => {
      if (!Array.isArray(data.transactions)) return;
      const dariSheet = data.transactions
        .map((row) => ({
          id: String(row.id || ''),
          date: String(row.date || '').slice(0, 10),
          type: String(row.type || 'Pengeluaran'),
          amount: Number(row.amount) || 0,
          category: String(row.categoryId || 'Lainnya'),
          note: String(row.note || ''),
        }))
        .filter((item) => item.id && item.amount > 0)
        .reverse();

      setTransactions(dariSheet);
            if (Array.isArray(data.savings)) {
        const tabunganSheet = data.savings
          .map((row) => ({
            id: String(row.id || ''),
            date: String(row.date || '').slice(0, 10),
            type: String(row.type || 'Setor'),
            amount: Number(row.amount) || 0,
            note: String(row.note || ''),
          }))
          .filter((item) => item.id && item.amount > 0)
          .reverse();
        setSavings(tabunganSheet);
      }

    })
    .catch((err) => {
      console.error('Gagal baca Google Sheets:', err);
      setNotice('Gagal memuat data dari Google Sheets.');
    });
}, []);



  const currentMonth = localDateString().slice(0, 7);
  const monthTransactions = useMemo(
    () => transactions.filter((item) => item.date?.startsWith(currentMonth)),
    [transactions, currentMonth]
  );

  const income = monthTransactions
    .filter((item) => item.type === "Pemasukan")
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const expense = monthTransactions
    .filter((item) => item.type === "Pengeluaran")
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const balance = income - expense;
  const budgetPercent = budget > 0 ? Math.min((expense / budget) * 100, 100) : 0;
  const remaining = budget - expense;const reportTransactions = useMemo(
  () => transactions.filter((item) => item.date?.startsWith(reportMonth)),
  [transactions, reportMonth]
);

const reportIncome = reportTransactions
  .filter((item) => item.type === "Pemasukan")
  .reduce((sum, item) => sum + Number(item.amount), 0);

const reportExpense = reportTransactions
  .filter((item) => item.type === "Pengeluaran")
  .reduce((sum, item) => sum + Number(item.amount), 0);

const reportBalance = reportIncome - reportExpense;

const expenseByCategory = useMemo(() => {
  const totals = {};

  reportTransactions
    .filter((item) => item.type === "Pengeluaran")
    .forEach((item) => {
      totals[item.category] = (totals[item.category] || 0) + Number(item.amount);
    });

  return Object.entries(totals)
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total);
}, [reportTransactions]);

const largestCategoryExpense = Math.max(
  1,
  ...expenseByCategory.map((item) => item.total)
);

  const visibleTransactions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return [...transactions]
      .filter((item) => filterType === "Semua" || item.type === filterType)
      .filter((item) => {
        if (!normalizedQuery) return true;
        return [item.category, item.note, item.date, item.type]
          .some((value) => String(value || "").toLowerCase().includes(normalizedQuery));
      })
      .sort((a, b) => `${b.date}-${b.id}`.localeCompare(`${a.date}-${a.id}`));
  }, [transactions, query, filterType]);

  function resetForm() {
    setAmount("");
    setNote("");
    setDate(localDateString());
    setType("Pengeluaran");
    setCategory("Makanan");
    setEditingId(null);
  }

  function handleTypeChange(nextType) {
    setType(nextType);
    setCategory(nextType === "Pemasukan" ? incomeCategories[0] : expenseCategories[0]);
  }

  function handleSubmit(event) {
    event.preventDefault();
    const numericAmount = Math.round(Number(amount));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setNotice("Masukkan nominal lebih besar dari Rp 0.");
      return;
    }
    if (!date) {
      setNotice("Pilih tanggal transaksi terlebih dahulu.");
      return;
    }

    const transaction = {
      id: editingId ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type,
      amount: numericAmount,
      category,
      date,
      note: note.trim(),
    };

    setTransactions((previous) =>
      editingId
        ? previous.map((item) => item.id === editingId ? transaction : item)
        : [transaction, ...previous]
    );
      const payloadSheet = {
      id: transaction.id,
      date: transaction.date,
      type: transaction.type,
      amount: transaction.amount,
      walletId: '',
      toWalletId: '',
      categoryId: transaction.category,
      note: transaction.note,
    };

    if (!editingId) {
      tambahTransaksiSheet(payloadSheet).catch(() =>
        setNotice('Tersimpan di layar, tapi gagal kirim ke Google Sheets.')
      );
    } else {
      editTransaksiSheet(payloadSheet).catch(() =>
        setNotice('Perubahan di layar tersimpan, tapi gagal update Google Sheets.')
      );
    }
    // --- SINKRONISASI DUA ARAH KE FITUR TABUNGAN ---
    const idSavPasangan = `SAV-${transaction.id}`;
    if (transaction.type === "Pengeluaran" && transaction.category === "Tabungan") {
      const savItem = {
        id: idSavPasangan,
        date: transaction.date,
        type: "Setor",
        amount: transaction.amount,
        note: transaction.note || "Setor dari transaksi",
      };

      const sudahAdaDiTabungan = savings.some((s) => s.id === idSavPasangan);
      if (!sudahAdaDiTabungan) {
        setSavings((prev) => [savItem, ...prev]);
        tambahTabunganSheet(savItem).catch(() => {});
      } else {
        setSavings((prev) =>
          prev.map((s) => (s.id === idSavPasangan ? savItem : s))
        );
        editTabunganSheet(savItem).catch(() => {});
      }
    } else {
      // Jika sebelumnya kategori Tabungan lalu di-edit menjadi kategori lain, hapus dari tabungan
      const adaDiTabungan = savings.some((s) => s.id === idSavPasangan);
      if (adaDiTabungan) {
        setSavings((prev) => prev.filter((s) => s.id !== idSavPasangan));
        hapusTabunganSheet(idSavPasangan).catch(() => {});
      }
    }


    setNotice(editingId ? "Transaksi berhasil diperbarui." : "Transaksi berhasil disimpan.");
    resetForm();
  }

  function editTransaction(item) {
    setEditingId(item.id);
    setType(item.type);
    setAmount(String(item.amount));
    setCategory(item.category);
    setDate(item.date);
    setNote(item.note || "");
    document.getElementById("form-transaksi")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function deleteTransaction(id) {
    if (window.confirm("Yakin ingin menghapus transaksi ini?")) {
            setSavings((prev) => prev.filter((s) => s.id !== `SAV-${id}`));
      hapusTabunganSheet(`SAV-${id}`).catch(() => {});

      setTransactions((previous) => previous.filter((item) => item.id !== id));
      if (editingId === id) resetForm();
      setNotice("Transaksi dihapus.");
    }
  }

  function exportMonthlyCsv() {
  if (reportTransactions.length === 0) {
    setNotice("Belum ada transaksi pada periode laporan ini.");
    return;
  }

   const escapeCsv = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  const rows = [
    ["Tanggal", "Jenis", "Kategori", "Nominal", "Catatan"],
    ...[...reportTransactions]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((item) => [item.date, item.type, item.category, item.amount, item.note || ""]),
    [],
    ["Ringkasan Arus Kas", "", "", "", ""],
    ["Total Pemasukan", "", "", reportIncome, ""],
    ["Total Pengeluaran", "", "", reportExpense, ""],
    ["Arus Kas Bersih", "", "", reportBalance, ""],
    ["Total Saldo Tabungan Akumulatif", "", "", totalTabungan, ""],
    [],
    ["Rincian Pengeluaran per Kategori", "Nominal", "Persentase", "", ""],
    ...expenseByCategory.map((cat) => [
      cat.name,
      cat.total,
      reportExpense > 0 ? `${((cat.total / reportExpense) * 100).toFixed(1)}%` : "0%",
      "",
      "",
    ]),
  ];


  const csv = "\uFEFF" + rows.map((row) => row.map(escapeCsv).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `laporan-sae-${reportMonth}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  setNotice(`Laporan ${reportMonth} berhasil diunduh.`);
}

 function exportBackup() {

    const payload = {
      app: "SAE Finance",
      exportedAt: new Date().toISOString(),
      budget,
      transactions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sae-finance-backup-${localDateString()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setNotice("Cadangan data berhasil dibuat.");
  }

  function importBackup(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!Array.isArray(data.transactions)) throw new Error("Format tidak sesuai");
        const valid = data.transactions.every((item) =>
          item && ["Pemasukan", "Pengeluaran"].includes(item.type) &&
          Number(item.amount) > 0 && typeof item.date === "string"
        );
        if (!valid) throw new Error("Data transaksi tidak valid");
        if (!window.confirm("Impor akan mengganti data transaksi dan anggaran saat ini. Lanjutkan?")) return;
        setTransactions(data.transactions);
        if (Number(data.budget) > 0) setBudget(Number(data.budget));
        setNotice("Cadangan berhasil dipulihkan.");
      } catch {
        setNotice("File cadangan tidak valid atau rusak.");
      } finally {
        event.target.value = "";
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#dashboard" aria-label="Rumahku Finance">
         <img src="/logo.png" alt="Logo SAE Finance" className="brand-logo-img" />
<span><strong>SAE</strong><small>FINANCE</small></span>

        </a>

        <div className="side-label">WORKSPACE</div>
        <nav className="side-nav">
          <a className="nav-link active" href="#dashboard"><span>◫</span> Dashboard</a>
          <a className="nav-link" href="#form-transaksi"><span>↔</span> Transaksi</a>
          <a className="nav-link" href="#anggaran"><span>▤</span> Anggaran</a>
          <a className="nav-link" href="#riwayat"><span>▥</span> Riwayat</a><a className="nav-link" href="#laporan"><span>◷</span> Laporan</a>
        </nav>

        <div className="side-label side-label-spaced">KEUANGAN</div>
        <nav className="side-nav">
          <a className="nav-link" href="#fitur-lanjutan"><span>◇</span> Rencana Keuangan</a>
          <a className="nav-link" href="#cadangan"><span>⬡</span> Cadangan Data</a>
        </nav>

        <div className="sidebar-bottom">
          <div className="avatar">RF</div>
          <div><strong>Rumah Tangga</strong><small>Ruang keuangan keluarga</small></div>
        </div>
      </aside>

      <main className="main-content" id="dashboard">
        <header className="topbar">
          <div>
            <div className="eyebrow">OVERVIEW <span>•</span> KEUANGAN KELUARGA</div>
            <h1><img src="/logo.png" alt="Logo" className="mobile-header-logo" /> SAE Finance</h1>

            <p className="page-subtitle">Satu tempat untuk memahami dan mengelola keuangan rumah Anda.</p>
          </div>
          <div className="date-chip"><span className="date-dot" />{new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
        </header>

        <section className="hero-card">
          <div className="hero-copy">
            <span className="hero-kicker">FINANCIAL WELLNESS, MADE SIMPLE</span>
            <h2>Keuangan keluarga lebih tertata,<br />masa depan lebih terencana.</h2>
            <p>Pantau arus uang, kendalikan pengeluaran, dan bangun kebiasaan finansial yang lebih sehat.</p>
            <a href="#form-transaksi" className="hero-action">+ Catat transaksi</a>
          </div>
          <div className="hero-orbit" aria-hidden="true"><div className="orbit-ring" /><div className="orbit-core">R</div><span className="orbit-spark">✦</span></div>
        </section>

        <section className="section-heading">
          <div><span className="section-kicker">RINGKASAN BULAN INI</span><h2>Gambaran keuangan</h2></div>
          <span className="period-pill">{new Date().toLocaleDateString("id-ID", { month: "long", year: "numeric" })}</span>
        </section>
 

        <section className="summary-grid">
          <article className="metric-card">
            <div className="metric-top"><span className="metric-label">Pemasukan</span><span className="metric-icon income-icon">↗</span></div>
            <strong className="metric-value">{formatRupiah(income)}</strong>
            <span className="metric-foot">Total pemasukan bulan ini</span>
          </article>
          <article className="metric-card">
            <div className="metric-top"><span className="metric-label">Pengeluaran</span><span className="metric-icon expense-icon">↘</span></div>
            <strong className="metric-value">{formatRupiah(expense)}</strong>
            <span className="metric-foot">Total pengeluaran bulan ini</span>
          </article>
          <article className="metric-card balance-card">
            <div className="metric-top"><span className="metric-label">Arus kas bersih</span><span className="metric-icon balance-icon">◇</span></div>
            <strong className="metric-value">{formatRupiah(balance)}</strong>
            <span className="metric-foot">Pemasukan dikurangi pengeluaran</span>
                  </article>
          <article className="metric-card">
            <div className="metric-top"><span className="metric-label">Total tabungan</span><span className="metric-icon income-icon">◇</span></div>
            <strong className="metric-value">{formatRupiah(totalTabungan)}</strong>
            <span className="metric-foot">Saldo tabungan akumulatif</span>
          </article>
        </section>

        {notice && <div className="notice" role="status"><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Tutup pesan">×</button></div>}

        <section className="workspace-grid">
          <article className="panel transaction-form-panel" id="form-transaksi">
            <div className="panel-heading">
              <div><span className="section-kicker">CATAT ARUS KAS</span><h2>{editingId ? "Ubah transaksi" : "Transaksi baru"}</h2><p>Masukkan detail uang masuk atau keluar.</p></div>
              <span className="panel-symbol">＋</span>
            </div>
            <form onSubmit={handleSubmit}>
              <label>Jenis transaksi</label>
              <div className="segmented-control">
                <button type="button" className={type === "Pemasukan" ? "segment selected income-selected" : "segment"} onClick={() => handleTypeChange("Pemasukan")}>↗ Pemasukan</button>
                <button type="button" className={type === "Pengeluaran" ? "segment selected expense-selected" : "segment"} onClick={() => handleTypeChange("Pengeluaran")}>↘ Pengeluaran</button>
              </div>

              <label htmlFor="amount">Nominal (Rupiah)</label>
              <div className="amount-input"><span>Rp</span><input id="amount" type="number" inputMode="numeric" min="1" step="1" placeholder="0" value={amount} onChange={(event) => setAmount(event.target.value)} required /></div>
              {Number(amount) > 0 && (
  <small className="period-pill">Pratinjau: {formatRupiah(Math.round(Number(amount)))}</small>
)}


              <div className="form-two-columns">
                <div><label htmlFor="category">Kategori</label><select id="category" value={category} onChange={(event) => setCategory(event.target.value)}>{(type === "Pemasukan" ? incomeCategories : expenseCategories).map((item) => <option key={item}>{item}</option>)}</select></div>
                <div><label htmlFor="date">Tanggal</label><input id="date" type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></div>
              </div>

              <label htmlFor="note">Catatan <span className="optional-label">OPSIONAL</span></label>
              <input id="note" type="text" maxLength="100" placeholder="Contoh: Belanja kebutuhan mingguan" value={note} onChange={(event) => setNote(event.target.value)} />

              <div className="form-actions">
                <button className="primary-button" type="submit">{editingId ? "Simpan perubahan" : "Simpan transaksi"} <span>→</span></button>
                {editingId && <button className="secondary-button" type="button" onClick={resetForm}>Batal</button>}
              </div>
            </form>
          </article>

          <article className="panel budget-panel" id="anggaran">
            <div className="panel-heading">
              <div><span className="section-kicker">KONTROL PENGELUARAN</span><h2>Anggaran bulanan</h2><p>Tetapkan batas pengeluaran keluarga.</p></div>
              <span className="panel-symbol budget-symbol">◷</span>
            </div>
            <label htmlFor="budget">Batas anggaran (Rupiah)</label>
            <div className="amount-input"><span>Rp</span><input id="budget" type="number" min="1" step="1" value={budget} onChange={(event) => setBudget(Math.max(1, Number(event.target.value)))} /></div>
            <div className="budget-summary"><div><span>Terpakai</span><strong>{formatRupiah(expense)}</strong></div><div className="budget-remaining"><span>Tersisa</span><strong className={remaining < 0 ? "over-budget" : ""}>{formatRupiah(remaining)}</strong></div></div>
            <div className="progress-track"><div className={`progress-fill ${budgetPercent >= 100 ? "progress-danger" : ""}`} style={{ width: `${budgetPercent}%` }} /></div>
            <div className="progress-meta"><span>{budgetPercent.toFixed(0)}% digunakan</span><span>{formatRupiah(budget)}</span></div>
            <div className={`budget-message ${remaining < 0 ? "budget-warning" : ""}`}>{remaining < 0 ? "Anggaran terlampaui. Tinjau kembali pengeluaran bulan ini." : budgetPercent >= 80 ? "Pengeluaran mendekati batas anggaran. Tetap bijak berbelanja." : "Anda masih berada dalam batas anggaran. Pertahankan kebiasaan baik ini."}</div>
          </article>
        </section>

        <section className="panel history-panel" id="riwayat">
          <div className="panel-heading history-heading">
            <div><span className="section-kicker">AKTIVITAS TERBARU</span><h2>Riwayat transaksi</h2><p>{transactions.length} transaksi tersimpan di perangkat ini.</p></div>
            <span className="count-pill">{transactions.length} data</span>
          </div>
          <div className="history-tools">
            <div className="search-box"><span>⌕</span><input aria-label="Cari transaksi" placeholder="Cari kategori atau catatan..." value={query} onChange={(event) => setQuery(event.target.value)} /></div>
            <select aria-label="Filter jenis transaksi" value={filterType} onChange={(event) => setFilterType(event.target.value)}><option>Semua</option><option>Pemasukan</option><option>Pengeluaran</option></select>
          </div>
          {visibleTransactions.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">◇</div><strong>{transactions.length ? "Transaksi tidak ditemukan" : "Belum ada transaksi"}</strong><p>{transactions.length ? "Coba ubah kata pencarian atau filter." : "Transaksi pertama Anda akan muncul di sini setelah disimpan."}</p></div>
          ) : (
            <div className="transaction-list">
              {visibleTransactions.map((item) => (
                <div className="transaction-row" key={item.id}>
                  <div className={`transaction-category-icon ${item.type === "Pemasukan" ? "row-income" : "row-expense"}`}>{item.type === "Pemasukan" ? "↗" : "↘"}</div>
                  <div className="transaction-description"><strong>{item.category}</strong><span>{item.note || item.type} · {formatDate(item.date)}</span></div>
                  <strong className={`transaction-amount ${item.type === "Pemasukan" ? "income-text" : "expense-text"}`}>{item.type === "Pemasukan" ? "+" : "−"}{formatRupiah(item.amount)}</strong>
                  <div className="row-actions"><button type="button" onClick={() => editTransaction(item)} aria-label="Edit transaksi">Edit</button><button type="button" onClick={() => deleteTransaction(item.id)} aria-label="Hapus transaksi">Hapus</button></div>
                </div>
              ))}
            </div>
          )}
        </section><section className="panel report-panel" id="laporan">
  <div className="panel-heading report-heading">
    <div>
      <span className="section-kicker">ANALISIS KEUANGAN</span>
      <h2>Laporan keuangan</h2>
      <p>Ringkasan arus kas dan rincian pengeluaran keluarga.</p>
    </div>

    <span className="panel-symbol">◷</span>
  </div>

  <div className="report-filter">
    <label htmlFor="report-month">Periode laporan</label>
    <input
      id="report-month"
      type="month"
      value={reportMonth}
      onChange={(event) => setReportMonth(event.target.value)}
    />
    <button
  type="button"
  className="secondary-button"
  onClick={exportMonthlyCsv}
>
  ↓ Unduh CSV bulan ini
</button>

  </div>

  <div className="report-summary">
    <article className="report-metric">
      <span>Total pemasukan</span>
      <strong className="income-text">{formatRupiah(reportIncome)}</strong>
    </article>

    <article className="report-metric">
      <span>Total pengeluaran</span>
      <strong className="expense-text">{formatRupiah(reportExpense)}</strong>
    </article>

    <article className="report-metric report-net">
      <span>Arus kas bersih</span>
      <strong className={reportBalance >= 0 ? "income-text" : "expense-text"}>
        {formatRupiah(reportBalance)}
      </strong>
    </article>
  </div>

  <div className="report-category">
    <div className="report-subheading">
      <div>
        <span className="section-kicker">RINCIAN PENGELUARAN</span>
        <h3>Pengeluaran per kategori</h3>
      </div>
      <span className="count-pill">{expenseByCategory.length} kategori</span>
    </div>
    {expenseByCategory.length > 0 && (() => {
      const pieColors = ["#2563eb", "#16a34a", "#f59e0b", "#dc2626", "#8b5cf6", "#06b6d4", "#ec4899", "#64748b", "#14b8a6", "#f97316"];
      let currentPercent = 0;
      const gradientParts = expenseByCategory.map((item, idx) => {
        const pct = reportExpense > 0 ? (item.total / reportExpense) * 100 : 0;
        const color = pieColors[idx % pieColors.length];
        const start = currentPercent;
        const end = currentPercent + pct;
        currentPercent = end;
        return `${color} ${start.toFixed(1)}% ${end.toFixed(1)}%`;
      });

      return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "center", margin: "20px 0", padding: "16px", background: "#f8fafc", borderRadius: "14px" }}>
          <div
            style={{
              width: "160px",
              height: "160px",
              borderRadius: "50%",
              background: `conic-gradient(${gradientParts.join(", ")})`,
              position: "relative",
              flexShrink: 0,
              margin: "0 auto"
            }}
          >
            <div style={{ position: "absolute", inset: "32px", background: "#f8fafc", borderRadius: "50%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
              <small style={{ fontSize: "11px", color: "#64748b" }}>Total Keluar</small>
              <strong style={{ fontSize: "12px", color: "#0f172a" }}>{formatRupiah(reportExpense)}</strong>
            </div>
          </div>

          <div style={{ flex: 1, minWidth: "200px", display: "flex", flexDirection: "column", gap: "8px" }}>
            {expenseByCategory.map((item, idx) => {
              const pct = reportExpense > 0 ? ((item.total / reportExpense) * 100).toFixed(1) : 0;
              return (
                <div key={item.name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "14px" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ width: "12px", height: "12px", borderRadius: "3px", background: pieColors[idx % pieColors.length], display: "inline-block" }} />
                    <strong>{item.name}</strong>
                  </span>
                  <span>{pct}% ({formatRupiah(item.total)})</span>
                </div>
              );
            })}
          </div>
        </div>
      );
    })()}

    {expenseByCategory.length === 0 ? (
      <div className="empty-state report-empty">
        <div className="empty-icon">◇</div>
        <strong>Belum ada pengeluaran</strong>
        <p>Data kategori akan muncul setelah ada transaksi pengeluaran pada periode ini.</p>
      </div>
    ) : (
      <div className="category-report-list">
        {expenseByCategory.map((item) => (
          <div className="category-report-item" key={item.name}>
            <div className="category-report-info">
              <strong>{item.name}</strong>
              <span>{formatRupiah(item.total)}</span>
            </div>

            <div className="category-report-track">
              <div
                className="category-report-fill"
                style={{
                  width: `${(item.total / largestCategoryExpense) * 100}%`
                }}
              />
            </div>
          </div>
        ))}
      </div>
    )}
  </div>

  <div className="report-footer">
    Total {reportTransactions.length} transaksi pada periode yang dipilih.
  </div>
</section>
        <section className="panel" id="tabungan">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">AKUMULASI DANA</span>
              <h2>Tabungan Keluarga</h2>
              <p>Saldo terus terakumulasi lintas bulan hingga ada penarikan.</p>
            </div>
            <span className="panel-symbol">◇</span>
          </div>

          <div className="report-summary" style={{ marginBottom: "20px" }}>
            <article className="report-metric">
              <span>Total Saldo Tabungan Saat Ini</span>
              <strong className="income-text" style={{ fontSize: "1.4rem" }}>{formatRupiah(totalTabungan)}</strong>
            </article>
          </div>

          <form onSubmit={handleSavingSubmit}>
            <div className="segmented-control" style={{ marginBottom: "12px" }}>
              <button type="button" className={savingType === "Setor" ? "segment selected income-selected" : "segment"} onClick={() => setSavingType("Setor")}>↗ Setor Tabungan</button>
              <button type="button" className={savingType === "Tarik" ? "segment selected expense-selected" : "segment"} onClick={() => setSavingType("Tarik")}>↘ Tarik Tabungan</button>
            </div>

            <div className="form-two-columns">
              <div>
                <label htmlFor="saving-amount">Nominal (Rupiah)</label>
                <div className="amount-input"><span>Rp</span><input id="saving-amount" type="number" min="1" step="1" placeholder="0" value={savingAmount} onChange={(e) => setSavingAmount(e.target.value)} required /></div>
              </div>
              <div>
                <label htmlFor="saving-date">Tanggal</label>
                <input id="saving-date" type="date" value={savingDate} onChange={(e) => setSavingDate(e.target.value)} required />
              </div>
            </div>

            <label htmlFor="saving-note">Catatan Tabungan</label>
            <input id="saving-note" type="text" placeholder="Contoh: Tabungan rutin bulanan" value={savingNote} onChange={(e) => setSavingNote(e.target.value)} />

                     <div className="form-actions">
            <button className="primary-button" type="submit">
              {editingSavingId ? "Simpan perubahan" : `Simpan ${savingType}`} <span>→</span>
            </button>
            {editingSavingId && (
              <button className="secondary-button" type="button" onClick={resetSavingForm}>
                Batal
              </button>
            )}
          </div>
        </form>

        {savings.length > 0 && (
          <div className="transaction-list" style={{ marginTop: "20px" }}>
            {savings.map((item) => (
              <div className="transaction-row" key={item.id}>
                <div className={`transaction-category-icon ${item.type === "Setor" ? "row-income" : "row-expense"}`}>{item.type === "Setor" ? "↗" : "↘"}</div>
                <div className="transaction-description"><strong>{item.type} Tabungan</strong><span>{item.note || "-"} · {formatDate(item.date)}</span></div>
                <strong className={`transaction-amount ${item.type === "Setor" ? "income-text" : "expense-text"}`}>{item.type === "Setor" ? "+" : "−"}{formatRupiah(item.amount)}</strong>
                <div className="row-actions">
                  <button type="button" onClick={() => editSaving(item)} aria-label="Edit tabungan">Edit</button>
                  <button type="button" onClick={() => deleteSaving(item.id)} aria-label="Hapus tabungan">Hapus</button>
                </div>
              </div>
            ))}
          </div>
        )}

        </section>

        <section className="panel backup-panel" id="cadangan">
          <div><span className="section-kicker">KEAMANAN DATA</span><h2>Cadangan data</h2><p>Data transaksi saat ini tersimpan di penyimpanan browser pada perangkat ini. Buat file cadangan secara berkala agar data dapat dipulihkan.</p></div>
          <div className="backup-actions"><button className="secondary-button" onClick={exportBackup}>↓ Ekspor cadangan</button><label className="secondary-button import-button">↑ Pulihkan cadangan<input type="file" accept="application/json,.json" onChange={importBackup} /></label></div>
        </section>

        <section className="future-note" id="fitur-lanjutan"><span>✦</span><div><strong>Langkah berikutnya: keuangan keluarga yang terhubung</strong><p>Rekening, target tabungan, laporan, dan sinkronisasi antarperangkat akan kita tambahkan setelah fondasi transaksi teruji.</p></div></section>
        <footer className="app-footer">RUMAHKU FINANCE <span>•</span> Kelola dengan bijak, rencanakan dengan tenang.</footer>
      </main>
            <nav className="mobile-bottom-nav" aria-label="Navigasi HP">
        <a href="#form-transaksi"><span>＋</span>Input</a>
        <a href="#tabungan"><span>◇</span>Tabungan</a>
        <a href="#riwayat"><span>▥</span>Riwayat</a>
        <a href="#laporan"><span>◷</span>Laporan</a>
        <a href="#anggaran"><span>▤</span>Anggaran</a>
      </nav>

    </div>
  );
}

export default App;
