
import React, { useState } from "react";
import {
  Plus, Pencil, Trash2, X, MapPin,
  CarFront, ParkingSquare, CheckCircle2, Layers3, RefreshCw
} from "lucide-react";

const empty = {
  nama_area: "",
  kapasitas: "",
  terisi: 0
};

export default function AreaParkirPage({ data, actions }) {
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const areas = data.areas || [];

  const totalArea = areas.length;
  const totalKapasitas = areas.reduce(
    (sum, a) => sum + Number(a.kapasitas || 0), 0
  );
  const totalTerisi = areas.reduce(
    (sum, a) => sum + Number(a.terisi || 0), 0
  );
  const totalTersedia = Math.max(0, totalKapasitas - totalTerisi);

  const stats = [
    {
      title: "Total Area",
      value: totalArea,
      icon: Layers3,
      color: "#2563eb",
      bg: "#eff6ff",
      border: "#bfdbfe"
    },
    {
      title: "Total Kapasitas",
      value: totalKapasitas,
      icon: ParkingSquare,
      color: "#7c3aed",
      bg: "#f5f3ff",
      border: "#ddd6fe"
    },
    {
      title: "Slot Terisi",
      value: totalTerisi,
      icon: CarFront,
      color: "#ea580c",
      bg: "#fff7ed",
      border: "#fed7aa"
    },
    {
      title: "Slot Tersedia",
      value: totalTersedia,
      icon: CheckCircle2,
      color: "#16a34a",
      bg: "#f0fdf4",
      border: "#bbf7d0"
    }
  ];

  const save = async (e) => {
    e.preventDefault();
    if (saving) return;

    const capacity = Number(form.kapasitas);

    if (!form.nama_area.trim()) {
      alert("Nama area wajib diisi.");
      return;
    }

    if (!Number.isInteger(capacity) || capacity < 1) {
      alert("Kapasitas parkir minimal 1 slot.");
      return;
    }

    // Jumlah terisi mengikuti data area yang sedang tersimpan.
    // Tidak mengambil nilai dari input form.
    const currentArea = editing
      ? areas.find(a => a.id === editing)
      : null;

    const filled = currentArea
      ? Number(currentArea.terisi || 0)
      : 0;

    if (capacity < filled) {
      alert(
        `Kapasitas tidak boleh kurang dari jumlah kendaraan yang sedang parkir (${filled} kendaraan).`
      );
      return;
    }

    const item = {
      nama_area: form.nama_area.trim(),
      kapasitas: capacity,
      terisi: filled,
      status: filled >= capacity ? "Penuh" : "Tersedia"
    };

    try {
      setSaving(true);
      if (editing) {
        await actions.updateArea(editing, item);
      } else {
        await actions.createArea(item);
      }

      setOpen(false);
      setForm(empty);
      setEditing(null);
    } catch (error) {
      alert(error.message || "Gagal menyimpan area parkir ke database.");
    } finally {
      setSaving(false);
    }
  };

  const edit = (a) => {
    setForm({
      nama_area: a.nama_area,
      kapasitas: a.kapasitas,
      terisi: Number(a.terisi || 0)
    });
    setEditing(a.id);
    setOpen(true);
  };

  const remove = (a) => {
    const activeTransaction = (data.transactions || []).some(
      t => t.id_area === a.id && t.status === "Masuk"
    );

    if (activeTransaction) {
      alert(
        "Area tidak dapat dihapus karena masih terdapat kendaraan yang parkir di area ini."
      );
      return;
    }

    if (confirm(`Yakin ingin menghapus ${a.nama_area}?`)) {
      actions.deleteArea(a.id_area || a.id)
        .catch(error => alert(error.message || "Gagal menghapus area parkir."));
    }
  };

  return (
    <div className="area-final">

      {/* HEADER */}
      <div className="page-heading page-heading-row area-final-heading">
        <div>
          <div className="area-final-label">
            <MapPin size={15} />
            MANAJEMEN PARKIR
          </div>
          <h1>Area Parkir</h1>
          <p>Kelola kapasitas dan ketersediaan tempat parkir.</p>
        </div>

        <div className="button-row">
          <button className="btn btn-light" onClick={() => actions.refreshParkingData().catch(error => alert(error.message || "Gagal memuat area parkir."))}>
            <RefreshCw size={16} /> Refresh
          </button>
          <button
            className="btn btn-primary area-final-add"
            onClick={() => {
              setForm(empty);
              setEditing(null);
              setOpen(true);
            }}
          >
            <Plus size={18} />
            Tambah Area
          </button>
        </div>
      </div>

      {/* STATISTIK CARD */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
        gap: "18px",
        width: "100%",
        margin: "10px 0 22px",
      }}>
        {stats.map((s, i) => {
          const Icon = s.icon;

          return (
            <div key={i} style={{
              position: "relative",
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              gap: "15px",
              minWidth: 0,
              minHeight: "125px",
              padding: "20px",
              boxSizing: "border-box",
              background: "#ffffff",
              border: `1px solid ${s.border}`,
              borderRadius: "14px",
              boxShadow: "0 4px 14px rgba(27,55,87,0.07)",
              overflow: "hidden"
            }}>
              <div style={{
                width: "52px",
                height: "52px",
                minWidth: "52px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "13px",
                background: s.bg,
                color: s.color
              }}>
                <Icon size={25} strokeWidth={2.2}/>
              </div>

              <div style={{ minWidth: 0 }}>
                <p style={{
                  margin: "0 0 7px",
                  color: "#64748b",
                  fontSize: "13px",
                  fontWeight: 600
                }}>
                  {s.title}
                </p>

                <h2 style={{
                  margin: "0 0 6px",
                  color: "#193653",
                  fontSize: "27px",
                  fontWeight: 800,
                  lineHeight: 1.2
                }}>
                  {s.value.toLocaleString("id-ID")}
                </h2>

                <span style={{
                  color: "#94a3b8",
                  fontSize: "11px"
                }}>
                  Data area parkir
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* DAFTAR AREA */}
      <div className="content-card area-final-table-card">
        <div className="area-final-table-heading">
          <div>
            <h3>Daftar Area Parkir</h3>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nama Area</th>
                <th>Kapasitas</th>
                <th>Terisi</th>
                <th>Ketersediaan</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {areas.map(a => {
                const capacity = Number(a.kapasitas || 0);
                const filled = Number(a.terisi || 0);
                const available = Math.max(0, capacity - filled);
                const percent = capacity > 0
                  ? Math.min(100, (filled / capacity) * 100)
                  : 0;
                const full = capacity > 0 && filled >= capacity;

                return (
                  <tr key={a.id}>
                    <td>
                      <div className="area-final-name">
                        <div className="area-final-name-icon">
                          <ParkingSquare size={19} />
                        </div>
                        <strong>{a.nama_area}</strong>
                      </div>
                    </td>

                    <td>
                      <span className="area-final-number">
                        {capacity} Slot
                      </span>
                    </td>

                    <td>
                      <span className="area-final-number">
                        {filled} Kendaraan
                      </span>
                    </td>

                    <td>
                      <div className="area-final-availability">
                        <div className="area-final-progress-text">
                          <span>{available} slot kosong</span>
                          <b>{Math.round(percent)}%</b>
                        </div>

                        <div className="area-final-progress">
                          <div
                            className={full ? "full" : ""}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className={`pill ${full ? "pill-red" : "pill-green"}`}>
                        {full ? "Penuh" : "Tersedia"}
                      </span>
                    </td>

                    <td>
                      <div className="table-actions">
                        <button
                          className="icon-btn"
                          title="Edit Area"
                          onClick={() => edit(a)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          className="icon-btn danger"
                          title="Hapus Area"
                          onClick={() => remove(a)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {areas.length === 0 && (
                <tr>
                  <td colSpan="6">
                    <div className="area-final-empty">
                      <ParkingSquare size={42} />
                      <strong>Belum Ada Area Parkir</strong>
                      <span>Tambahkan area parkir untuk mulai mengelola kapasitas.</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL */}
      {open && (
        <div className="modal-backdrop">
          <form className="modal area-final-modal" onSubmit={save}>
            <div className="modal-head">
              <div>
                <span className="area-final-modal-label">
                  MANAJEMEN AREA PARKIR
                </span>
                <h3>{editing ? "Edit Area Parkir" : "Tambah Area Parkir"}</h3>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={() => {
                  setOpen(false);
                  setEditing(null);
                  setForm(empty);
                }}
              >
                <X size={20} />
              </button>
            </div>

            <p className="area-final-modal-desc">
              Lengkapi informasi area parkir berikut.
            </p>

            <label>Nama Area</label>
            <input
              placeholder="Contoh: Area A (Mobil)"
              value={form.nama_area}
              onChange={e => setForm({
                ...form,
                nama_area: e.target.value
              })}
              required
            />

            <label>Kapasitas Parkir</label>
            <input
              type="number"
              min="1"
              placeholder="Masukkan kapasitas parkir"
              value={form.kapasitas}
              onChange={e => setForm({
                ...form,
                kapasitas: e.target.value
              })}
              required
            />

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-light"
                onClick={() => {
                  setOpen(false);
                  setEditing(null);
                  setForm(empty);
                }}
              >
                Batal
              </button>

              <button className="btn btn-primary" disabled={saving}>
                {saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Simpan Area"}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
