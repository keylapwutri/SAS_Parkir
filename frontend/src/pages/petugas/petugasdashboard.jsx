import React from "react";
import { CarFront, LogIn, LogOut, Receipt, MapPinned, ArrowUpRight, CircleParking } from "lucide-react";

export default function PetugasDashboard({ data, user }) {
  const transactions = data.transactions || [];
  const areas = data.areas || [];
  const active = transactions.filter(t => t.status === "Masuk");
  const completed = transactions.filter(t => t.status === "Selesai");
  const today = new Date().toLocaleDateString("id-ID");
  const todayCount = transactions.filter(t => {
    const value = t.tanggal || t.waktu_masuk_raw;
    return value && new Date(value).toLocaleDateString("id-ID") === today;
  }).length;
  const availableSlots = areas.reduce((sum, area) => sum + Math.max(0, Number(area.kapasitas || 0) - Number(area.terisi || 0)), 0);
  const totalSlots = areas.reduce((sum, area) => sum + Number(area.kapasitas || 0), 0);
  const cards = [
    { title: "Kendaraan Sedang Parkir", value: active.length, icon: CarFront, tone: "blue", note: "Transaksi masih aktif" },
    { title: "Transaksi Selesai", value: completed.length, icon: Receipt, tone: "green", note: "Kendaraan sudah keluar" },
    { title: "Transaksi Hari Ini", value: todayCount, icon: LogIn, tone: "violet", note: "Aktivitas hari ini" },
    { title: "Slot Tersedia", value: availableSlots, icon: CircleParking, tone: "amber", note: `Dari ${totalSlots} slot kapasitas` }
  ];

  return <div className="staff-dashboard">
    <section className="staff-hero">
      <div className="staff-hero-copy">
        <span className="staff-eyebrow"><MapPinned size={14}/> PARKIRPK • OPERASIONAL</span>
        <h1>Selamat bertugas, {user?.nama_lengkap?.split(" ")[0] || "Petugas"}!</h1>
        <p>Pantau kendaraan masuk, transaksi aktif, dan ketersediaan area parkir dalam satu tampilan.</p>
        <div className="staff-live"><i/> Sistem terhubung dengan database</div>
      </div>
      <div className="staff-hero-art"><div className="staff-art-circle"><CarFront size={52}/></div><span className="staff-art-tag">PK MALL PARKING</span></div>
    </section>

    <div className="staff-stats-grid">
      {cards.map(({ title, value, icon: Icon, tone, note }) => <article className="staff-stat-card" key={title}>
        <span className={`staff-stat-icon ${tone}`}><Icon size={22}/></span>
        <div className="staff-stat-content"><small>{title}</small><strong>{Number(value).toLocaleString("id-ID")}</strong><em>{note}</em></div>
        <ArrowUpRight className="staff-stat-arrow" size={17}/>
      </article>)}
    </div>

    <div className="staff-dashboard-grid">
      <section className="content-card staff-active-card">
        <div className="staff-section-heading"><div><span className="staff-section-kicker">MONITORING REAL-TIME</span><h3>Kendaraan Sedang Parkir</h3><p>Daftar transaksi yang belum menyelesaikan proses keluar.</p></div><span className="staff-count-badge">{active.length} Aktif</span></div>
        <div className="table-wrap"><table><thead><tr><th>ID Parkir</th><th>Nomor Polisi</th><th>Area Parkir</th><th>Waktu Masuk</th></tr></thead><tbody>
          {active.map(t => <tr key={t.id_parkir}><td><b className="staff-ticket-id">{t.id_parkir}</b></td><td><b>{t.nomor_polisi || "-"}</b></td><td>{t.nama_area || "-"}</td><td>{t.waktu_masuk || "-"}</td></tr>)}
          {!active.length && <tr><td colSpan="4"><div className="staff-empty"><CarFront size={30}/><strong>Belum ada kendaraan aktif</strong><span>Transaksi kendaraan yang masuk akan tampil di sini.</span></div></td></tr>}
        </tbody></table></div>
      </section>

      <section className="content-card staff-area-card">
        <div className="staff-section-heading"><div><span className="staff-section-kicker">KAPASITAS PARKIR</span><h3>Ketersediaan Area</h3><p>Data area yang sama dengan halaman Admin.</p></div></div>
        <div className="staff-area-list">{areas.map(area => {
          const capacity = Number(area.kapasitas || 0);
          const filled = Number(area.terisi || 0);
          const free = Math.max(0, capacity - filled);
          const percent = capacity ? Math.min(100, filled / capacity * 100) : 0;
          return <div className="staff-area-item" key={area.id_area || area.id}>
            <div className="staff-area-top"><div><b>{area.nama_area}</b><small>{filled} terisi • {free} tersedia</small></div><span className={free === 0 ? "full" : "available"}>{free === 0 ? "Penuh" : "Tersedia"}</span></div>
            <div className="staff-area-progress"><i className={free === 0 ? "full" : ""} style={{ width: `${percent}%` }}/></div>
          </div>;
        })}{!areas.length && <div className="staff-empty"><MapPinned size={28}/><strong>Belum ada area parkir</strong><span>Area yang dibuat Admin akan muncul di sini.</span></div>}</div>
      </section>
    </div>
  </div>;
}
