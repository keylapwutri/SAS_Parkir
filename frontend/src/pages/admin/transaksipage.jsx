
import React from "react";
import { Download, Printer } from "lucide-react";

export default function TransaksiPage({ data, actions }) {
  const exportCSV = () => {
    const rows = [
      [
        "Nomor Polisi",
        "Area",
        "Masuk",
        "Keluar",
        "Durasi",
        "Tarif Total",
        "Pembayaran",
        "Status"
      ],
      ...data.transactions.map(t => [
        t.nomor_polisi,
        t.nama_area,
        t.waktu_masuk,
        t.waktu_keluar || "",
        t.durasi || "",
        t.tarif_total || 0,
        t.metode_pembayaran || "",
        t.status
      ])
    ];

    const csv = rows
      .map(r =>
        r.map(x => `"${String(x).replaceAll('"', '""')}"`).join(",")
      )
      .join("\n");

    const url = URL.createObjectURL(
      new Blob(["\ufeff" + csv], {
        type: "text/csv;charset=utf-8"
      })
    );

    const a = document.createElement("a");
    a.href = url;
    a.download = "log-transaksi-pk-mall.csv";
    a.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="page-heading page-heading-row">
        <div>
          <h1>Log Transaksi</h1>
          <p>Riwayat kendaraan masuk dan keluar dari area parkir.</p>
        </div>

        <div className="button-row">
          <button
            className="btn btn-light"
            onClick={() => window.print()}
          >
            <Printer size={17} /> Cetak
          </button>

          <button
            className="btn btn-primary"
            onClick={exportCSV}
          >
            <Download size={17} /> Export CSV
          </button>
        </div>
      </div>

      <div className="content-card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nomor Polisi</th>
                <th>Area</th>
                <th>Waktu Masuk</th>
                <th>Waktu Keluar</th>
                <th>Durasi</th>
                <th>Total Tarif</th>
                <th>Pembayaran</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {data.transactions.map(t => (
                <tr key={t.id_parkir}>
                  <td>{t.nomor_polisi}</td>
                  <td>{t.nama_area}</td>
                  <td>{t.waktu_masuk}</td>
                  <td>{t.waktu_keluar || "-"}</td>
                  <td>{t.durasi || "-"}</td>
                  <td>{actions.money(t.tarif_total)}</td>
                  <td>{t.metode_pembayaran || "-"}</td>
                  <td>
                    <span
                      className={`pill ${
                        t.status === "Selesai"
                          ? "pill-green"
                          : "pill-blue"
                      }`}
                    >
                      {t.status}
                    </span>
                  </td>
                </tr>
              ))}

              {!data.transactions.length && (
                <tr>
                  <td colSpan="8" className="empty">
                    Belum ada transaksi parkir.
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
