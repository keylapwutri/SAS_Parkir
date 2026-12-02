
import React, { useState } from "react";
import { Plus, Trash2, Pencil, X } from "lucide-react";

export default function KendaraanPage({ data, actions }) {
  const [plat, setPlat] = useState("");
  const [jenis, setJenis] = useState("Motor");
  const [editing, setEditing] = useState(null);

  const add = e => {
    e.preventDefault();

    const normalized = plat.trim().toUpperCase();

    const duplicate = data.vehicles.some(
      v =>
        v.nomor_polisi === normalized &&
        v.id !== editing
    );

    if (duplicate) {
      alert("Nomor polisi sudah terdaftar.");
      return;
    }

    if (editing) {
      actions.setVehicles(
        data.vehicles.map(v =>
          v.id === editing
            ? {
                ...v,
                nomor_polisi: normalized,
                jenis_kendaraan: jenis
              }
            : v
        )
      );

      actions.addLog(
        "admin",
        `Mengubah data kendaraan ${normalized}`
      );

      setEditing(null);
    } else {
      const item = {
        id: `KN${Date.now().toString().slice(-6)}`,
        nomor_polisi: normalized,
        jenis_kendaraan: jenis
      };

      actions.setVehicles([...data.vehicles, item]);

      actions.addLog(
        "admin",
        `Menambahkan kendaraan ${normalized}`
      );
    }

    setPlat("");
    setJenis("Motor");
  };

  const edit = v => {
    setEditing(v.id);
    setPlat(v.nomor_polisi);
    setJenis(v.jenis_kendaraan);
  };

  const cancelEdit = () => {
    setEditing(null);
    setPlat("");
    setJenis("Motor");
  };

  const remove = v => {
    if (confirm(`Hapus kendaraan ${v.nomor_polisi}?`)) {
      actions.setVehicles(
        data.vehicles.filter(x => x.id !== v.id)
      );

      actions.addLog(
        "admin",
        `Menghapus kendaraan ${v.nomor_polisi}`
      );

      if (editing === v.id) {
        cancelEdit();
      }
    }
  };

  return (
    <div>
      <div className="page-heading">
        <h1>Data Kendaraan</h1>
        <p>Kelola data kendaraan yang tercatat dalam sistem.</p>
      </div>

      <div className="content-card">
        <h3>{editing ? "Edit Kendaraan" : "Tambah Kendaraan"}</h3>

        <form className="inline-form" onSubmit={add}>
          <div>
            <label>Nomor Polisi</label>
            <input
              placeholder="B 1234 ABC"
              value={plat}
              onChange={e => setPlat(e.target.value)}
              required
            />
          </div>

          <div>
            <label>Jenis Kendaraan</label>
            <select
              value={jenis}
              onChange={e => setJenis(e.target.value)}
            >
              <option>Motor</option>
              <option>Mobil</option>
              <option>Lainnya</option>
            </select>
          </div>

          <button className="btn btn-primary">
            {editing ? (
              <>
                <Pencil size={17} /> Simpan Perubahan
              </>
            ) : (
              <>
                <Plus size={17} /> Tambah
              </>
            )}
          </button>

          {editing && (
            <button
              type="button"
              className="btn btn-light"
              onClick={cancelEdit}
            >
              <X size={17} /> Batal
            </button>
          )}
        </form>
      </div>

      <div className="content-card">
        <h3>Daftar Kendaraan</h3>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nomor Polisi</th>
                <th>Jenis Kendaraan</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {data.vehicles.map(v => (
                <tr key={v.id}>
                  <td>{v.nomor_polisi}</td>
                  <td>{v.jenis_kendaraan}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="icon-btn"
                        title="Edit Kendaraan"
                        onClick={() => edit(v)}
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        className="icon-btn danger"
                        title="Hapus Kendaraan"
                        onClick={() => remove(v)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {data.vehicles.length === 0 && (
                <tr>
                  <td colSpan="3" style={{ textAlign: "center" }}>
                    Belum ada data kendaraan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
