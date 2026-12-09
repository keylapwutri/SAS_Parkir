import React, { useMemo, useState } from "react";
import { Plus, X, Pencil, Trash2, Users, ShieldCheck, UserCheck, UserX, Search, RefreshCw } from "lucide-react";

const empty = { nama_lengkap: "", nama_pengguna: "", password: "" };

export default function PenggunaPage({ data, actions, user }) {
  const [form, setForm] = useState(empty);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  const users = data.users || [];
  const online = users.filter(u => u.status_aktif === true || u.status_aktif === 1).length;
  const offline = users.length - online;
  const filteredUsers = useMemo(() => users.filter(u =>
    `${u.nama_lengkap} ${u.nama_pengguna} ${u.role}`.toLowerCase().includes(search.toLowerCase())
  ), [users, search]);

  const closeModal = () => {
    setOpen(false);
    setEditing(null);
    setForm(empty);
  };

  const save = async (e) => {
    e.preventDefault();
    if (saving) return;
    const namaLengkap = form.nama_lengkap.trim();
    const username = form.nama_pengguna.trim();
    if (!namaLengkap || !username) return alert("Nama lengkap dan username wajib diisi.");

    const usernameExists = users.some(u =>
      u.nama_pengguna.toLowerCase() === username.toLowerCase() && String(u.id) !== String(editing)
    );
    if (usernameExists) return alert("Username sudah digunakan. Silakan gunakan username lain.");
    if (!editing && !form.password.trim()) return alert("Password harus diisi.");

    try {
      setSaving(true);
      if (editing) {
        await actions.updateUser(editing, {
          nama_lengkap: namaLengkap,
          nama_pengguna: username,
          password: form.password.trim()
        });
      } else {
        await actions.createUser({
          nama_lengkap: namaLengkap,
          nama_pengguna: username,
          password: form.password
        });
      }
      closeModal();
    } catch (error) {
      alert(error.message || "Gagal menyimpan data pengguna.");
    } finally {
      setSaving(false);
    }
  };

  const editUser = (u) => {
    setEditing(String(u.id));
    setForm({ nama_lengkap: u.nama_lengkap, nama_pengguna: u.nama_pengguna, password: "" });
    setOpen(true);
  };

  const deleteUser = async (u) => {
    if (!window.confirm(`Yakin ingin menghapus akun Petugas ${u.nama_lengkap}?`)) return;
    try {
      await actions.deleteUser(u.id_pengguna || u.id);
    } catch (error) {
      alert(error.message || "Gagal menghapus akun pengguna.");
    }
  };

  return (
    <div className="users-page">
      <div className="page-heading page-heading-row users-heading">
        <div>
          <span className="users-eyebrow"><ShieldCheck size={14} /> MANAJEMEN AKUN</span>
          <h1>Data Pengguna</h1>
          <p>Pantau aktivitas akun dan kelola akses petugas ParkirPK.</p>
        </div>
        <div className="button-row">
          <button className="btn btn-light" onClick={() => actions.refreshUsersAndLogs().catch(error => alert(error.message || "Gagal memuat data pengguna."))}>
            <RefreshCw size={16} /> Refresh
          </button>
          <button className="btn btn-primary users-add" onClick={() => { setForm(empty); setEditing(null); setOpen(true); }}>
            <Plus size={17} /> Tambah Petugas
          </button>
        </div>
      </div>

      <div className="users-stats">
        <div className="users-stat-card"><span className="users-stat-icon blue"><Users size={21}/></span><div><small>Total Pengguna</small><strong>{users.length}</strong><em>Seluruh akun terdaftar</em></div></div>
        <div className="users-stat-card"><span className="users-stat-icon green"><UserCheck size={21}/></span><div><small>Sedang Online</small><strong>{online}</strong><em>Akun aktif saat ini</em></div></div>
        <div className="users-stat-card"><span className="users-stat-icon slate"><UserX size={21}/></span><div><small>Offline</small><strong>{offline}</strong><em>Akun tidak sedang aktif</em></div></div>
      </div>

      <div className="content-card users-table-card">
        <div className="users-table-toolbar">
          <div><h3>Daftar Akun</h3><p>Status diperbarui otomatis dari database.</p></div>
          <div className="users-search"><Search size={16}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama atau username..." /></div>
        </div>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Pengguna</th><th>Username</th><th>Role</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>
              {filteredUsers.map(u => {
                const isOnline = u.status_aktif === true || u.status_aktif === 1;
                return <tr key={u.id}>
                  <td><div className="users-person"><span className={`users-avatar ${String(u.role).toLowerCase()}`}>{(u.nama_lengkap || "U").trim().charAt(0).toUpperCase()}</span><div><strong>{u.nama_lengkap}</strong><small>{u.role === "Admin" ? "Administrator sistem" : u.role === "Owner" ? "Pemilik mall" : "Petugas operasional"}</small></div></div></td>
                  <td><span className="users-username">@{u.nama_pengguna}</span></td>
                  <td><span className={`users-role ${String(u.role).toLowerCase()}`}>{u.role}</span></td>
                  <td><span className={`users-status ${isOnline ? "online" : "offline"}`}><i />{isOnline ? "Online" : "Offline"}</span></td>
                  <td>{u.role === "Petugas" ? <div className="table-actions"><button className="icon-btn" title="Edit Petugas" onClick={() => editUser(u)}><Pencil size={16}/></button><button className="icon-btn danger" title="Hapus Petugas" onClick={() => deleteUser(u)}><Trash2 size={16}/></button></div> : <span className="users-protected">Akun terlindungi</span>}</td>
                </tr>;
              })}
              {filteredUsers.length === 0 && <tr><td colSpan="5"><div className="users-empty"><Users size={28}/><strong>Pengguna tidak ditemukan</strong><span>Coba kata kunci pencarian yang berbeda.</span></div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {open && <div className="modal-backdrop">
        <form className="modal users-modal" onSubmit={save}>
          <div className="modal-head"><div><span className="users-eyebrow">AKUN PETUGAS</span><h3>{editing ? "Edit Data Petugas" : "Tambah Petugas Baru"}</h3></div><button type="button" className="icon-btn" onClick={closeModal}><X/></button></div>
          <p className="users-modal-desc">Masukkan informasi akun yang akan digunakan petugas untuk login.</p>
          <label>Nama Lengkap</label><input value={form.nama_lengkap} onChange={e => setForm({ ...form, nama_lengkap: e.target.value })} placeholder="Contoh: Andi Pratama" required />
          <label>Username</label><input value={form.nama_pengguna} onChange={e => setForm({ ...form, nama_pengguna: e.target.value })} placeholder="Masukkan username" required />
          <label>Password {editing && <span className="form-hint">(kosongkan jika tidak diubah)</span>}</label><input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder={editing ? "Password baru (opsional)" : "Buat password petugas"} required={!editing} />
          <div className="modal-actions"><button type="button" className="btn btn-light" onClick={closeModal}>Batal</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Buat Akun"}</button></div>
        </form>
      </div>}
    </div>
  );
}
