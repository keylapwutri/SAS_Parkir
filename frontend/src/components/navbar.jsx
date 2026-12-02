import React from "react";
import { Bell, UserCircle } from "lucide-react";

export default function Navbar({ user }) {
  return (
    <header className="navbar">
      <div>
        <b>Parking Management System</b>
        <small>PK Mall Kagayaki Walk</small>
      </div>
      <div className="nav-right">
        <span className="system-status"><i /> Sistem Aktif</span>
        <div className="nav-user">
          <UserCircle size={29} />
          <div><b>{user.nama_lengkap}</b><small>{user.role}</small></div>
        </div>
      </div>
    </header>
  );
}