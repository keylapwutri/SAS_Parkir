
import React, { useCallback, useEffect, useMemo, useState } from "react";

import Sidebar from "./components/sidebar";
import Navbar from "./components/navbar";
import LoginPage from "./pages/loginpage";
import { apiRequest, saveToken, removeToken, decodeToken } from "./services/api";

import DashboardOverview from "./pages/admin/dashboardoverview";
import PenggunaPage from "./pages/admin/penggunapage";
import TarifPage from "./pages/admin/tarifpage";
import AreaParkirPage from "./pages/admin/areaparkirpage";
import KendaraanPage from "./pages/admin/kendaraanpage";
import TransaksiPage from "./pages/admin/transaksipage";
import LogAktivitasPage from "./pages/admin/logaktivitaspage";

import PetugasDashboard from "./pages/petugas/petugasdashboard";
import GateMasuk from "./pages/petugas/gatemasuk";
import GateKeluar from "./pages/petugas/gatekeluar";

import OwnerDashboard from "./pages/owner/ownerdashboard";
import RekapPage from "./pages/owner/rekappage";
import LogAktivitasOwner from "./pages/owner/logaktivitasowner";

// ======================================
// DATA AWAL SISTEM
// ======================================

const initialData = {
  users: [
    {
      id: "admin-system",
      nama_lengkap: "Keyla Azhari Permata Putri",
      nama_pengguna: "admin2",
      password: "240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9",
      role: "Admin",
      status_aktif: false
    },
    {
      id: "id002",
      nama_lengkap: "Petugas Utama",
      nama_pengguna: "petugas",
      password: "2dad904f71aa0dcf6ea1addaa084a5865ffe448e4d3f900668e1cc7e7b6153d7",
      role: "Petugas",
      status_aktif: "Aktif"
    },
    {
      id: "id003",
      nama_lengkap: "Pemilik Mall",
      nama_pengguna: "owner",
      password: "43a0d17178a9d26c9e0fe9a74b0b45e38d32f27aed887a008a54bf6e033bf7b9",
      role: "Owner",
      status_aktif: "Aktif"
    }
  ],

  tariffs: [
    { id: "tp_mt", jenis_kendaraan: "Motor", biaya_tarif: 3000 },
    { id: "tp_mb", jenis_kendaraan: "Mobil", biaya_tarif: 5000 },
    { id: "tp_ln", jenis_kendaraan: "Lainnya", biaya_tarif: 7000 }
  ],

  areas: [
    {
      id: "ap001",
      nama_area: "Area A",
      kapasitas: 100,
      terisi: 24,
      status: "Tersedia"
    },
    {
      id: "ap002",
      nama_area: "Area B",
      kapasitas: 80,
      terisi: 31,
      status: "Tersedia"
    },
    {
      id: "ap003",
      nama_area: "Area C",
      kapasitas: 50,
      terisi: 50,
      status: "Penuh"
    }
  ],

  vehicles: [
    {
      id: "KN001",
      nomor_polisi: "B 1234 ABC",
      jenis_kendaraan: "Motor"
    },
    {
      id: "KN002",
      nomor_polisi: "B 5678 XYZ",
      jenis_kendaraan: "Mobil"
    }
  ],

  transactions: [],
  logs: []
};

// ======================================
// PENYIMPANAN DATA
// ======================================

const readStore = () => {
  try {
    const saved = localStorage.getItem("pkmall_data");

    if (!saved) return initialData;

    const parsed = JSON.parse(saved);

    // Admin sistem tidak boleh dihapus atau diubah melalui CRUD.
    const admin = initialData.users[0];

    const savedUsers = Array.isArray(parsed.users)
      ? parsed.users
      : initialData.users;

    const users = [
      admin,
      ...savedUsers.filter(
        user => user.id !== admin.id && user.role !== "Admin"
      )
    ].map(user => ({
      ...user,
      status_aktif: "Offline"
    }));

    return {
      ...initialData,
      ...parsed,
      users,
      tariffs: Array.isArray(parsed.tariffs)
        ? parsed.tariffs
        : initialData.tariffs,
      areas: Array.isArray(parsed.areas)
        ? parsed.areas
        : initialData.areas,
      vehicles: Array.isArray(parsed.vehicles)
        ? parsed.vehicles
        : initialData.vehicles,
      transactions: Array.isArray(parsed.transactions)
        ? parsed.transactions
        : [],
      logs: Array.isArray(parsed.logs)
        ? parsed.logs
        : []
    };

  } catch (error) {
    console.error("Gagal membaca data:", error);
    return initialData;
  }
};

// ======================================
// FUNGSI BANTU
// ======================================

