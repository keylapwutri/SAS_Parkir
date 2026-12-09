import React, { useEffect, useMemo, useState } from "react";
import { Download, Printer, RefreshCw } from "lucide-react";

export default function RekapPage({ data, actions }) {
  const now = new Date();
  const [tanggal, setTanggal] = useState("");
  const [bulan, setBulan] = useState(String(now.getMonth() + 1));
  const [tahun, setTahun] = useState(String(now.getFullYear()));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const filters = tanggal ? { tanggal } : { bulan, tahun };
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    actions.getReport(filters)
      .then(result => { if (active) setReport(result?.data || null); })
      .catch(err => { if (active) setError(err.message || "Gagal mengambil rekap dari backend."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [tanggal, bulan, tahun]);

  const rows = useMemo(() => {
    return (data.transactions || []).filter(t => {
      if (t.status !== "Selesai") return false;
      const raw = t.waktu_keluar_raw || t.tanggal;
      if (!raw) return false;
      const d = new Date(raw);
      if (Number.isNaN(d.getTime())) return false;
      const localDate = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
      if (tanggal) return localDate === tanggal;
      return d.getFullYear() === Number(tahun) && d.getMonth() + 1 === Number(bulan);
    });
  }, [data.transactions, tanggal, bulan, tahun]);

  const exportCSV = () => {
    const body = [["ID Parkir","Nomor Polisi","Area","Waktu Masuk","Waktu Keluar","Durasi","Tarif Total","Metode Pembayaran"],
      ...rows.map(t => [t.id_parkir,t.nomor_polisi,t.nama_area,t.waktu_masuk,t.waktu_keluar,t.durasi,t.tarif_total,t.metode_pembayaran])];
    const csv = body.map(row => row.map(v => `"${String(v ?? "").replaceAll('"','""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff"+csv], {type:"text/csv;charset=utf-8"}));
    const a = document.createElement("a"); a.href=url; a.download="rekap-transaksi-pk-mall.csv"; a.click(); URL.revokeObjectURL(url);
  };

  return <div>
    <div className="page-heading page-heading-row">
      <div><h1>Rekap Transaksi</h1><p>Ringkasan laporan dihitung oleh backend berdasarkan transaksi selesai.</p></div>
      <div className="button-row no-print">
        <button className="btn btn-light" onClick={() => window.print()}><Printer size={17}/> Cetak Rekap</button>
        <button className="btn btn-primary" onClick={exportCSV}><Download size={17}/> Export CSV</button>
      </div>
    </div>
    <div className="content-card no-print">
      <div className="filter-row">
        <div><label>Filter tanggal tertentu</label><input type="date" value={tanggal} onChange={e => setTanggal(e.target.value)}/></div>
        <div><label>Bulan</label><select value={bulan} onChange={e => {setTanggal("");setBulan(e.target.value);}}>{Array.from({length:12},(_,i)=><option key={i+1} value={i+1}>{new Date(2000,i,1).toLocaleString("id-ID",{month:"long"})}</option>)}</select></div>
        <div><label>Tahun</label><input type="number" value={tahun} onChange={e => {setTanggal("");setTahun(e.target.value);}}/></div>
        <button className="btn btn-light" onClick={() => {setTanggal("");setBulan(String(now.getMonth()+1));setTahun(String(now.getFullYear()));}}><RefreshCw size={16}/> Reset</button>
      </div>
      {error && <p className="error-text">{error}</p>}
    </div>
    <div className="stats-grid">
      <div className="stat-card"><div className="stat-icon"><span>Rp</span></div><div><small>Total Pendapatan (Backend)</small><strong>{loading ? "Memuat..." : actions.money(report?.total_pendapatan || 0)}</strong></div></div>
      <div className="stat-card"><div className="stat-icon"><span>#</span></div><div><small>Total Transaksi Selesai</small><strong>{loading ? "Memuat..." : Number(report?.total_transaksi || 0).toLocaleString("id-ID")}</strong></div></div>
    </div>
    <div className="content-card">
      <h3>Rekap Berdasarkan Area (Backend)</h3>
      <div className="table-wrap"><table><thead><tr><th>Area</th><th>Jumlah Transaksi</th><th>Total Pendapatan</th></tr></thead>
        <tbody>{(report?.rekap_area || []).map((r,i)=><tr key={`${r.id_area}-${i}`}><td>{r["area.nama_area"] || r.nama_area || "-"}</td><td>{Number(r.jumlah_transaksi || 0)}</td><td>{actions.money(r.total_pendapatan)}</td></tr>)}
        {!loading && !(report?.rekap_area || []).length && <tr><td colSpan="3" className="empty">Tidak ada transaksi selesai pada periode ini.</td></tr>}</tbody>
      </table></div>
    </div>
    <div className="content-card">
      <h3>Detail Transaksi Selesai</h3><div className="table-wrap"><table>
        <thead><tr><th>ID Parkir</th><th>Nomor Polisi</th><th>Area</th><th>Waktu Masuk</th><th>Waktu Keluar</th><th>Durasi</th><th>Total</th><th>Pembayaran</th></tr></thead>
        <tbody>{rows.map(t=><tr key={t.id_transaksi}><td>{t.id_parkir}</td><td>{t.nomor_polisi}</td><td>{t.nama_area}</td><td>{t.waktu_masuk}</td><td>{t.waktu_keluar}</td><td>{t.durasi}</td><td>{actions.money(t.tarif_total)}</td><td>{t.metode_pembayaran}</td></tr>)}
        {!rows.length && <tr><td colSpan="8" className="empty">Belum ada transaksi selesai pada periode ini.</td></tr>}</tbody>
      </table></div>
    </div>
  </div>;
}
