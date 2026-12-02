import React from "react";
import {
  Receipt,
  Wallet,
  CarFront,
  MapPin
} from "lucide-react";

export default function OwnerDashboard({ data, actions }) {
  const done = data.transactions.filter(
    (t) => t.status === "Selesai"
  );

  const income = done.reduce(
    (s, t) => s + Number(t.tarif_total || 0),
    0
  );

  const parked = data.transactions.filter(
    (t) => t.status === "Masuk"
  ).length;

  const cards = [
    [
      "Total Transaksi",
      data.transactions.length,
      Receipt
    ],
    [
      "Pendapatan",
      actions.money(income),
      Wallet
    ],
    [
      "Kendaraan Sedang Parkir",
      parked,
      CarFront
    ],
    [
      "Area Parkir",
      data.areas.length,
      MapPin
    ]
  ];

  return (
    <div>
      <div className="page-heading">
        <h1>Dashboard Owner</h1>
        <p>
          Ringkasan transaksi dan pendapatan parkir.
        </p>
      </div>

      <div className="stats-grid">
        {cards.map(([title, value, Icon]) => (
          <div className="stat-card" key={title}>
            <div className="stat-icon">
              <Icon size={22} />
            </div>

            <div>
              <small>{title}</small>
              <strong>{value}</strong>
            </div>
          </div>
        ))}
      </div>

      <div className="content-card">
        <h3>Transaksi Terbaru</h3>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID Parkir</th>
                <th>Nomor Polisi</th>
                <th>Tanggal</th>
                <th>Total Tarif</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {data.transactions.slice(0, 5).map((t) => (
                <tr key={t.id_parkir}>
                  <td>{t.id_parkir}</td>
                  <td>{t.nomor_polisi}</td>
                  <td>{t.waktu_masuk}</td>
                  <td>
                    {actions.money(t.tarif_total)}
                  </td>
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
                  <td colSpan="5" className="empty">
                    Belum ada transaksi.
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