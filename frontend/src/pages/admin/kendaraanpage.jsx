import React, { useState } from "react";
import { Plus, Trash2, Pencil, X, RefreshCw } from "lucide-react";

export default function KendaraanPage({ data, actions }) {
  const [plat, setPlat] = useState("");
  const [jenis, setJenis] = useState("Motor");
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const vehicles = data.vehicles || [];

  const add = async e => {
    e.preventDefault();
    if (saving) return;
    const normalized = plat.trim().toUpperCase();
    if (!normalized) return alert("Nomor polisi wajib diisi.");
    const duplicate = vehicles.some(v => v.nomor_polisi.toUpperCase() === normalized && String(v.id) !== String(editing));
    if (duplicate) return alert("Nomor polisi sudah terdaftar.");
    setSaving(true);
    try {
      if (editing) await actions.updateVehicle(editing, { nomor_polisi: normalized, jenis_kendaraan: jenis });
      else await actions.createVehicle({ nomor_polisi: normalized, jenis_kendaraan: jenis });
      cancelEdit();
    } catch (error) { alert(error.message || "Gagal menyimpan kendaraan ke database."); }
    finally { setSaving(false); }
  };
  const edit = v => { setEditing(String(v.id_kendaraan)); setPlat(v.nomor_polisi); setJenis(v.jenis_kendaraan); };
  const cancelEdit = () => { setEditing(null); setPlat(""); setJenis("Motor"); };
  const remove = async v => {
    if (!window.confirm(`Hapus kendaraan ${v.nomor_polisi}?`)) return;
    try { await actions.deleteVehicle(v.id_kendaraan); }
    catch (error) { alert(error.message || "Gagal menghapus kendaraan."); }
  };

  return <div>
    <div className="page-heading page-heading-row"><div><h1>Data Kendaraan</h1><p>Kelola data kendaraan yang tercatat dalam sistem.</p></div><button className="btn btn-light" onClick={() => actions.refreshParkingData().catch(error => alert(error.message || "Gagal memuat data kendaraan."))}><RefreshCw size={16}/> Refresh</button></div>
    <div className="content-card"><h3>{editing ? "Edit Kendaraan" : "Tambah Kendaraan"}</h3>
      <form className="inline-form" onSubmit={add}>
        <div><label>Nomor Polisi</label><input placeholder="B 1234 ABC" value={plat} onChange={e => setPlat(e.target.value.toUpperCase())} required /></div>
        <div><label>Jenis Kendaraan</label><select value={jenis} onChange={e => setJenis(e.target.value)}><option value="Motor">Motor</option><option value="Mobil">Mobil</option><option value="Lainnya">Lainnya</option></select></div>
        <button className="btn btn-primary" disabled={saving}>{editing ? <><Pencil size={17}/> Simpan Perubahan</> : <><Plus size={17}/> Tambah</>}</button>
        {editing && <button type="button" className="btn btn-light" onClick={cancelEdit}><X size={17}/> Batal</button>}
      </form>
    </div>
    <div className="content-card"><h3>Daftar Kendaraan</h3><div className="table-wrap"><table>
      <thead><tr><th>Nomor Polisi</th><th>Jenis Kendaraan</th><th>Aksi</th></tr></thead>
      <tbody>{vehicles.map(v => <tr key={v.id_kendaraan}><td>{v.nomor_polisi}</td><td>{v.jenis_kendaraan}</td><td><div className="table-actions">
        <button className="icon-btn" title="Edit Kendaraan" onClick={() => edit(v)}><Pencil size={16}/></button>
        <button className="icon-btn danger" title="Hapus Kendaraan" onClick={() => remove(v)}><Trash2 size={16}/></button>
      </div></td></tr>)}
      {!vehicles.length && <tr><td colSpan="3" style={{textAlign:"center"}}>Belum ada data kendaraan.</td></tr>}</tbody>
    </table></div></div>
  </div>;
}
