
import React, { useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Clock,
  Wallet,
  Save,
  Bike,
  CarFront,
  Truck,
  CircleDollarSign
} from "lucide-react";

const tarifDefault = [
  {
    id: "tp_motor",
    jenis_kendaraan: "Motor",
    biaya_tarif: 3000,
    maksimal_harian: 15000
  },
  {
    id: "tp_mobil",
    jenis_kendaraan: "Mobil",
    biaya_tarif: 5000,
    maksimal_harian: 25000
  },
  {
    id: "tp_lainnya",
    jenis_kendaraan: "Lainnya",
    biaya_tarif: 7000,
    maksimal_harian: 30000
  }
];

const empty = {
  jenis_kendaraan: "",
  biaya_tarif: "",
  maksimal_harian: ""
};

export default function TarifPage({ data, actions, user }) {
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");

  const storedTariffs = Array.isArray(data?.tariffs)
    ? data.tariffs
    : [];

  const tariffs = [
    ...tarifDefault.map(defaultItem => {
      const existing = storedTariffs.find(
        t => t.jenis_kendaraan === defaultItem.jenis_kendaraan
      );

      return {
        ...defaultItem,
        ...(existing || {}),
        id: existing?.id || defaultItem.id,
        biaya_tarif:
          Number(existing?.biaya_tarif) > 0
            ? Number(existing.biaya_tarif)
            : defaultItem.biaya_tarif,
        maksimal_harian:
          Number(existing?.maksimal_harian) > 0
            ? Number(existing.maksimal_harian)
            : defaultItem.maksimal_harian
      };
    }),

    ...storedTariffs
      .filter(t =>
        !tarifDefault.some(
          d => d.jenis_kendaraan === t.jenis_kendaraan
        )
      )
      .map(t => ({
        ...t,
        id: t.id || `tp_${Date.now()}_${t.jenis_kendaraan}`,
        biaya_tarif: Number(t.biaya_tarif || 0),
        maksimal_harian: Number(t.maksimal_harian || 0)
      }))
  ];

  const formatRupiah = value =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(Number(value || 0));

  const getIcon = jenis => {
    const value = jenis.toLowerCase();

    if (value.includes("motor")) return Bike;
    if (value.includes("mobil")) return CarFront;

    return Truck;
  };

  const getColor = index => {
    const colors = [
      {
        color: "#2563eb",
        bg: "#eff6ff",
        border: "#bfdbfe"
      },
      {
        color: "#7c3aed",
        bg: "#f5f3ff",
        border: "#ddd6fe"
      },
      {
        color: "#ea580c",
        bg: "#fff7ed",
        border: "#fed7aa"
      },
      {
        color: "#16a34a",
        bg: "#f0fdf4",
        border: "#bbf7d0"
      }
    ];

    return colors[index % colors.length];
  };

  const openAdd = () => {
    setForm(empty);
    setEditing(null);
    setError("");
    setOpen(true);
  };

  const edit = tarif => {
    setForm({
      jenis_kendaraan: tarif.jenis_kendaraan,
      biaya_tarif: tarif.biaya_tarif,
      maksimal_harian: tarif.maksimal_harian
    });

    setEditing(tarif.id);
    setError("");
    setOpen(true);
  };

  const closeModal = () => {
    setOpen(false);
    setForm(empty);
    setEditing(null);
    setError("");
  };

  const save = e => {
    e.preventDefault();

    const jenis = form.jenis_kendaraan.trim();
    const biaya = Number(form.biaya_tarif);
    const maksimal = Number(form.maksimal_harian);

    if (!jenis) {
      setError("Jenis kendaraan wajib diisi.");
      return;
    }

    if (!Number.isFinite(biaya) || biaya <= 0) {
      setError("Tarif per jam harus lebih dari Rp0.");
      return;
    }

    if (!Number.isFinite(maksimal) || maksimal <= 0) {
      setError("Maksimal tarif harian harus lebih dari Rp0.");
      return;
    }

    if (maksimal < biaya) {
      setError(
        "Maksimal tarif harian tidak boleh lebih kecil dari tarif per jam."
      );
      return;
    }

    const duplicate = tariffs.some(
      t =>
        t.jenis_kendaraan.toLowerCase() === jenis.toLowerCase() &&
        t.id !== editing
    );

    if (duplicate) {
      setError("Jenis kendaraan tersebut sudah tersedia.");
      return;
    }

    const item = {
      id: editing || `tp_${Date.now()}`,
      jenis_kendaraan: jenis,
      biaya_tarif: biaya,
      maksimal_harian: maksimal
    };

    const updatedTariffs = editing
      ? tariffs.map(t => t.id === editing ? item : t)
      : [...tariffs, item];

    actions.setTariffs(updatedTariffs);

    actions.addLog(
      user?.id || "admin",
      `${editing ? "Mengubah" : "Menambahkan"} tarif ${jenis}: ${formatRupiah(biaya)}/jam`
    );

    closeModal();
  };

  const remove = tarif => {
    if (
      confirm(
        `Yakin ingin menghapus tarif ${tarif.jenis_kendaraan}?`
      )
    ) {
      const updatedTariffs = tariffs.filter(
        t => t.id !== tarif.id
      );

      actions.setTariffs(updatedTariffs);

      actions.addLog(
        user?.id || "admin",
        `Menghapus tarif ${tarif.jenis_kendaraan}`
      );
    }
  };

  return (
    <div style={{
      display: "flex",
      flexDirection: "column",
      gap: "23px",
      width: "100%",
      minWidth: 0
    }}>

      {/* HEADER */}
      <div className="page-heading page-heading-row">
        <div>
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "7px",
            color: "#47749f",
            fontSize: "12px",
            fontWeight: 800,
            letterSpacing: ".7px",
            marginBottom: "7px"
          }}>
            <CircleDollarSign size={15} />
            PENGELOLAAN TARIF
          </div>

          <h1>Data Tarif</h1>

          <p>
            Kelola biaya parkir berdasarkan jenis kendaraan.
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={openAdd}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            padding: "12px 19px",
            borderRadius: "9px",
            fontWeight: 700,
            whiteSpace: "nowrap"
          }}
        >
          <Plus size={18} />
          Tambah Tarif
        </button>
      </div>

      {/* CARD TARIF */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
        gap: "18px",
        width: "100%",
        marginBottom: "2px"
      }}>
        {tariffs.map((t, index) => {
          const Icon = getIcon(t.jenis_kendaraan);
          const color = getColor(index);

          return (
            <div
              key={t.id}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "17px",
                padding: "22px",
                minWidth: 0,
                boxSizing: "border-box",
                background: "#ffffff",
                border: `1px solid ${color.border}`,
                borderRadius: "14px",
                boxShadow: "0 4px 15px rgba(27,55,87,0.07)"
              }}
            >
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}>
                <div style={{
                  width: "50px",
                  height: "50px",
                  minWidth: "50px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: color.bg,
                  color: color.color,
                  borderRadius: "12px"
                }}>
                  <Icon size={25} strokeWidth={2.2} />
                </div>

                <span style={{
                  padding: "7px 13px",
                  borderRadius: "20px",
                  background: color.bg,
                  color: color.color,
                  border: `1px solid ${color.border}`,
                  fontSize: "12px",
                  fontWeight: 700
                }}>
                  {t.jenis_kendaraan}
                </span>
              </div>

              <div>
                <p style={{
                  margin: "0 0 7px",
                  color: "#8492a6",
                  fontSize: "12px",
                  fontWeight: 600
                }}>
                  Tarif Per Jam
                </p>

                <h2 style={{
                  margin: 0,
                  color: "#193653",
                  fontSize: "25px",
                  fontWeight: 800
                }}>
                  {formatRupiah(t.biaya_tarif)}
                </h2>
              </div>

              <div style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                paddingTop: "14px",
                borderTop: "1px solid #edf1f6",
                color: "#64748b",
                fontSize: "12px"
              }}>
                <Clock size={16} color={color.color} />
                Maksimal {formatRupiah(t.maksimal_harian)}/hari
              </div>
            </div>
          );
        })}
      </div>

      {/* TABEL TARIF */}
      <div className="content-card" style={{
        background: "#ffffff",
        border: "1px solid #e7edf4",
        borderRadius: "14px",
        overflow: "hidden",
        boxShadow: "0 4px 15px rgba(27,55,87,0.045)"
      }}>
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          padding: "21px 23px",
          borderBottom: "1px solid #edf1f6"
        }}>
          <div>
            <h3 style={{
              color: "#193653",
              fontSize: "16px",
              fontWeight: 800,
              margin: "0 0 6px"
            }}>
              Daftar Tarif Parkir
            </h3>

            <p style={{
              color: "#8492a6",
              fontSize: "12px",
              margin: 0
            }}>
              Informasi biaya parkir untuk setiap jenis kendaraan.
            </p>
          </div>

          <span style={{
            display: "flex",
            alignItems: "center",
            gap: "7px",
            padding: "8px 12px",
            color: "#24558b",
            background: "#edf5ff",
            borderRadius: "8px",
            fontSize: "12px",
            fontWeight: 800,
            whiteSpace: "nowrap"
          }}>
            <Wallet size={15} />
            {tariffs.length} Jenis Tarif
          </span>
        </div>

        <div className="table-wrap">
          <table style={{
            width: "100%",
            borderCollapse: "collapse"
          }}>
            <thead>
              <tr>
                <th>Jenis Kendaraan</th>
                <th>Tarif Per Jam</th>
                <th>Maksimal Per Hari</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {tariffs.map((t, index) => {
                const Icon = getIcon(t.jenis_kendaraan);
                const color = getColor(index);

                return (
                  <tr key={t.id}>
                    <td>
                      <div style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px"
                      }}>
                        <div style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          width: "36px",
                          height: "36px",
                          minWidth: "36px",
                          flexShrink: 0,
                          color: color.color,
                          background: color.bg,
                          borderRadius: "9px"
                        }}>
                          <Icon size={19} />
                        </div>

                        <strong style={{
                          color: "#263e5a",
                          fontSize: "12px"
                        }}>
                          {t.jenis_kendaraan}
                        </strong>
                      </div>
                    </td>

                    <td>
                      <strong style={{
                        color: "#24558b"
                      }}>
                        {formatRupiah(t.biaya_tarif)}
                      </strong>
                    </td>

                    <td>
                      {formatRupiah(t.maksimal_harian)}
                    </td>

                    <td>
                      <div className="table-actions">
                        <button
                          className="icon-btn"
                          title="Edit Tarif"
                          onClick={() => edit(t)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          className="icon-btn danger"
                          title="Hapus Tarif"
                          onClick={() => remove(t)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {tariffs.length === 0 && (
                <tr>
                  <td colSpan="4" style={{
                    textAlign: "center",
                    padding: "45px"
                  }}>
                    <Wallet size={38} color="#94a3b8" />

                    <p style={{
                      color: "#334155",
                      fontWeight: 700
                    }}>
                      Belum Ada Data Tarif
                    </p>

                    <span style={{
                      color: "#94a3b8",
                      fontSize: "12px"
                    }}>
                      Tambahkan tarif kendaraan terlebih dahulu.
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TAMBAH / EDIT */}
      {open && (
        <div className="modal-backdrop">
          <form
            className="modal"
            onSubmit={save}
            style={{
              width: "min(460px, calc(100% - 30px))",
              padding: "25px",
              borderRadius: "15px",
              background: "#ffffff"
            }}
          >
            <div className="modal-head">
              <div>
                <span style={{
                  color: "#3478c5",
                  fontSize: "10px",
                  fontWeight: 800,
                  letterSpacing: "1px"
                }}>
                  PENGELOLAAN TARIF
                </span>

                <h3 style={{
                  color: "#193653",
                  fontSize: "19px",
                  fontWeight: 800,
                  margin: "6px 0 0"
                }}>
                  {editing ? "Edit Tarif Kendaraan" : "Tambah Tarif Kendaraan"}
                </h3>
              </div>

              <button
                type="button"
                className="icon-btn"
                onClick={closeModal}
              >
                <X size={19} />
              </button>
            </div>

            <p style={{
              margin: "12px 0 20px",
              color: "#8492a6",
              fontSize: "12px"
            }}>
              Masukkan informasi biaya parkir kendaraan.
            </p>

            <label>Jenis Kendaraan</label>

            <input
              type="text"
              placeholder="Contoh: Motor, Mobil, Bus"
              value={form.jenis_kendaraan}
              onChange={e =>
                setForm({
                  ...form,
                  jenis_kendaraan: e.target.value
                })
              }
              required
            />

            <label>Tarif Per Jam (Rp)</label>

            <input
              type="number"
              min="1"
              step="500"
              placeholder="Masukkan tarif per jam"
              value={form.biaya_tarif}
              onChange={e =>
                setForm({
                  ...form,
                  biaya_tarif: e.target.value
                })
              }
              required
            />

            <label>Maksimal Tarif Per Hari (Rp)</label>

            <input
              type="number"
              min="1"
              step="500"
              placeholder="Masukkan maksimal tarif harian"
              value={form.maksimal_harian}
              onChange={e =>
                setForm({
                  ...form,
                  maksimal_harian: e.target.value
                })
              }
              required
            />

            {error && (
              <p style={{
                padding: "10px 12px",
                color: "#dc2626",
                background: "#fef2f2",
                borderRadius: "7px",
                fontSize: "12px"
              }}>
                {error}
              </p>
            )}

            {/* PREVIEW TARIF */}
            <div style={{
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              marginTop: "18px",
              padding: "15px",
              background: "#f1f6fc",
              border: "1px solid #e1ebf6",
              borderRadius: "10px"
            }}>
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                color: "#64748b",
                fontSize: "11px"
              }}>
                <Clock size={16} color="#3478c5" />
                Tarif per jam

                <strong style={{
                  marginLeft: "auto",
                  color: "#193653"
                }}>
                  {formatRupiah(form.biaya_tarif)}
                </strong>
              </div>

              <div style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                color: "#64748b",
                fontSize: "11px"
              }}>
                <Wallet size={16} color="#3478c5" />
                Maksimal per hari

                <strong style={{
                  marginLeft: "auto",
                  color: "#193653"
                }}>
                  {formatRupiah(form.maksimal_harian)}
                </strong>
              </div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-light"
                onClick={closeModal}
              >
                Batal
              </button>

              <button
                type="submit"
                className="btn btn-primary"
              >
                <Save size={16} />
                {editing ? "Simpan Perubahan" : "Simpan Tarif"}
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
