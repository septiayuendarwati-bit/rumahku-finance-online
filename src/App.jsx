import { useEffect, useMemo, useState } from "react";
import "./App.css";
import LoginScreen from "./LoginScreen";
import {
  ambilDataSheet,
  tambahTransaksiSheet,
  editTransaksiSheet,
  hapusTransaksiSheet,
  tambahTabunganSheet,
  editTabunganSheet,
  hapusTabunganSheet,
} from "./sheetApi";

const STORAGE_KEY = "rumahku_transactions";
const SAVINGS_KEY = "rumahku_savings";
const BUDGET_KEY = "rumahku_budget";
const TARGET_SAVING_KEY = "sae_saving_target";
const CUSTOM_CAT_KEY = "sae_custom_categories";

const defaultIncomeCategories = ["Gaji", "Bonus", "Usaha", "Hadiah", "Lainnya"];
const defaultExpenseCategories = [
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

function readSavings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVINGS_KEY) || "[]");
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
  const [savings, setSavings] = useState(readSavings);
  const [budget, setBudget] = useState(() => {
    const saved = Number(localStorage.getItem(BUDGET_KEY));
    return Number.isFinite(saved) && saved > 0 ? saved : 5000000;
  });

  // Target Tabungan (Financial Goal)
  const [savingTarget, setSavingTarget] = useState(() => {
    try {
      return (
        JSON.parse(localStorage.getItem(TARGET_SAVING_KEY)) || {
          name: "Dana Darurat Keluarga",
          amount: 10000000,
        }
      );
    } catch {
      return { name: "Dana Darurat Keluarga", amount: 10000000 };
    }
  });

  // Kategori Kustom
  const [customCategories, setCustomCategories] = useState(() => {
    try {
      return (
        JSON.parse(localStorage.getItem(CUSTOM_CAT_KEY)) || {
          Pemasukan: [],
          Pengeluaran: [],
        }
      );
    } catch {
      return { Pemasukan: [], Pengeluaran: [] };
    }
  });

  const incomeCategories = useMemo(
    () => [...new Set([...defaultIncomeCategories, ...(customCategories.Pemasukan || [])])],
    [customCategories]
  );

  const expenseCategories = useMemo(
    () => [...new Set([...defaultExpenseCategories, ...(customCategories.Pengeluaran || [])])],
    [customCategories]
  );

  const [type, setType] = useState("Pengeluaran");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Makanan");
  const [date, setDate] = useState(localDateString());
  const [note, setNote] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [query, setQuery] = useState("");
  const [filterType, setFilterType] = useState("Semua");
  const [historyMonth, setHistoryMonth] = useState("Semua");
  const [reportMonth, setReportMonth] = useState(localDateString().slice(0, 7));
  const [notice, setNotice] = useState("");

  const [isAuthenticated, setIsAuthenticated] = useState(
    () => localStorage.getItem("app_unlocked") === "true"
  );
  const [activeTab, setActiveTab] = useState("dashboard");
