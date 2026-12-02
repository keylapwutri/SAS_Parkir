import React from "react";
import {
  LayoutDashboard, Users, Wallet, MapPin, Car, Receipt,
  ClipboardList, LogIn, LogOut, FileText, History, ParkingCircle, DoorOpen
} from "lucide-react";

const menus = {
  Admin: [
    ["dashboard", "Dashboard", LayoutDashboard],
    ["pengguna", "Data Pengguna", Users],
    ["tarif", "Data Tarif", Wallet],
    ["area", "Area Parkir", MapPin],
    ["kendaraan", "Data Kendaraan", Car],
    ["transaksi", "Log Transaksi", Receipt],
    ["log", "Log Aktivitas", ClipboardList]
  ],
  Petugas: [
    ["dashboard", "Dashboard", LayoutDashboard],
    ["masuk", "Gate Masuk", LogIn],
    ["keluar", "Gate Keluar", LogOut]
  ],
  Owner: [
    ["dashboard", "Dashboard", LayoutDashboard],
    ["rekap", "Rekap Transaksi", FileText],
    ["log", "Aktivitas Login", History]
  ]
};

export default function Sidebar({ role, activePage, setActivePage, onLogout }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon"><ParkingCircle size={25} /></div>
        <div><b>PK Mall</b><small>Kagayaki Walk</small></div>
      </div>
      <div className="side-user">
        <div className="avatar">{role.charAt(0)}</div>
        <div><b>{role}</b><small>Pengelola Parkir</small></div>
      </div>
      <p className="menu-label">MENU UTAMA</p>
      <nav className="side-menu">
        {menus[role].map(([id, label, Icon]) => (
          <button key={id} className={`menu-link ${activePage === id ? "active" : ""}`} onClick={() => setActivePage(id)}>
            <Icon size={18} /><span>{label}</span>
          </button>
        ))}
      </nav>
      <button className="logout-link" onClick={onLogout}><DoorOpen size={18} /> Keluar</button>
    </aside>
  );
}
