import React from "react";
import { Users, MapPin, Receipt, CarFront, Wallet, Activity, TrendingUp, ParkingCircle } from "lucide-react";

export default function DashboardOverview({ data, actions, user }) {
  const activeUsers = data.users.filter(u => u.status_aktif === true || u.status_aktif === 1).length;
  const totalSlots = data.areas.reduce((s, a) => s + Number(a.kapasitas || 0), 0);
  const filledSlots = data.areas.reduce((s, a) => s + Number(a.terisi || 0), 0);
  const availableSlots = Math.max(0, totalSlots - filledSlots);
  const activeParked = data.transactions.filter(t => t.status === "Masuk").length;
  const revenue = data.transactions.filter(t => t.status === "Selesai").reduce((s, t) => s + Number(t.tarif_total || 0), 0);
  const cards = [
    ["Pengguna Online", activeUsers, Users, "green"],
    ["Area Parkir", data.areas.length, MapPin, "blue"],
    ["Total Transaksi", data.transactions.length, Receipt, "violet"],
    ["Kendaraan Parkir", activeParked, CarFront, "amber"],
    ["Slot Tersedia", availableSlots, ParkingCircle, "green"],
    ["Pendapatan", actions.money(revenue), Wallet, "blue"]
  ];
  const occupancy = totalSlots ? Math.round(filledSlots / totalSlots * 100) : 0;

  return <div className="admin-dashboard">
    <section className="admin-hero">
      <div><span className="admin-hero-eyebrow"><Activity size={14}/> CONTROL CENTER • PARKIRPK</span><h1>Dashboard Admin</h1><p>Selamat datang, {user?.nama_lengkap || "Administrator"}. Kelola operasional parkir PK Mall Kagayaki Walk dengan mudah.</p><div className="admin-hero-meta"><span><i/> Sistem terhubung</span><span><TrendingUp size={13}/> {occupancy}% okupansi parkir</span></div></div>
      <div className="admin-hero-mark"><ParkingCircle size={55}/><small>SMART PARKING</small></div>
    </section>

    <div className="admin-stats-grid">{cards.map(([title, value, Icon, tone]) => <article className="admin-stat-card" key={title}><span className={`admin-stat-icon ${tone}`}><Icon size={21}/></span><div><small>{title}</small><strong>{value}</strong></div></article>)}</div>

    <div className="admin-dashboard-lower">
      <section className="content-card admin-area-card"><div className="admin-card-heading"><div><span>MONITORING KAPASITAS</span><h3>Ringkasan Area Parkir</h3><p>Pantau penggunaan slot pada setiap area.</p></div><span className="admin-total-badge">{filledSlots}/{totalSlots} Slot</span></div>
        <div className="admin-area-summary">{data.areas.map(a => {const capacity=Number(a.kapasitas||0);const filled=Number(a.terisi||0);const percent=capacity?Math.min(100,filled/capacity*100):0;const free=Math.max(0,capacity-filled);return <div className="admin-area-row" key={a.id}><div className="admin-area-row-top"><div><b>{a.nama_area}</b><small>{filled} terisi • {free} tersedia</small></div><span className={free===0?"full":"available"}>{free===0?"Penuh":"Tersedia"}</span></div><div className="admin-area-progress"><i className={free===0?"full":""} style={{width:`${percent}%`}}/></div></div>;})}{!data.areas.length&&<div className="staff-empty"><MapPin size={28}/><strong>Belum ada area parkir</strong><span>Tambahkan area untuk mulai memantau kapasitas.</span></div>}</div>
      </section>
      <section className="content-card admin-revenue-card"><div className="admin-card-heading"><div><span>RINGKASAN KEUANGAN</span><h3>Pendapatan Transaksi</h3><p>Total dari transaksi yang sudah selesai.</p></div><span className="admin-revenue-icon"><Wallet size={20}/></span></div><strong className="admin-revenue-value">{actions.money(revenue)}</strong><div className="admin-revenue-foot"><span><Receipt size={14}/> {data.transactions.filter(t=>t.status==="Selesai").length} transaksi selesai</span><span className="admin-revenue-line"/></div><div className="admin-revenue-note">Nilai dihitung dari data transaksi yang tersimpan di database.</div></section>
    </div>

    <section className="content-card admin-recent-card"><div className="admin-card-heading"><div><span>AKTIVITAS TERBARU</span><h3>Transaksi Terbaru</h3><p>Pergerakan kendaraan yang tercatat pada sistem.</p></div></div><div className="table-wrap"><table><thead><tr><th>ID Parkir</th><th>Nomor Polisi</th><th>Waktu Masuk</th><th>Status</th></tr></thead><tbody>{data.transactions.slice(0,5).map(t=><tr key={t.id_parkir}><td><b className="admin-ticket-id">{t.id_parkir}</b></td><td>{t.nomor_polisi}</td><td>{t.waktu_masuk}</td><td><span className={`pill ${t.status === "Selesai" ? "pill-green" : "pill-blue"}`}>{t.status}</span></td></tr>)}{!data.transactions.length&&<tr><td colSpan="4" className="empty">Belum ada transaksi.</td></tr>}</tbody></table></div></section>
  </div>;
}