const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [settings, setSettings] = useState(() => {
    try {
      return (
        JSON.parse(localStorage.getItem("sae_settings")) || {
          fontFamily: "sans",
          fontSize: "normal",
          theme: "emerald",
          style: "glass",
        }
      );
    } catch {
      return {
        fontFamily: "sans",
        fontSize: "normal",
        theme: "emerald",
        style: "glass",
      };
    }
  });

  useEffect(() => {
    localStorage.setItem("sae_settings", JSON.stringify(settings));
    const root = document.documentElement;
    const fontMap = {
      sans: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
      serif: 'Georgia, "Times New Roman", serif',
      mono: "ui-monospace, SFMono-Regular, Menlo, monospace",
    };
    const sizeMap = { small: "14px", normal: "16px", large: "18px" };

    root.style.setProperty("--app-font", fontMap[settings.fontFamily] || fontMap.sans);
    root.style.setProperty("--app-font-size", sizeMap[settings.fontSize] || sizeMap.normal);
    root.setAttribute("data-theme", settings.theme);
    root.setAttribute("data-ui-style", settings.style);
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(TARGET_SAVING_KEY, JSON.stringify(savingTarget));
  }, [savingTarget]);

  useEffect(() => {
    localStorage.setItem(CUSTOM_CAT_KEY, JSON.stringify(customCategories));
  }, [customCategories]);

  function handleLogin() {
    localStorage.setItem("app_unlocked", "true");
    setIsAuthenticated(true);
  }

  function handleLogout() {
    localStorage.removeItem("app_unlocked");
    setIsAuthenticated(false);
  }

  // --- AUTO LOGOUT JIKA 5 MENIT TIDAK ADA AKTIVITAS ---
  useEffect(() => {
    if (!isAuthenticated) return;

    const IDLE_LIMIT = 5 * 60 * 1000; // 5 menit dalam milidetik
    let idleTimer;

    const resetIdleTimer = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        localStorage.removeItem("app_unlocked");
        setIsAuthenticated(false);
      }, IDLE_LIMIT);
    };

    const events = ["mousemove", "mousedown", "keydown", "touchstart", "scroll"];
    events.forEach((evt) => window.addEventListener(evt, resetIdleTimer, { passive: true }));
    resetIdleTimer();

    return () => {
      clearTimeout(idleTimer);
      events.forEach((evt) => window.removeEventListener(evt, resetIdleTimer));
    };
  }, [isAuthenticated]);

  const [savingType, setSavingType] = useState("Setor");
  const [savingAmount, setSavingAmount] = useState("");
  const [savingDate, setSavingDate] = useState(localDateString());
  const [savingNote, setSavingNote] = useState("");
  const [editingSavingId, setEditingSavingId] = useState(null);

  const totalTabungan = useMemo(() => {
    return savings.reduce((acc, item) => {
      return item.type === "Setor"
        ? acc + Number(item.amount)
        : acc - Number(item.amount);
    }, 0);
  }, [savings]);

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
      walletId: "",
      toWalletId: "",
      categoryId: txPasangan.category,
      note: txPasangan.note,
    };

    if (!editingSavingId) {
      setSavings((prev) => [itemTabungan, ...prev]);
      setTransactions((prev) => [txPasangan, ...prev]);
      setNotice(
        `Tabungan (${savingType}) dicatat & otomatis masuk ${txPasangan.type.toLowerCase()}.`
      );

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
    if (
      window.confirm(
        "Yakin ingin menghapus catatan tabungan ini? (Transaksi terkait juga akan terhapus)"
      )
    ) {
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
    try {
      localStorage.setItem(SAVINGS_KEY, JSON.stringify(savings));
    } catch {
      setNotice("Penyimpanan browser penuh. Ekspor cadangan data Anda.");
    }
  }, [savings]);

  useEffect(() => {
    localStorage.setItem(BUDGET_KEY, String(budget));
  }, [budget]);

  useEffect(() => {
    ambilDataSheet()
      .then((data) => {
        if (!Array.isArray(data.transactions)) return;
        const dariSheet = data.transactions
          .map((row) => ({
            id: String(row.id || ""),
            date: String(row.date || "").slice(0, 10),
            type: String(row.type || "Pengeluaran"),
            amount: Number(row.amount) || 0,
            category: String(row.categoryId || "Lainnya"),
            note: String(row.note || ""),
          }))
          .filter((item) => item.id && item.amount > 0)
          .reverse();

        setTransactions(dariSheet);

        if (Array.isArray(data.savings)) {
          const tabunganSheet = data.savings
            .map((row) => ({
              id: String(row.id || ""),
              date: String(row.date || "").slice(0, 10),
              type: String(row.type || "Setor"),
              amount: Number(row.amount) || 0,
              note: String(row.note || ""),
            }))
            .filter((item) => item.id && item.amount > 0)
            .reverse();
          setSavings(tabunganSheet);
        }
      })
      .catch((err) => {
        console.error("Gagal baca Google Sheets:", err);
        setNotice("Gagal memuat data dari Google Sheets (menampilkan data lokal).");
      });
  }, []);

  const currentMonth = localDateString().slice(0, 7);

  const monthTransactions = useMemo(
    () => transactions.filter((item) => item.date?.startsWith(currentMonth)),
    [transactions, currentMonth]
  );

  // Pemasukan terakumulasi lintas bulan (sisa bulan lalu tetap terbawa)
  const totalPemasukanAkumulatif = useMemo(
    () =>
      transactions
        .filter((item) => item.type === "Pemasukan")
        .reduce((sum, item) => sum + Number(item.amount), 0),
    [transactions]
  );

  const pengeluaranBulanLalu = useMemo(
    () =>
      transactions
        .filter(
          (item) =>
            item.type === "Pengeluaran" &&
            item.date &&
            item.date.slice(0, 7) < currentMonth
        )
        .reduce((sum, item) => sum + Number(item.amount), 0),
    [transactions, currentMonth]
  );

  const income = totalPemasukanAkumulatif - pengeluaranBulanLalu;

  // Pengeluaran reset setiap bulan berjalan
  const expense = monthTransactions
    .filter((item) => item.type === "Pengeluaran")
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const balance = income - expense;
  const budgetPercent = budget > 0 ? Math.min((expense / budget) * 100, 100) : 0;
  const remaining = budget - expense;

  // Hitungan batas aman belanja per hari di sisa bulan berjalan
  const dailySafeLimit = useMemo(() => {
    const now = new Date();
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysLeft = Math.max(1, lastDay - now.getDate() + 1);
    return remaining > 0 ? Math.floor(remaining / daysLeft) : 0;
  }, [remaining]);

  const reportTransactions = useMemo(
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

  // Daftar bulan unik untuk filter di tab Riwayat
  const availableMonths = useMemo(() => {
    const months = new Set(
      transactions.map((t) => t.date?.slice(0, 7)).filter(Boolean)
    );
    return Array.from(months).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const visibleTransactions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return [...transactions]
      .filter((item) => filterType === "Semua" || item.type === filterType)
      .filter((item) => historyMonth === "Semua" || item.date?.startsWith(historyMonth))
      .filter((item) => {
        if (!normalizedQuery) return true;
        return [item.category, item.note, item.date, item.type].some((value) =>
          String(value || "").toLowerCase().includes(normalizedQuery)
        );
      })
      .sort((a, b) => `${b.date}-${b.id}`.localeCompare(`${a.date}-${a.id}`));
  }, [transactions, query, filterType, historyMonth]);

  // Pengelompokan riwayat transaksi per tanggal
  const groupedTransactions = useMemo(() => {
    const groups = [];
    const map = new Map();
    const today = localDateString();
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = localDateString(yesterdayDate);

    visibleTransactions.forEach((item) => {
      const key = item.date || "Tanpa Tanggal";
      if (!map.has(key)) {
        let label = formatDate(key);
        if (key === today) label = `Hari Ini • ${label}`;
        else if (key === yesterday) label = `Kemarin • ${label}`;
        const group = { date: key, label, items: [] };
        map.set(key, group);
        groups.push(group);
      }
      map.get(key).items.push(item);
    });
    return groups;
  }, [visibleTransactions]);

  // 4 transaksi terbaru untuk ditampilkan di Dashboard
  const recentTransactions = useMemo(() => {
    return [...transactions]
      .sort((a, b) => `${b.date}-${b.id}`.localeCompare(`${a.date}-${a.id}`))
      .slice(0, 4);
  }, [transactions]);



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
    setCategory(
      nextType === "Pemasukan" ? incomeCategories[0] : expenseCategories[0]
    );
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
        ? previous.map((item) => (item.id === editingId ? transaction : item))
        : [transaction, ...previous]
    );

    const payloadSheet = {
      id: transaction.id,
      date: transaction.date,
      type: transaction.type,
      amount: transaction.amount,
      walletId: "",
      toWalletId: "",
      categoryId: transaction.category,
      note: transaction.note,
    };

    if (!editingId) {
      tambahTransaksiSheet(payloadSheet).catch(() =>
        setNotice("Tersimpan di layar, tapi gagal kirim ke Google Sheets.")
      );
    } else {
      editTransaksiSheet(payloadSheet).catch(() =>
        setNotice("Perubahan di layar tersimpan, tapi gagal update Google Sheets.")
      );
    }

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
      const adaDiTabungan = savings.some((s) => s.id === idSavPasangan);
      if (adaDiTabungan) {
        setSavings((prev) => prev.filter((s) => s.id !== idSavPasangan));
        hapusTabunganSheet(idSavPasangan).catch(() => {});
      }
    }

    setNotice(
      editingId ? "Transaksi berhasil diperbarui." : "Transaksi berhasil disimpan."
    );
    resetForm();
  }
  function editTransaction(item) {
    setEditingId(item.id);
    setType(item.type);
    setAmount(String(item.amount));
    setCategory(item.category);
    setDate(item.date);
    setNote(item.note || "");
    setActiveTab("transaksi");
    setTimeout(() => {
      document
        .getElementById("form-transaksi")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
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
        .map((item) => [
          item.date,
          item.type,
          item.category,
          item.amount,
          item.note || "",
        ]),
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
        reportExpense > 0
          ? `${((cat.total / reportExpense) * 100).toFixed(1)}%`
          : "0%",
        "",
        "",
      ]),
    ];

    const csv =
      "\uFEFF" + rows.map((row) => row.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-sae-finance-${reportMonth}.csv`;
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
      savings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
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
        if (!Array.isArray(data.transactions))
          throw new Error("Format tidak sesuai");
        const valid = data.transactions.every(
          (item) =>
            item &&
            ["Pemasukan", "Pengeluaran"].includes(item.type) &&
            Number(item.amount) > 0 &&
            typeof item.date === "string"
        );
        if (!valid) throw new Error("Data transaksi tidak valid");
        if (
          !window.confirm(
            "Impor akan mengganti data transaksi, tabungan, dan anggaran saat ini. Lanjutkan?"
          )
        )
          return;
        setTransactions(data.transactions);
        if (Array.isArray(data.savings)) setSavings(data.savings);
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

  if (!isAuthenticated) {
    return <LoginScreen onLogin={handleLogin} />;
  }
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a
          className="brand"
          href="#dashboard"
          aria-label="SAE Finance"
          onClick={() => setActiveTab("dashboard")}
        >
          <img
            src="/logo.png"
            alt="Logo SAE Finance"
            className="brand-logo-img"
          />
          <span>
            <strong>SAE</strong>
            <small>FINANCE</small>
          </span>
        </a>

        <div className="side-label">WORKSPACE</div>
        <nav className="side-nav">
          <button
            type="button"
            className={`nav-link ${activeTab === "dashboard" ? "active" : ""}`}
            onClick={() => setActiveTab("dashboard")}
          >
            <span>◫</span> Dashboard
          </button>
          <button
            type="button"
            className={`nav-link ${activeTab === "transaksi" ? "active" : ""}`}
            onClick={() => setActiveTab("transaksi")}
          >
            <span>↔</span> Transaksi
          </button>
          <button
            type="button"
            className={`nav-link ${activeTab === "anggaran" ? "active" : ""}`}
            onClick={() => setActiveTab("anggaran")}
          >
            <span>▤</span> Anggaran
          </button>
          <button
            type="button"
            className={`nav-link ${activeTab === "riwayat" ? "active" : ""}`}
            onClick={() => setActiveTab("riwayat")}
          >
            <span>▥</span> Riwayat
          </button>
          <button
            type="button"
            className={`nav-link ${activeTab === "laporan" ? "active" : ""}`}
            onClick={() => setActiveTab("laporan")}
          >
            <span>◷</span> Laporan
          </button>
          <button
            type="button"
            className={`nav-link ${activeTab === "tabungan" ? "active" : ""}`}
            onClick={() => setActiveTab("tabungan")}
          >
            <span>◇</span> Tabungan
          </button>
          <button
            type="button"
            className={`nav-link ${activeTab === "pengaturan" ? "active" : ""}`}
            onClick={() => setActiveTab("pengaturan")}
          >
            <span>⚙</span> Pengaturan
          </button>
        </nav>

        <div className="side-label side-label-spaced">KEUANGAN</div>
        <nav className="side-nav">
          <button
            type="button"
            className={`nav-link ${activeTab === "cadangan" ? "active" : ""}`}
            onClick={() => setActiveTab("cadangan")}
          >
            <span>⬡</span> Cadangan Data
          </button>
          <button type="button" className="nav-link" onClick={handleLogout}>
            <span>🔒</span> Kunci Aplikasi
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="avatar">SF</div>
          <div>
            <strong>SAE Finance</strong>
            <small>Ruang keuangan keluarga</small>
          </div>
        </div>
      </aside>

      <main className="main-content" id="dashboard">
        <header className="topbar">
          <div>
            <div className="eyebrow">
              OVERVIEW <span>•</span> SAE FINANCE
            </div>
            <h1>
              <img src="/logo.png" alt="Logo" className="mobile-header-logo" />{" "}
              SAE Finance
            </h1>
            <p className="page-subtitle">
              Satu tempat untuk memahami dan mengelola keuangan keluarga Anda.
            </p>
          </div>
          <div className="date-chip">
            <span className="date-dot" />
            <span className="date-full">
              {new Date().toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </span>
            <span className="date-short">
              {new Date().toLocaleDateString("id-ID", {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
          </div>
        </header>

        {notice && (
          <div className="notice" role="status">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="Tutup pesan"
            >
              ×
            </button>
          </div>
        )}

        {activeTab === "dashboard" && (
          <>
            <section className="hero-card glass-card">
              <div className="hero-copy">
                <span className="hero-kicker">
                  SAE FINANCE • FINANCIAL WELLNESS
                </span>
                <h2>
                  Keuangan keluarga lebih tertata,
                  <br />
                  masa depan lebih terencana.
                </h2>
                <p>
                  Pantau arus uang, kendalikan pengeluaran bulanan, dan bangun
                  kebiasaan finansial yang lebih sehat bersama SAE Finance.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("transaksi")}
                  className="hero-action"
                >
                  + Catat transaksi
                </button>
              </div>
              <div className="hero-orbit" aria-hidden="true">
                <div className="orbit-ring" />
                <div className="orbit-core">S</div>
                <span className="orbit-spark">✦</span>
              </div>
            </section>

            <section className="section-heading">
              <div>
                <span className="section-kicker">RINGKASAN BULAN INI</span>
                <h2>Gambaran keuangan</h2>
              </div>
              <span className="period-pill">
                {new Date().toLocaleDateString("id-ID", {
                  month: "long",
                  year: "numeric",
                })}
              </span>
            </section>

            <section className="summary-grid">
              <article className="metric-card glass-card">
                <div className="metric-top">
                  <span className="metric-label">Dana Tersedia (Akumulasi)</span>
                  <span className="metric-icon income-icon">↗</span>
                </div>
                <strong className="metric-value">{formatRupiah(income)}</strong>
                <span className="metric-foot">
                  Pemasukan baru + sisa bulan lalu
                </span>
              </article>
              <article className="metric-card glass-card">
                <div className="metric-top">
                  <span className="metric-label">Pengeluaran</span>
                  <span className="metric-icon expense-icon">↘</span>
                </div>
                <strong className="metric-value">{formatRupiah(expense)}</strong>
                <span className="metric-foot">
                  Total pengeluaran bulan ini (reset bulanan)
                </span>
              </article>
              <article className="metric-card balance-card glass-card">
                <div className="metric-top">
                  <span className="metric-label">Arus kas bersih</span>
                  <span className="metric-icon balance-icon">◇</span>
                </div>
                <strong className="metric-value">{formatRupiah(balance)}</strong>
                <span className="metric-foot">
                  Dana tersedia dikurangi pengeluaran bulan ini
                </span>
              </article>
              <article className="metric-card glass-card">
                <div className="metric-top">
                  <span className="metric-label">Total tabungan</span>
                  <span className="metric-icon income-icon">◇</span>
                </div>
                <strong className="metric-value">
                  {formatRupiah(totalTabungan)}
                </strong>
                <span className="metric-foot">
                  Saldo tabungan akumulatif lintas bulan
                </span>
              </article>
            </section>

            {/* Mini Status Anggaran di Dashboard */}
            <section className="panel glass-card" style={{ marginTop: "18px", padding: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <strong style={{ fontSize: "14px" }}>Status Anggaran Bulan Ini ({budgetPercent.toFixed(0)}%)</strong>
                <button
                  type="button"
                  onClick={() => setActiveTab("anggaran")}
                  style={{ border: 0, background: "transparent", color: "var(--accent)", fontWeight: 700, fontSize: "12px" }}
                >
                  Atur Anggaran →
                </button>
              </div>
              <div className="progress-track">
                <div
                  className={`progress-fill ${budgetPercent >= 100 ? "progress-danger" : ""}`}
                  style={{ width: `${budgetPercent}%` }}
                />
              </div>
              <div className="progress-meta">
                <span>Sisa: <strong>{formatRupiah(remaining)}</strong></span>
                <span>Batas aman: <strong>{formatRupiah(dailySafeLimit)}/hari</strong></span>
              </div>
            </section>

            {/* 4 Transaksi Terbaru di Dashboard */}
            <section className="panel glass-card" style={{ marginTop: "18px", padding: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                <div>
                  <span className="section-kicker">AKTIVITAS TERKINI</span>
                  <h3 style={{ margin: "2px 0 0", fontSize: "16px" }}>Transaksi Terbaru</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("riwayat")}
                  style={{ border: 0, background: "transparent", color: "var(--accent)", fontWeight: 700, fontSize: "12px" }}
                >
                  Lihat Semua →
                </button>
              </div>
              {recentTransactions.length === 0 ? (
                <p style={{ fontSize: "13px", color: "var(--muted)", margin: 0 }}>
                  Belum ada transaksi tercatat.
                </p>
              ) : (
                <div className="transaction-list" style={{ marginTop: "8px" }}>
                  {recentTransactions.map((item) => (
                    <div className="transaction-row" key={item.id}>
                      <div className={`transaction-category-icon ${item.type === "Pemasukan" ? "row-income" : "row-expense"}`}>
                        {item.type === "Pemasukan" ? "↗" : "↘"}
                      </div>
                      <div className="transaction-description">
                        <strong>{item.category}</strong>
                        <span>{item.note || item.type} · {formatDate(item.date)}</span>
                      </div>
                      <strong className={`transaction-amount ${item.type === "Pemasukan" ? "income-text" : "expense-text"}`}>
                        {item.type === "Pemasukan" ? "+" : "−"}{formatRupiah(item.amount)}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === "transaksi" && (
          <section className="workspace-grid single-tab-grid">
            <article
              className="panel transaction-form-panel glass-card"
              id="form-transaksi"
            >
              <div className="panel-heading">
                <div>
                  <span className="section-kicker">CATAT ARUS KAS</span>
                  <h2>{editingId ? "Ubah transaksi" : "Transaksi baru"}</h2>
                  <p>Masukkan detail uang masuk atau keluar.</p>
                </div>
                <span className="panel-symbol">＋</span>
              </div>
              <form onSubmit={handleSubmit}>
                <label>Jenis transaksi</label>
                <div className="segmented-control">
                  <button
                    type="button"
                    className={
                      type === "Pemasukan"
                        ? "segment selected income-selected"
                        : "segment"
                    }
                    onClick={() => handleTypeChange("Pemasukan")}
                  >
                    ↗ Pemasukan
                  </button>
                  <button
                    type="button"
                    className={
                      type === "Pengeluaran"
                        ? "segment selected expense-selected"
                        : "segment"
                    }
                    onClick={() => handleTypeChange("Pengeluaran")}
                  >
                    ↘ Pengeluaran
                  </button>
                </div>

                <label htmlFor="amount">Nominal (Rupiah)</label>
                <div className="amount-input">
                  <span>Rp</span>
                  <input
                    id="amount"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    step="1"
                    placeholder="0"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    required
                  />
                </div>
                {Number(amount) > 0 && (
                  <small className="period-pill">
                    Pratinjau: {formatRupiah(Math.round(Number(amount)))}
                  </small>
                )}

                <div className="form-two-columns">
                  <div>
                    <label htmlFor="category">Kategori</label>
                    <select
                      id="category"
                      value={category}
                      onChange={(event) => setCategory(event.target.value)}
                    >
                      {(type === "Pemasukan"
                        ? incomeCategories
                        : expenseCategories
                      ).map((item) => (
                        <option key={item}>{item}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="date">Tanggal</label>
                    <input
                      id="date"
                      type="date"
                      value={date}
                      onChange={(event) => setDate(event.target.value)}
                      required
                    />
                  </div>
                </div>

                <label htmlFor="note">
                  Catatan <span className="optional-label">OPSIONAL</span>
                </label>
                <input
                  id="note"
                  type="text"
                  maxLength="100"
                  placeholder="Contoh: Belanja kebutuhan mingguan"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />

                <div className="form-actions">
                  <button className="primary-button" type="submit">
                    {editingId ? "Simpan perubahan" : "Simpan transaksi"}{" "}
                    <span>→</span>
                  </button>
                  {editingId && (
                    <button
                      className="secondary-button"
                      type="button"
                      onClick={resetForm}
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>
            </article>
          </section>
        )}

                {activeTab === "anggaran" && (
          <section className="workspace-grid single-tab-grid">
            <article className="panel budget-panel glass-card" id="anggaran">
              <div className="panel-heading">
                <div>
                  <span className="section-kicker">KONTROL PENGELUARAN</span>
                  <h2>Anggaran bulanan</h2>
                  <p>
                    Tetapkan batas pengeluaran keluarga (reset otomatis setiap
                    bulan).
                  </p>
                </div>
                <span className="panel-symbol budget-symbol">◷</span>
              </div>
                            <label htmlFor="budget">Batas anggaran (Rupiah)</label>
              <div className="amount-input">
                <span>Rp</span>
                <input
                  id="budget"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  placeholder="0"
                  value={budget === 0 ? "" : budget}
                  onChange={(event) => {
                    const raw = event.target.value;
                    setBudget(raw === "" ? 0 : Math.max(0, Number(raw)));
                  }}
                />
              </div>

              <div className="budget-summary">
                <div>
                  <span>Terpakai Bulan Ini</span>
                  <strong>{formatRupiah(expense)}</strong>
                </div>
                <div className="budget-remaining">
                  <span>Tersisa</span>
                  <strong className={remaining < 0 ? "over-budget" : ""}>
                    {formatRupiah(remaining)}
                  </strong>
                </div>
                <div>
                  <span>Batas Aman / Hari</span>
                  <strong className={dailySafeLimit <= 0 ? "over-budget" : "income-text"}>
                    {formatRupiah(dailySafeLimit)}
                  </strong>
                </div>
              </div>
              <div className="progress-track">
                <div
                  className={`progress-fill ${
                    budgetPercent >= 100 ? "progress-danger" : ""
                  }`}
                  style={{ width: `${budgetPercent}%` }}
                />
              </div>
              <div className="progress-meta">
                <span>{budgetPercent.toFixed(0)}% digunakan</span>
                <span>{formatRupiah(budget)}</span>
              </div>
              <div
                className={`budget-message ${
                  remaining < 0 ? "budget-warning" : ""
                }`}
              >
                {remaining < 0
                  ? "Anggaran terlampaui. Tinjau kembali pengeluaran bulan ini."
                  : budgetPercent >= 80
                  ? `Pengeluaran mendekati batas anggaran. Jaga belanja maksimal ${formatRupiah(dailySafeLimit)}/hari.`
                  : `Anda masih dalam batas anggaran. Jatah aman belanja Anda ${formatRupiah(dailySafeLimit)} per hari hingga akhir bulan.`}
              </div>
            </article>
          </section>
        )}


                {activeTab === "riwayat" && (
          <section className="panel history-panel glass-card" id="riwayat">
            <div className="panel-heading history-heading">
              <div>
                <span className="section-kicker">AKTIVITAS TERBARU</span>
                <h2>Riwayat transaksi</h2>
                <p>{visibleTransactions.length} transaksi ditampilkan.</p>
              </div>
              <span className="count-pill">{transactions.length} total</span>
            </div>
            <div className="history-tools">
              <div className="search-box">
                <span>⌕</span>
                <input
                  aria-label="Cari transaksi"
                  placeholder="Cari kategori atau catatan..."
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <select
                aria-label="Filter bulan"
                value={historyMonth}
                onChange={(event) => setHistoryMonth(event.target.value)}
              >
                <option value="Semua">Semua Bulan</option>
                {availableMonths.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter jenis transaksi"
                value={filterType}
                onChange={(event) => setFilterType(event.target.value)}
              >
                <option>Semua</option>
                <option>Pemasukan</option>
                <option>Pengeluaran</option>
              </select>
            </div>
            {groupedTransactions.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">◇</div>
                <strong>
                  {transactions.length
                    ? "Transaksi tidak ditemukan"
                    : "Belum ada transaksi"}
                </strong>
                <p>
                  {transactions.length
                    ? "Coba ubah kata pencarian, bulan, atau filter."
                    : "Transaksi pertama Anda akan muncul di sini setelah disimpan."}
                </p>
              </div>
            ) : (
              <div style={{ display: "grid", gap: "18px", marginTop: "16px" }}>
                {groupedTransactions.map((group) => (
                  <div key={group.date}>
                    <div
                      style={{
                        fontSize: "12px",
                        fontWeight: 700,
                        color: "var(--muted)",
                        marginBottom: "8px",
                        paddingLeft: "4px",
                      }}
                    >
                      {group.label}
                    </div>
                    <div className="transaction-list" style={{ marginTop: 0 }}>
                      {group.items.map((item) => (
                        <div className="transaction-row" key={item.id}>
                          <div
                            className={`transaction-category-icon ${
                              item.type === "Pemasukan" ? "row-income" : "row-expense"
                            }`}
                          >
                            {item.type === "Pemasukan" ? "↗" : "↘"}
                          </div>
                          <div className="transaction-description">
                            <strong>{item.category}</strong>
                            <span>{item.note || item.type}</span>
                          </div>
                          <strong
                            className={`transaction-amount ${
                              item.type === "Pemasukan"
                                ? "income-text"
                                : "expense-text"
                            }`}
                          >
                            {item.type === "Pemasukan" ? "+" : "−"}
                            {formatRupiah(item.amount)}
                          </strong>
                          <div className="row-actions">
                            <button
                              type="button"
                              onClick={() => editTransaction(item)}
                              aria-label="Edit transaksi"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteTransaction(item.id)}
                              aria-label="Hapus transaksi"
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === "laporan" && (
          <section className="panel report-panel glass-card" id="laporan">
            <div className="panel-heading report-heading">
              <div>
                <span className="section-kicker">ANALISIS KEUANGAN</span>
                <h2>Laporan keuangan</h2>
                <p>
                  Ringkasan arus kas dan rincian pengeluaran keluarga per bulan.
                </p>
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
                <span>Pemasukan periode ini</span>
                <strong className="income-text">
                  {formatRupiah(reportIncome)}
                </strong>
              </article>
              <article className="report-metric">
                <span>Pengeluaran periode ini</span>
                <strong className="expense-text">
                  {formatRupiah(reportExpense)}
                </strong>
              </article>
              <article className="report-metric report-net">
                <span>Selisih periode ini</span>
                <strong
                  className={
                    reportBalance >= 0 ? "income-text" : "expense-text"
                  }
                >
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
                <span className="count-pill">
                  {expenseByCategory.length} kategori
                </span>
              </div>
              {expenseByCategory.length > 0 &&
                (() => {
                  const pieColors = [
                    "#2563eb",
                    "#16a34a",
                    "#f59e0b",
                    "#dc2626",
                    "#8b5cf6",
                    "#06b6d4",
                    "#ec4899",
                    "#64748b",
                    "#14b8a6",
                    "#f97316",
                  ];
                  let currentPercent = 0;
                  const gradientParts = expenseByCategory.map((item, idx) => {
                    const pct =
                      reportExpense > 0
                        ? (item.total / reportExpense) * 100
                        : 0;
                    const color = pieColors[idx % pieColors.length];
                    const start = currentPercent;
                    const end = currentPercent + pct;
                    currentPercent = end;
                    return `${color} ${start.toFixed(1)}% ${end.toFixed(1)}%`;
                  });

                  return (
                    <div className="donut-card">
                      <div
                        className="donut-ring"
                        style={{
                          background: `conic-gradient(${gradientParts.join(
                            ", "
                          )})`,
                        }}
                      >
                        <div className="donut-hole">
                          <small style={{ fontSize: "11px", color: "#64748b" }}>
                            Total Keluar
                          </small>
                          <strong style={{ fontSize: "12px", color: "#0f172a" }}>
                            {formatRupiah(reportExpense)}
                          </strong>
                        </div>
                      </div>
                      <div className="donut-legend">
                        {expenseByCategory.map((item, idx) => {
                          const pct =
                            reportExpense > 0
                              ? ((item.total / reportExpense) * 100).toFixed(1)
                              : 0;
                          return (
                            <div className="donut-legend-row" key={item.name}>
                              <span>
                                <i
                                  style={{
                                    background:
                                      pieColors[idx % pieColors.length],
                                  }}
                                />
                                <strong>{item.name}</strong>
                              </span>
                              <span>
                                {pct}% ({formatRupiah(item.total)})
                              </span>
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
                  <p>
                    Data kategori akan muncul setelah ada transaksi pengeluaran
                    pada periode ini.
                  </p>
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
                            width: `${
                              (item.total / largestCategoryExpense) * 100
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="report-footer">
              Total {reportTransactions.length} transaksi pada periode yang
              dipilih.
            </div>
          </section>
        )}

              {activeTab === "tabungan" && (() => {
          const targetAmt = Number(savingTarget.amount) || 0;
          const targetPct = targetAmt > 0 ? Math.min((Math.max(0, totalTabungan) / targetAmt) * 100, 100) : 0;

          return (
            <section className="panel glass-card" id="tabungan">
              <div className="panel-heading">
                <div>
                  <span className="section-kicker">AKUMULASI DANA</span>
                  <h2>Tabungan Keluarga</h2>
                  <p>
                    Saldo terus terakumulasi lintas bulan dan tahun hingga ada
                    penarikan.
                  </p>
                </div>
                <span className="panel-symbol">◇</span>
              </div>

              <div className="report-summary" style={{ marginBottom: "16px" }}>
                <article className="report-metric">
                  <span>Total Saldo Tabungan Saat Ini</span>
                  <strong className="income-text" style={{ fontSize: "1.4rem" }}>
                    {formatRupiah(totalTabungan)}
                  </strong>
                </article>
                <article className="report-metric">
                  <span>Target: {savingTarget.name || "Tabungan"}</span>
                  <strong>{formatRupiah(targetAmt)}</strong>
                </article>
              </div>

              {/* Progress Bar Target Tabungan */}
              <div style={{ padding: "14px 16px", borderRadius: "14px", background: "rgba(255,255,255,0.78)", border: "1px solid rgba(15,23,42,0.08)", marginBottom: "20px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 700, marginBottom: "6px" }}>
                  <span>Pencapaian Target ({targetPct.toFixed(1)}%)</span>
                  <span>
                    {totalTabungan >= targetAmt && targetAmt > 0
                      ? "🎉 Target Tercapai!"
                      : `Kurang ${formatRupiah(Math.max(0, targetAmt - totalTabungan))}`}
                  </span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${targetPct}%` }} />
                </div>
              </div>

              <form onSubmit={handleSavingSubmit}>
                <div
                  className="segmented-control"
                  style={{ marginBottom: "12px" }}
                >
                  <button
                    type="button"
                    className={
                      savingType === "Setor"
                        ? "segment selected income-selected"
                        : "segment"
                    }
                    onClick={() => setSavingType("Setor")}
                  >
                    ↗ Setor Tabungan
                  </button>
                  <button
                    type="button"
                    className={
                      savingType === "Tarik"
                        ? "segment selected expense-selected"
                        : "segment"
                    }
                    onClick={() => setSavingType("Tarik")}
                  >
                    ↘ Tarik Tabungan
                  </button>
                </div>
                <div className="form-two-columns">
                  <div>
                    <label htmlFor="saving-amount">Nominal (Rupiah)</label>
                    <div className="amount-input">
                      <span>Rp</span>
                      <input
                        id="saving-amount"
                        type="number"
                        min="1"
                        step="1"
                        placeholder="0"
                        value={savingAmount}
                        onChange={(e) => setSavingAmount(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="saving-date">Tanggal</label>
                    <input
                      id="saving-date"
                      type="date"
                      value={savingDate}
                      onChange={(e) => setSavingDate(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <label htmlFor="saving-note">Catatan Tabungan</label>
                <input
                  id="saving-note"
                  type="text"
                  placeholder="Contoh: Tabungan rutin bulanan"
                  value={savingNote}
                  onChange={(e) => setSavingNote(e.target.value)}
                />
                <div className="form-actions">
                  <button className="primary-button" type="submit">
                    {editingSavingId
                      ? "Simpan perubahan"
                      : `Simpan ${savingType}`}{" "}
                    <span>→</span>
                  </button>
                  {editingSavingId && (
                    <button
                      className="secondary-button"
                      type="button"
                      onClick={resetSavingForm}
                    >
                      Batal
                    </button>
                  )}
                </div>
              </form>

              {savings.length > 0 && (
                <div className="transaction-list" style={{ marginTop: "20px" }}>
                  {savings.map((item) => (
                    <div className="transaction-row" key={item.id}>
                      <div
                        className={`transaction-category-icon ${
                          item.type === "Setor" ? "row-income" : "row-expense"
                        }`}
                      >
                        {item.type === "Setor" ? "↗" : "↘"}
                      </div>
                      <div className="transaction-description">
                        <strong>{item.type} Tabungan</strong>
                        <span>
                          {item.note || "-"} · {formatDate(item.date)}
                        </span>
                      </div>
                      <strong
                        className={`transaction-amount ${
                          item.type === "Setor" ? "income-text" : "expense-text"
                        }`}
                      >
                        {item.type === "Setor" ? "+" : "−"}
                        {formatRupiah(item.amount)}
                      </strong>
                      <div className="row-actions">
                        <button
                          type="button"
                          onClick={() => editSaving(item)}
                          aria-label="Edit tabungan"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSaving(item.id)}
                          aria-label="Hapus tabungan"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })()}

        {activeTab === "cadangan" && (
          <section className="panel backup-panel glass-card" id="cadangan">
            <div>
              <span className="section-kicker">KEAMANAN DATA</span>
              <h2>Cadangan data</h2>
              <p>
                Data transaksi dan tabungan tersimpan di perangkat ini serta
                tersinkron ke Google Sheets. Buat file cadangan JSON secara
                berkala agar data dapat dipulihkan kapan saja.
              </p>
            </div>
            <div className="backup-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={exportBackup}
              >
                ↓ Ekspor cadangan
              </button>
              <label className="secondary-button import-button">
                ↑ Pulihkan cadangan
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={importBackup}
                />
              </label>
            </div>
          </section>
        )}

               {activeTab === "pengaturan" && (
          <section className="panel glass-card" id="pengaturan">
            <div className="panel-heading">
              <div>
                <span className="section-kicker">PERSONALISASI & TARGET</span>
                <h2>Pengaturan SAE Finance</h2>
                <p>
                  Atur tampilan, target tabungan keluarga, dan kategori kustom.
                </p>
              </div>
              <span className="panel-symbol">⚙</span>
            </div>

            <div className="settings-grid">
              <div className="setting-box">
                <label htmlFor="set-font">1. Gaya font</label>
                <select
                  id="set-font"
                  value={settings.fontFamily}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, fontFamily: e.target.value }))
                  }
                >
                  <option value="sans">Modern Sans</option>
                  <option value="serif">Klasik Serif</option>
                  <option value="mono">Monospace</option>
                </select>
              </div>

              <div className="setting-box">
                <label htmlFor="set-size">2. Ukuran font</label>
                <select
                  id="set-size"
                  value={settings.fontSize}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, fontSize: e.target.value }))
                  }
                >
                  <option value="small">Kecil (14px)</option>
                  <option value="normal">Normal (16px)</option>
                  <option value="large">Besar (18px)</option>
                </select>
              </div>

              <div className="setting-box">
                <label htmlFor="set-theme">3. Tema warna</label>
                <select
                  id="set-theme"
                  value={settings.theme}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, theme: e.target.value }))
                  }
                >
                  <option value="emerald">Emerald (Hijau SAE)</option>
                  <option value="ocean">Ocean (Biru)</option>
                  <option value="royal">Royal (Ungu)</option>
                  <option value="sunset">Sunset (Oranye)</option>
                </select>
              </div>

              <div className="setting-box">
                <label htmlFor="set-style">4. Style</label>
                <select
                  id="set-style"
                  value={settings.style}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, style: e.target.value }))
                  }
                >
                  <option value="glass">Liquid Glass</option>
                  <option value="solid">Solid Bersih</option>
                  <option value="soft">Soft Rounded</option>
                </select>
              </div>
            </div>

            {/* Pengaturan Target Tabungan */}
            <div className="setting-box" style={{ marginTop: "16px" }}>
              <strong style={{ fontSize: "14px", display: "block", marginBottom: "8px" }}>
                🎯 Target Tabungan Keluarga
              </strong>
              <div className="form-two-columns">
                <div>
                  <label htmlFor="target-name">Nama Target</label>
                  <input
                    id="target-name"
                    type="text"
                    value={savingTarget.name}
                    onChange={(e) =>
                      setSavingTarget((t) => ({ ...t, name: e.target.value }))
                    }
                    placeholder="Contoh: Dana Darurat"
                  />
                </div>
                <div>
                  <label htmlFor="target-amt">Nominal Target (Rp)</label>
                  <input
                    id="target-amt"
                    type="number"
                    min="0"
                    value={savingTarget.amount}
                    onChange={(e) =>
                      setSavingTarget((t) => ({
                        ...t,
                        amount: Math.max(0, Number(e.target.value)),
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            {/* Pengaturan Kategori Kustom */}
            <div className="setting-box" style={{ marginTop: "16px" }}>
              <strong style={{ fontSize: "14px", display: "block", marginBottom: "8px" }}>
                🏷️ Kategori Kustom Tambahan
              </strong>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.target;
                  const catType = form.catType.value;
                  const catName = form.catName.value.trim();
                  if (!catName) return;
                  setCustomCategories((prev) => ({
                    ...prev,
                    [catType]: [...new Set([...(prev[catType] || []), catName])],
                  }));
                  form.reset();
                  setNotice(`Kategori "${catName}" ditambahkan ke ${catType}.`);
                }}
                style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}
              >
                <select name="catType" style={{ width: "150px" }}>
                  <option value="Pengeluaran">Pengeluaran</option>
                  <option value="Pemasukan">Pemasukan</option>
                </select>
                <input
                  name="catName"
                  type="text"
                  placeholder="Nama kategori baru..."
                  style={{ flex: 1, minWidth: "160px" }}
                />
                <button type="submit" className="primary-button">
                  + Tambah
                </button>
              </form>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "12px" }}>
                {["Pengeluaran", "Pemasukan"].map((t) =>
                  (customCategories[t] || []).map((c) => (
                    <span
                      key={`${t}-${c}`}
                      className="period-pill"
                      style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                    >
                      {c} ({t === "Pengeluaran" ? "Keluar" : "Masuk"})
                      <button
                        type="button"
                        onClick={() =>
                          setCustomCategories((prev) => ({
                            ...prev,
                            [t]: prev[t].filter((item) => item !== c),
                          }))
                        }
                        style={{ border: 0, background: "transparent", color: "#dc2626", fontWeight: 800, padding: 0 }}
                        aria-label={`Hapus kategori ${c}`}
                      >
                        ×
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="form-actions" style={{ marginTop: "18px" }}>
              <button
                type="button"
                className="secondary-button"
                onClick={() =>
                  setSettings({
                    fontFamily: "sans",
                    fontSize: "normal",
                    theme: "emerald",
                    style: "glass",
                  })
                }
              >
                Reset tampilan ke default
              </button>
            </div>
          </section>
        )}

        <footer className="app-footer">
          SAE FINANCE <span>•</span> Kelola dengan bijak, rencanakan dengan
          tenang.
        </footer>
      </main>

            {/* Popup Menu Tengah untuk HP */}
      {mobileMenuOpen && (
        <>
          <div
            className="mobile-menu-backdrop"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="mobile-more-popover glass-card">
            <button
              type="button"
              className={activeTab === "anggaran" ? "active" : ""}
              onClick={() => {
                setActiveTab("anggaran");
                setMobileMenuOpen(false);
              }}
            >
              <span className="pop-icon">▤</span> Anggaran
            </button>
            <button
              type="button"
              className={activeTab === "riwayat" ? "active" : ""}
              onClick={() => {
                setActiveTab("riwayat");
                setMobileMenuOpen(false);
              }}
            >
              <span className="pop-icon">▥</span> Riwayat
            </button>
            <button
              type="button"
              className={activeTab === "pengaturan" ? "active" : ""}
              onClick={() => {
                setActiveTab("pengaturan");
                setMobileMenuOpen(false);
              }}
            >
              <span className="pop-icon">⚙</span> Pengaturan
            </button>
            <button
              type="button"
              className={activeTab === "cadangan" ? "active" : ""}
              onClick={() => {
                setActiveTab("cadangan");
                setMobileMenuOpen(false);
              }}
            >
              <span className="pop-icon">⬡</span> Cadangan Data
            </button>
            <div className="pop-divider" />
            <button
              type="button"
              className="pop-danger"
              onClick={() => {
                setMobileMenuOpen(false);
                handleLogout();
              }}
            >
              <span className="pop-icon">🔒</span> Kunci Aplikasi
            </button>
          </div>
        </>
      )}

      {/* Navigasi Bawah HP: 5 Ikon Tanpa Teks */}
      <nav className="bottom-nav glass-card" aria-label="Navigasi utama">
        <button
          type="button"
          className={activeTab === "dashboard" ? "active" : ""}
          onClick={() => {
            setActiveTab("dashboard");
            setMobileMenuOpen(false);
          }}
          aria-label="Dashboard"
          title="Dashboard"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1V9.5z" />
          </svg>
        </button>

        <button
          type="button"
          className={activeTab === "transaksi" ? "active" : ""}
          onClick={() => {
            setActiveTab("transaksi");
            setMobileMenuOpen(false);
          }}
          aria-label="Transaksi"
          title="Transaksi"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <line x1="12" y1="8" x2="12" y2="16" />
            <line x1="8" y1="12" x2="16" y2="12" />
          </svg>
        </button>

        <button
          type="button"
          className={
            mobileMenuOpen || ["anggaran", "riwayat", "pengaturan", "cadangan"].includes(activeTab)
              ? "active"
              : ""
          }
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Menu Lainnya"
          title="Menu Lainnya"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
          </svg>
        </button>

        <button
          type="button"
          className={activeTab === "laporan" ? "active" : ""}
          onClick={() => {
            setActiveTab("laporan");
            setMobileMenuOpen(false);
          }}
          aria-label="Laporan"
          title="Laporan"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
            <path d="M22 12A10 10 0 0 0 12 2v10z" />
          </svg>
        </button>

        <button
          type="button"
          className={activeTab === "tabungan" ? "active" : ""}
          onClick={() => {
            setActiveTab("tabungan");
            setMobileMenuOpen(false);
          }}
          aria-label="Tabungan"
          title="Tabungan"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 22 9 12 22 2 9 12 2" />
            <line x1="2" y1="9" x2="22" y2="9" />
          </svg>
        </button>
      </nav>
    </div>
  );
}

export default App;


