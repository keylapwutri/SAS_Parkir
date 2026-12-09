import React from "react";
export default function LogAktivitasPage({ data }) {
  const logs = data.logs || [];
  return <div>
    <div className="page-heading"><h1>Log Aktivitas Sistem</h1><p>Riwayat aktivitas yang dicatat langsung oleh backend.</p></div>
    <div className="content-card"><div className="table-wrap"><table>
      <thead><tr><th>Nama Pengguna</th><th>Role</th><th>Aktivitas</th><th>Waktu Aktivitas</th></tr></thead>
      <tbody>{logs.map(l => <tr key={l.id_log || l.id}>
        <td>{l.nama_lengkap || "Pengguna sistem"}</td><td>{l.role || "-"}</td><td>{l.aktivitas}</td><td>{l.waktu_aktivitas || "-"}</td>
      </tr>)}{!logs.length && <tr><td colSpan="4" className="empty">Belum ada aktivitas tercatat.</td></tr>}</tbody>
    </table></div></div>
  </div>;
}
