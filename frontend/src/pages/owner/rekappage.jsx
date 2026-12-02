import React, {
  useMemo,
  useState
} from "react";

import {
  Download,
  Printer
} from "lucide-react";

export default function RekapPage({ data, actions }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const rows = useMemo(() => {
    return data.transactions.filter((t) => {
      return (
        t.status === "Selesai" &&
        (!from || t.tanggal.slice(0, 10) >= from) &&
        (!to || t.tanggal.slice(0, 10) <= to)
      );
    });
  }, [data.transactions, from, to]);

  const total = rows.reduce(
    (s, t) => s + Number(t.tarif_total || 0),
    0
  );

  const exportCSV = () => {
    const body = [
      [
        "ID Parkir",
        "Nomor Polisi",
        "Area",
        "Waktu Masuk",
        "Waktu Keluar",
        "Durasi",
        "Tarif Total",
        "Metode Pembayaran"
      ],

      ...rows.map((t) => [
        t.id_parkir,
        t.nomor_polisi,
        t.nama_area,
        t.waktu_masuk,
        t.waktu_keluar,
        t.durasi,
        t.tarif_total,
        t.metode_pembayaran
      ])
    ];

    const csv = body
      .map((r) =>
        r
          .map(
            (v) =>
              `"${String(v ?? "").replaceAll('"', '""')}"`
          )
          .join(",")
      )
      .join("\n");

    const url = URL.createObjectURL(
      new Blob(
        ["\ufeff" + csv],
        {
          type: "text/csv;charset=utf-8"
        }
      )
    );

    const a = document.createElement("a");

    a.href = url;
    a.download = "rekap-transaksi-pk-mall.csv";
    a.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="page-heading page-heading-row">
        <div>
          <h1>Rekap Transaksi</h1>
          <p>
            Lihat, cetak, dan unduh laporan transaksi selesai.
          </p>
        </div>

        <div className="button-row no-print">
          <button
            className="btn btn-light"
            onClick={() => window.print()}
          >
            <Printer size={17} />
            Cetak Rekap
          </button>

          <button
            className="btn btn-primary"
            onClick={exportCSV}
          >
            <Download size={17} />
            Export CSV
          </button>
        </div>
      </div>

      <div className="content-card no-print">
        <div className="filter-row">
          <div>
            <label>Dari tanggal</label>

            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>

          <div>
            <label>Sampai tanggal</label>

            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>

          <button
            className="btn btn-light"
            onClick={() => {
              setFrom("");
              setTo("");
            }}
          >
            Reset Filter
          </button>
        </div>
      </div>

      <div className="stats-grid one-stat">
        <div className="stat-card">
          <div className="stat-icon">
            <ReceiptIcon />
          </div>

          <div>
            <small>Total Pendapatan pada Rekap</small>
            <strong>{actions.money(total)}</strong>
          </div>
        </div>
      </div>

      <div className="content-card">
        <h3>Data Rekap Transaksi</h3>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID Parkir</th>
                <th>Nomor Polisi</th>
                <th>Area</th>
                <th>Waktu Masuk</th>
                <th>Waktu Keluar</th>
                <th>Durasi</th>
                <th>Total</th>
                <th>Pembayaran</th>
              </tr>
            </thead>

            <tbody>
              {rows.map((t) => (
                <tr key={t.id_parkir}>
                  <td>{t.id_parkir}</td>
                  <td>{t.nomor_polisi}</td>
                  <td>{t.nama_area}</td>
                  <td>{t.waktu_masuk}</td>
                  <td>{t.waktu_keluar}</td>
                  <td>{t.durasi}</td>
                  <td>
                    {actions.money(t.tarif_total)}
                  </td>
                  <td>{t.metode_pembayaran}</td>
                </tr>
              ))}

              {!rows.length && (
                <tr>
                  <td colSpan="8" className="empty">
                    Belum ada transaksi selesai pada periode ini.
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

function ReceiptIcon() {
  return (
    <span style={{ fontSize: 22 }}>
      Rp
    </span>
  );
}