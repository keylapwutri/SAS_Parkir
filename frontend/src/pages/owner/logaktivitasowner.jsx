import React from "react";
import { Printer, RefreshCw } from "lucide-react";
export default function LogAktivitasOwner({ data, actions }) {
  const logs = data.logs || [];
  return <div>
    <div className="page-heading page-heading-row"><div><h1>Log Aktivitas Pengguna</h1><p>Riwayat aktivitas yang dicatat oleh backend ParkirPK.</p></div><div className="button-row no-print"><button className="btn btn-light" onClick={() => actions.refreshUsersAndLogs().catch(error => alert(error.message || "Gagal memuat log aktivitas."))}><RefreshCw size={16}/> Refresh</button><button className="btn btn-light" onClick={() => window.print()}><Printer size={17}/> Cetak Log</button></div></div>
    <div className="print-area"><div style={{ marginBottom: 16, textAlign: "center" }}><h2 style={{ margin: 0, color: "#142d4e" }}>Log Aktivitas Parkir PK Mall Kagayaki Walk</h2></div><div className="content-card"><div className="table-wrap"><table>
      <thead><tr><th>ID Log</th><th>Nama Pengguna</th><th>Username</th><th>Role</th><th>Aktivitas</th><th>Waktu</th></tr></thead>
      <tbody>{logs.map(l => <tr key={l.id_log || l.id}><td>{l.id_log || l.id}</td><td>{l.nama_lengkap || "-"}</td><td>{l.nama_pengguna || "-"}</td><td>{l.role || "-"}</td><td>{l.aktivitas}</td><td>{l.waktu_aktivitas || "-"}</td></tr>)}
      {!logs.length && <tr><td colSpan="6" className="empty">Belum ada aktivitas tercatat.</td></tr>}</tbody>
    </table></div></div></div>
  </div>;
}
