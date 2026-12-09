import React from "react";
export default function LogAktivitasOwner({ data }) {
  const logs = data.logs || [];
  return <div>
    <div className="page-heading"><h1>Log Aktivitas Pengguna</h1><p>Riwayat aktivitas yang dicatat oleh backend ParkirPK.</p></div>
    <div className="content-card"><div className="table-wrap"><table>
      <thead><tr><th>ID Log</th><th>Nama Pengguna</th><th>Username</th><th>Role</th><th>Aktivitas</th><th>Waktu</th></tr></thead>
      <tbody>{logs.map(l => <tr key={l.id_log || l.id}><td>{l.id_log || l.id}</td><td>{l.nama_lengkap || "-"}</td><td>{l.nama_pengguna || "-"}</td><td>{l.role || "-"}</td><td>{l.aktivitas}</td><td>{l.waktu_aktivitas || "-"}</td></tr>)}
      {!logs.length && <tr><td colSpan="6" className="empty">Belum ada aktivitas tercatat.</td></tr>}</tbody>
    </table></div></div>
  </div>;
}
