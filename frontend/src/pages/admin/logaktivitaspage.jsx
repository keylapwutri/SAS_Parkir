import React from "react";
import { RefreshCw } from "lucide-react";
export default function LogAktivitasPage({ data, actions }) {
  const logs = data.logs || [];
  return <div>
    <div className="page-heading page-heading-row"><div><h1>Log Aktivitas Sistem</h1><p>Riwayat aktivitas yang dicatat langsung oleh backend.</p></div><button className="btn btn-light" onClick={() => actions.refreshUsersAndLogs().catch(error => alert(error.message || "Gagal memuat log aktivitas."))}><RefreshCw size={16}/> Refresh</button></div>
    <div className="content-card"><div className="table-wrap"><table>
      <thead><tr><th>Nama Pengguna</th><th>Role</th><th>Aktivitas</th><th>Waktu Aktivitas</th></tr></thead>
      <tbody>{logs.map(l => <tr key={l.id_log || l.id}>
        <td>{l.nama_lengkap || "Pengguna sistem"}</td><td>{l.role || "-"}</td><td>{l.aktivitas}</td><td>{l.waktu_aktivitas || "-"}</td>
      </tr>)}{!logs.length && <tr><td colSpan="4" className="empty">Belum ada aktivitas tercatat.</td></tr>}</tbody>
    </table></div></div>
  </div>;
}
