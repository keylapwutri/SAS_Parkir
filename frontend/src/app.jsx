import React, { useCallback, useEffect, useMemo, useState } from "react";
import Sidebar from "./components/sidebar";
import Navbar from "./components/navbar";
import LoginPage from "./pages/loginpage";
import { apiRequest, saveToken, removeToken, decodeToken, getToken } from "./services/api";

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

const titleCase = value => {
  const s = String(value || "").toLowerCase();
  return s ? s[0].toUpperCase() + s.slice(1) : "";
};
const toBool = value => value === true || value === 1 || value === "1";
const roleTitle = role => ({ admin: "Admin", petugas: "Petugas", owner: "Owner" }[String(role || "").toLowerCase()] || "");
const money = value => `Rp ${Number(value || 0).toLocaleString("id-ID")}`;
const formatDateTime = value => {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("id-ID");
};
const formatDuration = value => {
  if (value === null || value === undefined || value === "") return "";
  const mins = Number(value);
  if (!Number.isFinite(mins)) return "";
  const h = Math.floor(mins / 60), m = mins % 60;
  return h && m ? `${h} jam ${m} menit` : h ? `${h} jam` : `${m} menit`;
};

const normalizeUser = u => ({ ...u, id: String(u.id_pengguna), id_pengguna: Number(u.id_pengguna), role: roleTitle(u.role), status_aktif: toBool(u.status_aktif) });
const normalizeArea = a => {
  const kapasitas = Number(a.kapasitas || 0), terisi = Number(a.terisi || 0);
  return { ...a, id: String(a.id_area), id_area: Number(a.id_area), kapasitas, terisi, tersedia: Math.max(0, kapasitas - terisi), status: toBool(a.status) ? "Tersedia" : "Nonaktif" };
};
const normalizeTariff = t => ({ ...t, id: String(t.id_tarif), id_tarif: Number(t.id_tarif), jenis_kendaraan: titleCase(t.jenis_kendaraan), biaya_tarif: Number(t.biaya_tarif || 0), maksimal_harian: Number(t.tarif_maksimal || 0), tarif_maksimal: Number(t.tarif_maksimal || 0) });
const normalizeVehicle = v => ({ ...v, id: String(v.id_kendaraan), id_kendaraan: Number(v.id_kendaraan), jenis_kendaraan: titleCase(v.jenis_kendaraan) });
const normalizeTransaction = t => {
  const id = Number(t.id_transaksi);
  return {
    ...t,
    id: String(id),
    id_transaksi: id,
    id_parkir: `PK${String(id).padStart(6, "0")}`,
    id_kendaraan: String(t.id_kendaraan),
    id_area: String(t.id_area),
    id_tarif: String(t.id_tarif),
    waktu_masuk_raw: t.waktu_masuk,
    waktu_keluar_raw: t.waktu_keluar,
    waktu_masuk: formatDateTime(t.waktu_masuk),
    waktu_keluar: formatDateTime(t.waktu_keluar),
    tanggal: t.tanggal || t.waktu_masuk,
    durasi_menit: t.durasi == null ? null : Number(t.durasi),
    durasi: formatDuration(t.durasi),
    tarif_total: Number(t.tarif_total || 0),
    status: t.status_transaksi === "masuk" ? "Masuk" : "Selesai",
    nomor_polisi: t.kendaraan?.nomor_polisi || "",
    jenis_kendaraan: titleCase(t.kendaraan?.jenis_kendaraan),
    nama_area: t.area?.nama_area || "",
    biaya_tarif: Number(t.tarif?.biaya_tarif || 0),
    maksimal_harian: Number(t.tarif?.tarif_maksimal || 0),
    nama_petugas_masuk: t.petugasMasuk?.nama_lengkap || "",
    nama_petugas_keluar: t.petugasKeluar?.nama_lengkap || ""
  };
};

