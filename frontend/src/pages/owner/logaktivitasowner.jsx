
import React, { useMemo, useState } from "react";
import { Printer, RefreshCw, Filter, X } from "lucide-react";

export default function LogAktivitasOwner({ data, actions }) {
  const logs = data.logs || [];

  const today = new Date();
  const tanggalHariIni = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
  ].join("-");

  const [tanggalAwal, setTanggalAwal] = useState("");
  const [tanggalAkhir, setTanggalAkhir] = useState("");

  // Filter berdasarkan rentang tanggal
  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      if (!tanggalAwal && !tanggalAkhir) return true;
      if (!l.waktu_aktivitas) return false;

      const tanggalLog = new Date(l.waktu_aktivitas);

      if (isNaN(tanggalLog.getTime())) return false;

      const tahun = tanggalLog.getFullYear();
      const bulan = String(tanggalLog.getMonth() + 1).padStart(2, "0");
      const hari = String(tanggalLog.getDate()).padStart(2, "0");

      const tanggal = `${tahun}-${bulan}-${hari}`;

      if (tanggalAwal && tanggal < tanggalAwal) return false;
      if (tanggalAkhir && tanggal > tanggalAkhir) return false;

      return true;
    });
  }, [logs, tanggalAwal, tanggalAkhir]);

  // Reset filter
  const resetFilter = () => {
    setTanggalAwal("");
    setTanggalAkhir("");
  };

  return (
    <div>
      {/* Header Halaman */}
      <div className="page-heading page-heading-row">
        <div>
          <h1>Log Aktivitas Pengguna</h1>
          <p>Riwayat aktivitas yang dicatat oleh backend ParkirPK.</p>
        </div>

        <div className="button-row no-print">
          <button
            className="btn btn-light"
            onClick={() =>
              actions.refreshUsersAndLogs().catch(error =>
                alert(error.message || "Gagal memuat log aktivitas.")
              )
            }
          >
            <RefreshCw size={16} /> Refresh
          </button>

          <button
            className="btn btn-light"
            onClick={() => window.print()}
          >
            <Printer size={17} /> Cetak Log
          </button>
        </div>
      </div>

      {/* Filter Waktu */}
      <div
        className="content-card no-print"
        style={{
          marginBottom: 18,
          padding: 20,
          borderRadius: 12
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 18
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: "#eaf1fb",
                color: "#24558a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <Filter size={19} />
            </div>

            <div>
              <h3 style={{ margin: 0, fontSize: 16, color: "#142d4e" }}>
                Filter Waktu
              </h3>
              <p style={{ margin: "4px 0 0", fontSize: 12, color: "#718096" }}>
                Pilih periode aktivitas yang ingin ditampilkan
              </p>
            </div>
          </div>

          <button
            className="btn btn-light"
            onClick={resetFilter}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 13
            }}
          >
            <X size={15} /> Reset Filter
          </button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 16
          }}
        >
          <div>
            <label
              style={{
                display: "block",
                fontSize: 13,
                fontWeight: 600,
                color: "#334155",
                marginBottom: 8
              }}
            >
              Dari Tanggal
            </label>

            <input
              type="date"
              value={tanggalAwal}
              max={tanggalAkhir || tanggalHariIni}
              onChange={(e) => setTanggalAwal(e.target.value)}
              style={{
                width: "100%",
                height: 43,
                padding: "0 12px",
                border: "1px solid #dbe2ea",
                borderRadius: 8,
                background: "#fff",
                color: "#334155",
                fontSize: 13,
                boxSizing: "border-box",
                outlineColor: "#24558a"
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: "block",
                fontSize: 13,
                fontWeight: 600,
                color: "#334155",
                marginBottom: 8
              }}
            >
              Sampai Tanggal
            </label>

            <input
              type="date"
              value={tanggalAkhir}
              min={tanggalAwal || undefined}
              max={tanggalHariIni}
              onChange={(e) => setTanggalAkhir(e.target.value)}
              style={{
                width: "100%",
                height: 43,
                padding: "0 12px",
                border: "1px solid #dbe2ea",
                borderRadius: 8,
                background: "#fff",
                color: "#334155",
                fontSize: 13,
                boxSizing: "border-box",
                outlineColor: "#24558a"
              }}
            />
          </div>
        </div>

        <div
          style={{
            marginTop: 16,
            paddingTop: 13,
            borderTop: "1px solid #edf0f4",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 8
          }}
        >
          <span style={{ fontSize: 12, color: "#718096" }}>
            Total aktivitas ditemukan
          </span>

          <span
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: "#24558a",
              background: "#eaf1fb",
              padding: "6px 12px",
              borderRadius: 20
            }}
          >
            {filteredLogs.length} Aktivitas
          </span>
        </div>
      </div>

      {/* Area Cetak */}
      <div className="print-area">
        <div style={{ marginBottom: 16, textAlign: "center" }}>
          <h2 style={{ margin: 0, color: "#142d4e" }}>
            Log Aktivitas Parkir PK Mall Kagayaki Walk
          </h2>
        </div>

        <div className="content-card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID Log</th>
                  <th>Nama Pengguna</th>
                  <th>Username</th>
                  <th>Role</th>
                  <th>Aktivitas</th>
                  <th>Waktu</th>
                </tr>
              </thead>

              <tbody>
                {filteredLogs.map((l) => (
                  <tr key={l.id_log || l.id}>
                    <td>{l.id_log || l.id}</td>
                    <td>{l.nama_lengkap || "-"}</td>
                    <td>{l.nama_pengguna || "-"}</td>
                    <td>{l.role || "-"}</td>
                    <td>{l.aktivitas}</td>
                    <td>{l.waktu_aktivitas || "-"}</td>
                  </tr>
                ))}

                {!filteredLogs.length && (
                  <tr>
                    <td colSpan="6" className="empty">
                      {logs.length
                        ? "Tidak ada aktivitas pada periode tanggal tersebut."
                        : "Belum ada aktivitas tercatat."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