const money = value =>
  `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

const nowLocal = () =>
  new Date().toLocaleString("id-ID");

const titleCase = value => {
  const text = String(value || "").toLowerCase();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
};

const formatDateTime = value => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("id-ID");
};

const formatDuration = minutes => {
  if (minutes === null || minutes === undefined || minutes === "") return "";
  const total = Number(minutes);
  if (!Number.isFinite(total)) return "";
  const hours = Math.floor(total / 60);
  const remainingMinutes = total % 60;
  if (hours && remainingMinutes) return `${hours} jam ${remainingMinutes} menit`;
  if (hours) return `${hours} jam`;
  return `${remainingMinutes} menit`;
};

const normalizeArea = area => {
  const kapasitas = Number(area.kapasitas || 0);
  const terisi = Number(area.terisi || 0);
  return {
    ...area,
    id: String(area.id_area),
    id_area: Number(area.id_area),
    kapasitas,
    terisi,
    tersedia: Math.max(0, kapasitas - terisi),
    status: terisi >= kapasitas ? "Penuh" : "Tersedia"
  };
};

const normalizeTariff = tariff => ({
  ...tariff,
  id: String(tariff.id_tarif),
  id_tarif: Number(tariff.id_tarif),
  jenis_kendaraan: titleCase(tariff.jenis_kendaraan),
  biaya_tarif: Number(tariff.biaya_tarif || 0),
  maksimal_harian: Number(tariff.tarif_maksimal || 0),
  tarif_maksimal: Number(tariff.tarif_maksimal || 0)
});

const normalizeVehicle = vehicle => ({
  ...vehicle,
  id: String(vehicle.id_kendaraan),
  id_kendaraan: Number(vehicle.id_kendaraan),
  jenis_kendaraan: titleCase(vehicle.jenis_kendaraan)
});

const normalizeTransaction = transaction => {
  const masuk = transaction.waktu_masuk;
  const keluar = transaction.waktu_keluar;
  const durasiMenit = transaction.durasi;
  const id = transaction.id_transaksi;

  return {
    ...transaction,
    id: String(id),
    id_transaksi: Number(id),
    id_parkir: `PK${String(id).padStart(6, "0")}`,
    id_kendaraan: String(transaction.id_kendaraan),
    id_area: String(transaction.id_area),
    id_tarif: String(transaction.id_tarif),
    waktu_masuk_raw: masuk,
    waktu_keluar_raw: keluar,
    waktu_masuk: formatDateTime(masuk),
    waktu_keluar: formatDateTime(keluar),
    tanggal: masuk || transaction.tanggal,
    durasi_menit: durasiMenit === null ? null : Number(durasiMenit),
    durasi: formatDuration(durasiMenit),
    tarif_total: Number(transaction.tarif_total || 0),
    status: transaction.status_transaksi === "masuk" ? "Masuk" : "Selesai",
    nomor_polisi: transaction.kendaraan?.nomor_polisi || "",
    jenis_kendaraan: titleCase(transaction.kendaraan?.jenis_kendaraan),
    nama_area: transaction.area?.nama_area || "",
    biaya_tarif: Number(transaction.tarif?.biaya_tarif || 0),
    maksimal_harian: Number(transaction.tarif?.tarif_maksimal || 0)
  };
};

const hashPassword = async value => {
  const bytes = new TextEncoder().encode(value);

  const digest = await crypto.subtle.digest(
    "SHA-256",
    bytes
  );

  return [...new Uint8Array(digest)]
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
};

// ======================================
// APLIKASI UTAMA
// ======================================

export default function App() {

  const [data, setData] = useState(readStore);

  const [user, setUser] = useState(null);

  const [activePage, setActivePage] = useState("dashboard");

  // ======================================
  // SIMPAN DATA OTOMATIS
  // ======================================

  useEffect(() => {
    try {
      localStorage.setItem(
        "pkmall_data",
        JSON.stringify(data)
      );
    } catch (error) {
      console.error("Gagal menyimpan data:", error);
    }
  }, [data]);

  // ======================================
  // LOG AKTIVITAS
  // ======================================

  const addLog = useCallback((idPengguna, aktivitas) => {

    setData(old => ({
      ...old,

      logs: [
        {
          id: `LOG${Date.now()}`,
          id_pengguna: idPengguna,
          aktivitas,
          waktu_aktivitas: nowLocal()
        },
        ...(old.logs || [])
      ]
    }));

  }, []);

  // ======================================
  // AMBIL DATA PARKIR DARI DATABASE BACKEND
  // ======================================

  const refreshParkingData = useCallback(async () => {
    const [areasResult, tariffsResult, vehiclesResult, transactionsResult] =
      await Promise.all([
        apiRequest("/area"),
        apiRequest("/tarif"),
        apiRequest("/kendaraan"),
        apiRequest("/transaksi")
      ]);

    const areas = (Array.isArray(areasResult) ? areasResult : []).map(normalizeArea);
    const tariffs = (Array.isArray(tariffsResult) ? tariffsResult : []).map(normalizeTariff);
    const vehicles = (Array.isArray(vehiclesResult) ? vehiclesResult : []).map(normalizeVehicle);
    const transactions = (Array.isArray(transactionsResult) ? transactionsResult : [])
      .map(normalizeTransaction)
      .sort((a, b) => Number(b.id_transaksi) - Number(a.id_transaksi));

    setData(old => ({
      ...old,
      areas,
      tariffs,
      vehicles,
      transactions
    }));

    return { areas, tariffs, vehicles, transactions };
  }, []);

  // ======================================
  // LOGIN MELALUI BACKEND
  // ======================================

  const login = async (username, password) => {
    try {
      const result = await apiRequest("/login", {
        method: "POST",
        body: JSON.stringify({
          nama_pengguna: username,
          password
        })
      });

      if (!result?.token) {
        throw new Error("Token login tidak ditemukan.");
      }

      saveToken(result.token);

      const payload = decodeToken(result.token);
      if (!payload || !payload.id_pengguna || !payload.role) {
        removeToken();
        throw new Error("Data token tidak valid.");
      }

      const roleMap = {
        admin: "Admin",
        petugas: "Petugas",
        owner: "Owner"
      };

      const loggedUser = {
        id: payload.id_pengguna,
        nama_lengkap: payload.nama_lengkap,
        nama_pengguna: payload.nama_pengguna,
        role: roleMap[String(payload.role).toLowerCase()],
        status_aktif: "Aktif"
      };

      if (!loggedUser.role) {
        removeToken();
        throw new Error("Role pengguna tidak dikenali.");
      }

      // Muat data dari database setelah token tersimpan.
      // Dengan demikian dashboard dan halaman gate tidak memakai data dummy/localStorage.
      await refreshParkingData();

      setUser(loggedUser);
      setActivePage("dashboard");
      return true;
    } catch (error) {
      removeToken();
      console.error("Login gagal:", error);
      throw error;
    }
  };

  // ======================================
  // LOGOUT FRONTEND
  // Endpoint logout backend belum memakai middleware verifyToken,
  // sehingga untuk tahap ini token dihapus dari frontend saja.
  // ======================================

  const logout = () => {
    removeToken();
    setUser(null);
    setActivePage("dashboard");
  };

  // ======================================
  // ACTIONS UNTUK SEMUA HALAMAN
  // ======================================

  const actions = useMemo(() => ({

    addLog,

    setUsers: users =>
      setData(old => ({
        ...old,
        users
      })),

    setTariffs: tariffs =>
      setData(old => ({
        ...old,
        tariffs
      })),

    setAreas: areas =>
      setData(old => ({
        ...old,
        areas
      })),

    setVehicles: vehicles =>
      setData(old => ({
        ...old,
        vehicles
      })),

    setTransactions: transactions =>
      setData(old => ({
        ...old,
        transactions
      })),

    refreshParkingData,

    createVehicle: async ({ nomor_polisi, jenis_kendaraan }) => {
      const plate = String(nomor_polisi || "").trim().toUpperCase();
      const vehicleType = String(jenis_kendaraan || "").trim().toLowerCase();
      if (!plate) throw new Error("Nomor polisi wajib diisi.");
      if (!["motor", "mobil", "lainnya"].includes(vehicleType)) {
        throw new Error("Jenis kendaraan tidak valid.");
      }

      let rows = await apiRequest("/kendaraan");
      let existing = (Array.isArray(rows) ? rows : []).find(
        item => String(item.nomor_polisi || "").trim().toUpperCase() === plate
      );
      if (existing) {
        throw new Error(`Nomor polisi ${plate} sudah terdaftar sebagai ${titleCase(existing.jenis_kendaraan)}.`);
      }

      await apiRequest("/kendaraan", {
        method: "POST",
        body: JSON.stringify({ nomor_polisi: plate, jenis_kendaraan: vehicleType })
      });

      const refreshed = await refreshParkingData();
      const created = refreshed.vehicles.find(
        item => String(item.nomor_polisi || "").trim().toUpperCase() === plate
      );
      if (!created) throw new Error("Kendaraan belum muncul dari database setelah disimpan.");
      return created;
    },

    registerParkingEntry: async ({ id_kendaraan, nomor_polisi, jenis_kendaraan, id_area }) => {
      let rows = await apiRequest("/kendaraan");
      let vehicle = (Array.isArray(rows) ? rows : []).find(item =>
        id_kendaraan
          ? Number(item.id_kendaraan) === Number(id_kendaraan)
          : String(item.nomor_polisi || "").trim().toUpperCase() === String(nomor_polisi || "").trim().toUpperCase()
      );

      if (!vehicle && nomor_polisi) {
        const plate = String(nomor_polisi).trim().toUpperCase();
        const vehicleType = String(jenis_kendaraan || "").trim().toLowerCase();
        await apiRequest("/kendaraan", {
          method: "POST",
          body: JSON.stringify({ nomor_polisi: plate, jenis_kendaraan: vehicleType })
        });
        rows = await apiRequest("/kendaraan");
        vehicle = (Array.isArray(rows) ? rows : []).find(
          item => String(item.nomor_polisi || "").trim().toUpperCase() === plate
        );
      }

      if (!vehicle) throw new Error("Kendaraan tidak ditemukan. Daftarkan kendaraan terlebih dahulu.");
      if (jenis_kendaraan && String(vehicle.jenis_kendaraan).toLowerCase() !== String(jenis_kendaraan).toLowerCase()) {
        throw new Error(`Nomor polisi ${vehicle.nomor_polisi} terdaftar sebagai ${titleCase(vehicle.jenis_kendaraan)}.`);
      }
      if (!id_area) throw new Error("Pilih area parkir terlebih dahulu.");

      const entryResult = await apiRequest("/transaksi", {
        method: "POST",
        body: JSON.stringify({ id_kendaraan: Number(vehicle.id_kendaraan), id_area: Number(id_area) })
      });
      const refreshed = await refreshParkingData();
      const createdId = entryResult?.data?.id_transaksi;
      const created = refreshed.transactions.find(item => Number(item.id_transaksi) === Number(createdId));
      if (created) return created;
      if (!entryResult?.data) throw new Error("Backend tidak mengembalikan data transaksi.");
      return normalizeTransaction({
        ...entryResult.data,
        kendaraan: vehicle,
        area: refreshed.areas.find(item => Number(item.id_area) === Number(id_area)),
        tarif: refreshed.tariffs.find(item => item.jenis_kendaraan.toLowerCase() === String(vehicle.jenis_kendaraan).toLowerCase())
      });
    },

    completeParkingExit: async ({ id_transaksi, metode_pembayaran }) => {
      await apiRequest(`/transaksi/${id_transaksi}/keluar`, {
        method: "PATCH",
        body: JSON.stringify({ metode_pembayaran })
      });

      const refreshed = await refreshParkingData();
      return refreshed.transactions.find(
        item => Number(item.id_transaksi) === Number(id_transaksi)
      ) || null;
    },

    hashPassword,

    money

  }), [addLog, refreshParkingData]);

  // ======================================
  // CEK LOGIN
  // ======================================

  if (!user) {
    return <LoginPage onLogin={login} />;
  }

  const props = {
    data,
    actions,
    user
  };

  // ======================================
  // HALAMAN ADMIN
  // ======================================

  const adminPages = {

    dashboard: <DashboardOverview {...props} />,

    pengguna: <PenggunaPage {...props} />,

    tarif: <TarifPage {...props} />,

    area: <AreaParkirPage {...props} />,

    kendaraan: <KendaraanPage {...props} />,

    transaksi: <TransaksiPage {...props} />,

    log: <LogAktivitasPage {...props} />

  };

  // ======================================
  // HALAMAN PETUGAS
  // ======================================

  const petugasPages = {

    dashboard: <PetugasDashboard {...props} />,

    masuk: <GateMasuk {...props} />,

    keluar: <GateKeluar {...props} />

  };

  // ======================================
  // HALAMAN OWNER
  // ======================================

  const ownerPages = {

    dashboard: <OwnerDashboard {...props} />,

    rekap: <RekapPage {...props} />,

    log: <LogAktivitasOwner {...props} />

  };

  // ======================================
  // PILIH HALAMAN BERDASARKAN ROLE
  // ======================================

  const pageMap =
    user.role === "Admin"
      ? adminPages
      : user.role === "Petugas"
        ? petugasPages
        : ownerPages;

  // ======================================
  // TAMPILAN UTAMA
  // ======================================

  return (

    <div className="app-layout">

      <Sidebar
        role={user.role}
        activePage={activePage}
        setActivePage={setActivePage}
        onLogout={logout}
      />

      <main className="main-content">

        <Navbar user={user} />

        <section className="page-content">

          {pageMap[activePage] || pageMap.dashboard}

        </section>

      </main>

    </div>

  );
}