export default function App() {
  const [data, setData] = useState({ users: [], tariffs: [], areas: [], vehicles: [], transactions: [], logs: [] });
  const [user, setUser] = useState(null);
  const [activePage, setActivePage] = useState("dashboard");
  const [booting, setBooting] = useState(Boolean(getToken()));
  const [loadError, setLoadError] = useState("");

  const refreshAllData = useCallback(async () => {
    const [usersRaw, tariffsRaw, areasRaw, vehiclesRaw, transactionsRaw, logsRaw] = await Promise.all([
      apiRequest("/pengguna"),
      apiRequest("/tarif"),
      apiRequest("/area"),
      apiRequest("/kendaraan"),
      apiRequest("/transaksi"),
      apiRequest("/log-aktivitas")
    ]);
    const next = {
      users: (Array.isArray(usersRaw) ? usersRaw : []).map(normalizeUser),
      tariffs: (Array.isArray(tariffsRaw) ? tariffsRaw : []).map(normalizeTariff),
      areas: (Array.isArray(areasRaw) ? areasRaw : []).map(normalizeArea),
      vehicles: (Array.isArray(vehiclesRaw) ? vehiclesRaw : []).map(normalizeVehicle),
      transactions: (Array.isArray(transactionsRaw) ? transactionsRaw : []).map(raw => {
        const t = normalizeTransaction(raw);
        const masuk = (usersRaw || []).find(u => Number(u.id_pengguna) === Number(raw.id_petugas_masuk));
        const keluar = (usersRaw || []).find(u => Number(u.id_pengguna) === Number(raw.id_petugas_keluar));
        return { ...t, nama_petugas_masuk: masuk?.nama_lengkap || "", nama_petugas_keluar: keluar?.nama_lengkap || "" };
      }).sort((a,b) => b.id_transaksi-a.id_transaksi),
      logs: (Array.isArray(logsRaw) ? logsRaw : []).map(l => ({
        ...l, id: String(l.id_log), id_log: Number(l.id_log), id_pengguna: Number(l.id_pengguna),
        waktu_aktivitas: formatDateTime(l.createdAt),
        nama_lengkap: l.pengguna?.nama_lengkap || "Pengguna sistem",
        nama_pengguna: l.pengguna?.nama_pengguna || "-",
        role: roleTitle(l.pengguna?.role || "")
      }))
    };
    setData(next);
    return next;
  }, []);

  const refreshParkingData = useCallback(async () => {
    const [areasRaw, tariffsRaw, vehiclesRaw, transactionsRaw] = await Promise.all([
      apiRequest("/area"), apiRequest("/tarif"), apiRequest("/kendaraan"), apiRequest("/transaksi")
    ]);
    const areas = (areasRaw || []).map(normalizeArea);
    const tariffs = (tariffsRaw || []).map(normalizeTariff);
    const vehicles = (vehiclesRaw || []).map(normalizeVehicle);
    const transactions = (transactionsRaw || []).map(raw => {
      const t = normalizeTransaction(raw);
      const masuk = (data.users || []).find(u => Number(u.id_pengguna) === Number(raw.id_petugas_masuk));
      const keluar = (data.users || []).find(u => Number(u.id_pengguna) === Number(raw.id_petugas_keluar));
      return { ...t, nama_petugas_masuk: masuk?.nama_lengkap || "", nama_petugas_keluar: keluar?.nama_lengkap || "" };
    }).sort((a,b) => b.id_transaksi-a.id_transaksi);
    setData(old => ({ ...old, areas, tariffs, vehicles, transactions }));
    return { areas, tariffs, vehicles, transactions };
  }, []);

  const refreshUsersAndLogs = useCallback(async () => {
    const [usersRaw, logsRaw] = await Promise.all([apiRequest("/pengguna"), apiRequest("/log-aktivitas")]);
    const users = (usersRaw || []).map(normalizeUser);
    const logs = (logsRaw || []).map(l => ({
      ...l, id: String(l.id_log), id_log: Number(l.id_log), id_pengguna: Number(l.id_pengguna),
      waktu_aktivitas: formatDateTime(l.createdAt), nama_lengkap: l.pengguna?.nama_lengkap || "Pengguna sistem",
      nama_pengguna: l.pengguna?.nama_pengguna || "-", role: roleTitle(l.pengguna?.role || "")
    }));
    setData(old => ({ ...old, users, logs }));
    return { users, logs };
  }, []);

  const login = async (username, password) => {
    const result = await apiRequest("/login", { method: "POST", body: JSON.stringify({ nama_pengguna: username, password }) });
    if (!result?.token) throw new Error("Backend tidak mengirim token login.");
    saveToken(result.token);
    const payload = decodeToken(result.token);
    const role = roleTitle(payload?.role);
    if (!payload?.id_pengguna || !role) {
      removeToken();
      throw new Error("Data akun dari backend tidak valid.");
    }
    try {
      await refreshAllData();
      setUser({ id: String(payload.id_pengguna), id_pengguna: Number(payload.id_pengguna), nama_lengkap: payload.nama_lengkap, nama_pengguna: payload.nama_pengguna, role, status_aktif: true });
      setActivePage("dashboard");
      setLoadError("");
      return true;
    } catch (error) {
      removeToken();
      throw new Error(`Login berhasil, tetapi data backend gagal dimuat: ${error.message}`);
    }
  };

  const logout = async () => {
    try { await apiRequest("/logout", { method: "POST" }); }
    catch (error) { console.warn("Logout backend:", error.message); }
    removeToken();
    setUser(null);
    setData({ users: [], tariffs: [], areas: [], vehicles: [], transactions: [], logs: [] });
    setActivePage("dashboard");
  };

  useEffect(() => {
    const expired = () => {
      setUser(null);
      setData({ users: [], tariffs: [], areas: [], vehicles: [], transactions: [], logs: [] });
      setLoadError("Sesi berakhir. Silakan login kembali.");
    };
    window.addEventListener("pkmall-session-expired", expired);
    return () => window.removeEventListener("pkmall-session-expired", expired);
  }, []);

  useEffect(() => {
    let active = true;
    const restore = async () => {
      const token = getToken();
      if (!token) { setBooting(false); return; }
      const payload = decodeToken(token);
      if (!payload?.id_pengguna || !roleTitle(payload.role) || (payload.exp && payload.exp * 1000 <= Date.now())) {
        removeToken(); setBooting(false); return;
      }
      try {
        await refreshAllData();
        if (active) setUser({ id: String(payload.id_pengguna), id_pengguna: Number(payload.id_pengguna), nama_lengkap: payload.nama_lengkap, nama_pengguna: payload.nama_pengguna, role: roleTitle(payload.role), status_aktif: true });
      } catch (error) {
        removeToken();
        if (active) setLoadError(`Tidak dapat memuat data backend: ${error.message}`);
      } finally { if (active) setBooting(false); }
    };
    restore();
    return () => { active = false; };
  }, [refreshAllData]);

  const actions = useMemo(() => ({
    money,
    refreshParkingData,
    refreshAllData,
    refreshUsersAndLogs,
    // Semua log dicatat oleh controller backend dalam transaksi database.
    addLog: () => {},

    createArea: async item => {
      await apiRequest("/area", { method: "POST", body: JSON.stringify({ nama_area: item.nama_area, kapasitas: Number(item.kapasitas), terisi: Number(item.terisi || 0), status: true }) });
      await Promise.all([refreshParkingData(), refreshUsersAndLogs()]);
    },
    updateArea: async (id, item) => {
      await apiRequest(`/area/${id}`, { method: "PATCH", body: JSON.stringify({ nama_area: item.nama_area, kapasitas: Number(item.kapasitas), terisi: Number(item.terisi || 0), status: true }) });
      await Promise.all([refreshParkingData(), refreshUsersAndLogs()]);
    },
    deleteArea: async id => { await apiRequest(`/area/${id}`, { method: "DELETE" }); await Promise.all([refreshParkingData(), refreshUsersAndLogs()]); },

    createTariff: async item => {
      await apiRequest("/tarif", { method: "POST", body: JSON.stringify({ jenis_kendaraan: String(item.jenis_kendaraan).toLowerCase(), biaya_tarif: Number(item.biaya_tarif), tarif_maksimal: Number(item.maksimal_harian ?? item.tarif_maksimal) }) });
      await Promise.all([refreshParkingData(), refreshUsersAndLogs()]);
    },
    updateTariff: async (id, item) => {
      await apiRequest(`/tarif/${id}`, { method: "PATCH", body: JSON.stringify({ jenis_kendaraan: String(item.jenis_kendaraan).toLowerCase(), biaya_tarif: Number(item.biaya_tarif), tarif_maksimal: Number(item.maksimal_harian ?? item.tarif_maksimal) }) });
      await Promise.all([refreshParkingData(), refreshUsersAndLogs()]);
    },
    deleteTariff: async id => { await apiRequest(`/tarif/${id}`, { method: "DELETE" }); await Promise.all([refreshParkingData(), refreshUsersAndLogs()]); },

    createVehicle: async item => {
      const plate = String(item.nomor_polisi || "").replace(/\s+/g, "").toUpperCase();
      const type = String(item.jenis_kendaraan || "").toLowerCase();
      if (!plate || !["motor","mobil","lainnya"].includes(type)) throw new Error("Nomor polisi dan jenis kendaraan wajib valid.");
      await apiRequest("/kendaraan", { method: "POST", body: JSON.stringify({ nomor_polisi: plate, jenis_kendaraan: type }) });
      const refreshed = await refreshParkingData();
      await refreshUsersAndLogs();
      return refreshed.vehicles.find(v => v.nomor_polisi.toUpperCase() === plate);
    },
    updateVehicle: async (id, item) => {
      await apiRequest(`/kendaraan/${id}`, { method: "PATCH", body: JSON.stringify({ nomor_polisi: String(item.nomor_polisi).trim().toUpperCase(), jenis_kendaraan: String(item.jenis_kendaraan).toLowerCase() }) });
      await Promise.all([refreshParkingData(), refreshUsersAndLogs()]);
    },
    deleteVehicle: async id => { await apiRequest(`/kendaraan/${id}`, { method: "DELETE" }); await Promise.all([refreshParkingData(), refreshUsersAndLogs()]); },

    createUser: async item => {
      await apiRequest("/pengguna", { method: "POST", body: JSON.stringify({ nama_lengkap: item.nama_lengkap.trim(), nama_pengguna: item.nama_pengguna.trim(), password: item.password, role: "petugas" }) });
      await refreshUsersAndLogs();
    },
    updateUser: async (id, item) => {
      const body = { nama_lengkap: item.nama_lengkap.trim(), nama_pengguna: item.nama_pengguna.trim() };
      if (item.password) body.password = item.password;
      await apiRequest(`/pengguna/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      await refreshUsersAndLogs();
    },
    deleteUser: async id => { await apiRequest(`/pengguna/${id}`, { method: "DELETE" }); await refreshUsersAndLogs(); },

    registerParkingEntry: async ({ id_kendaraan, nomor_polisi, jenis_kendaraan, id_area }) => {
      let vehicle = data.vehicles.find(v => id_kendaraan ? Number(v.id_kendaraan) === Number(id_kendaraan) : v.nomor_polisi.toUpperCase() === String(nomor_polisi).toUpperCase());
      if (!vehicle && nomor_polisi) {
        const plate = String(nomor_polisi).trim().toUpperCase();
        await apiRequest("/kendaraan", { method: "POST", body: JSON.stringify({ nomor_polisi: plate, jenis_kendaraan: String(jenis_kendaraan).toLowerCase() }) });
        const refreshedVehicles = await apiRequest("/kendaraan");
        const raw = (refreshedVehicles || []).find(v => String(v.nomor_polisi).toUpperCase() === plate);
        vehicle = raw ? normalizeVehicle(raw) : null;
      }
      if (!vehicle) throw new Error("Kendaraan tidak ditemukan.");
      const result = await apiRequest("/transaksi", { method: "POST", body: JSON.stringify({ id_kendaraan: Number(vehicle.id_kendaraan), id_area: Number(id_area) }) });
      const refreshed = await refreshParkingData();
      await refreshUsersAndLogs();
      return refreshed.transactions.find(t => t.id_transaksi === Number(result?.data?.id_transaksi)) || result?.data || null;
    },
    completeParkingExit: async ({ id_transaksi, metode_pembayaran }) => {
      const result = await apiRequest(`/transaksi/${id_transaksi}/keluar`, { method: "PATCH", body: JSON.stringify({ metode_pembayaran }) });
      const refreshed = await refreshParkingData();
      await refreshUsersAndLogs();
      return refreshed.transactions.find(t => t.id_transaksi === Number(id_transaksi)) || result?.data || null;
    },
    createAdminTransaction: async payload => {
      const result = await apiRequest("/transaksi-admin-input", { method: "POST", body: JSON.stringify(payload) });
      await Promise.all([refreshParkingData(), refreshUsersAndLogs()]);
      return result?.data;
    },
    getReport: async filters => {
      const query = new URLSearchParams(Object.entries(filters || {}).filter(([,v]) => v !== "" && v != null)).toString();
      return apiRequest(`/laporan/transaksi${query ? `?${query}` : ""}`);
    }
  }), [data.vehicles, refreshParkingData, refreshUsersAndLogs, refreshAllData]);

  if (booting) return <div className="login-screen"><div className="login-panel"><h2>Memuat data ParkirPK...</h2><p>Menghubungkan aplikasi ke backend.</p></div></div>;
  if (!user) return <LoginPage onLogin={login} initialError={loadError} />;

  const props = { data, actions, user };
  const adminPages = {
    dashboard: <DashboardOverview {...props} />, pengguna: <PenggunaPage {...props} />, tarif: <TarifPage {...props} />,
    area: <AreaParkirPage {...props} />, kendaraan: <KendaraanPage {...props} />, transaksi: <TransaksiPage {...props} />, log: <LogAktivitasPage {...props} />
  };
  const petugasPages = { dashboard: <PetugasDashboard {...props} />, masuk: <GateMasuk {...props} />, keluar: <GateKeluar {...props} /> };
  const ownerPages = { dashboard: <OwnerDashboard {...props} />, rekap: <RekapPage {...props} />, log: <LogAktivitasOwner {...props} /> };
  const pageMap = user.role === "Admin" ? adminPages : user.role === "Petugas" ? petugasPages : ownerPages;

  return <div className="app-layout">
    <Sidebar role={user.role} activePage={activePage} setActivePage={setActivePage} onLogout={logout} />
    <main className="main-content"><Navbar user={user} /><section className="page-content">{pageMap[activePage] || pageMap.dashboard}</section></main>
  </div>;
}
