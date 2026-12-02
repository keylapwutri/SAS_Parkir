import React from "react";
export default function LogAktivitasPage({data}){
 return <div><div className="page-heading"><h1>Log Aktivitas Sistem</h1><p>Riwayat aktivitas yang dilakukan pengguna di dalam aplikasi.</p></div><div className="content-card"><div className="table-wrap"><table><thead><tr><th>Nama Pengguna</th><th>Role</th><th>Aktivitas</th><th>Waktu Aktivitas</th></tr></thead><tbody>{data.logs.map(l=>{const u=data.users.find(x=>x.id===l.id_pengguna);return <tr key={l.id}><td>{u?.nama_lengkap||"Pengguna sistem"}</td><td>{u?.role||"Sistem"}</td><td>{l.aktivitas}</td><td>{l.waktu_aktivitas}</td></tr>})}{!data.logs.length&&<tr><td colSpan="4" className="empty">Belum ada aktivitas tercatat.</td></tr>}</tbody></table></div></div></div>;
}
