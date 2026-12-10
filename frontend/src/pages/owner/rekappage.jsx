
import React, { useEffect, useMemo, useState } from "react";
import {
  Download,
  Printer,
  RefreshCw,
  Wallet,
  Receipt,
  CalendarDays,
  TrendingUp
} from "lucide-react";

export default function RekapPage({ data, actions }) {
  const now = new Date();

  const tanggalHariIni = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("-");

  const [tanggalAwal, setTanggalAwal] = useState("");
  const [tanggalAkhir, setTanggalAkhir] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const filters = {
    tanggal_awal: tanggalAwal || undefined,
    tanggal_akhir: tanggalAkhir || undefined
  };

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError("");

    actions.getReport(filters)
      .then(result => {
        if (active) setReport(result?.data || null);
      })
      .catch(err => {
        if (active) {
          setError(err.message || "Gagal mengambil rekap dari backend.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tanggalAwal, tanggalAkhir]);

  const formatTanggal = tanggal => {
    if (!tanggal) return "";

    return new Date(`${tanggal}T00:00:00`).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  };

  const periodeLaporan = tanggalAwal && tanggalAkhir
    ? `${formatTanggal(tanggalAwal)} – ${formatTanggal(tanggalAkhir)}`
    : tanggalAwal
      ? `${formatTanggal(tanggalAwal)} – ${formatTanggal(tanggalHariIni)}`
      : tanggalAkhir
        ? `Sampai dengan ${formatTanggal(tanggalAkhir)}`
        : "Semua Tanggal";

  const rows = useMemo(() => {
    return (data.transactions || []).filter(t => {
      if (t.status !== "Selesai") return false;

      const raw = t.waktu_keluar_raw || t.tanggal;
      if (!raw) return false;

      const d = new Date(raw);
      if (Number.isNaN(d.getTime())) return false;

      const localDate = [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0")
      ].join("-");

      if (tanggalAwal && localDate < tanggalAwal) return false;
      if (tanggalAkhir && localDate > tanggalAkhir) return false;

      return true;
    });
  }, [data.transactions, tanggalAwal, tanggalAkhir]);

  const exportCSV = () => {
    const body = [
      ["Laporan Parkir PK Mall Kagayaki Walk"],
      [`Periode: ${periodeLaporan}`],
      [],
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
      ...rows.map(t => [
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

    const csv = body.map(row =>
      row.map(v => `"${String(v ?? "").replaceAll('"', '""')}"`).join(",")
    ).join("\n");

    const url = URL.createObjectURL(
      new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" })
    );

    const a = document.createElement("a");
    a.href = url;
    a.download = "rekap-transaksi-pk-mall.csv";
    a.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="owner-report-page">

      <style>{`
        .owner-report-page {
          color: #233b59;
        }

        .owner-report-page .report-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 16px;
          margin-bottom: 22px;
        }

        .owner-report-page .report-heading h1 {
          margin: 0 0 7px;
          color: #183653;
          font-size: 25px;
          font-weight: 750;
          letter-spacing: -.5px;
        }

        .owner-report-page .report-heading p {
          margin: 0;
          color: #8291a5;
          font-size: 13px;
        }

        .owner-report-page .report-actions {
          display: flex;
          gap: 9px;
          flex-wrap: wrap;
        }

        .owner-report-page .filter-card {
          background: #fff;
          border: 1px solid #e7edf4;
          border-radius: 13px;
          padding: 20px;
          margin-bottom: 25px;
          box-shadow: 0 3px 12px rgba(25, 52, 82, .035);
        }

        .owner-report-page .filter-title {
          display: flex;
          align-items: center;
          gap: 9px;
          font-size: 14px;
          font-weight: 700;
          color: #244464;
          margin-bottom: 17px;
        }

        .owner-report-page .filter-fields {
          display: grid;
          grid-template-columns: 1fr 1fr auto;
          align-items: end;
          gap: 15px;
        }

        .owner-report-page .filter-fields > div {
          min-width: 0;
        }

        .owner-report-page .filter-fields label {
          display: block;
          font-size: 12px;
          font-weight: 600;
          color: #71839a;
          margin-bottom: 8px;
        }

        .owner-report-page .filter-fields input,
        .owner-report-page .filter-fields select {
          width: 100%;
          height: 43px;
          border: 1px solid #dce5ef;
          border-radius: 8px;
          padding: 0 12px;
          background: #fbfcfe;
          color: #29435f;
          font-size: 13px;
          outline: none;
          transition: .2s;
        }

        .owner-report-page .filter-fields input:focus,
        .owner-report-page .filter-fields select:focus {
          border-color: #4b86bb;
          box-shadow: 0 0 0 3px rgba(75, 134, 187, .10);
        }

        .owner-report-page .report-period {
          text-align: center;
          margin: 27px 0 20px;
        }

        .owner-report-page .report-period h2 {
          color: #183653;
          font-size: 21px;
          font-weight: 750;
          margin: 0 0 7px;
        }

        .owner-report-page .report-period p {
          color: #8796a9;
          font-size: 12px;
          margin: 0;
        }

        .owner-report-page .report-stats {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 15px;
          margin-bottom: 20px;
        }

        .owner-report-page .report-stat {
          display: flex;
          align-items: center;
          gap: 15px;
          padding: 21px;
          background: #fff;
          border: 1px solid #e7edf4;
          border-radius: 13px;
          box-shadow: 0 3px 12px rgba(25, 52, 82, .035);
          transition: .2s;
        }

        .owner-report-page .report-stat:hover {
          transform: translateY(-2px);
          box-shadow: 0 7px 18px rgba(25, 52, 82, .07);
        }

        .owner-report-page .stat-icon-new {
          width: 49px;
          height: 49px;
          flex-shrink: 0;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #eaf2fb;
          color: #3975ac;
        }

        .owner-report-page .stat-icon-new.green {
          background: #e8f5ef;
          color: #26936a;
        }

        .owner-report-page .report-stat small {
          display: block;
          color: #8392a6;
          font-size: 12px;
          margin-bottom: 7px;
        }

        .owner-report-page .report-stat strong {
          display: block;
          color: #1c3858;
          font-size: 23px;
          font-weight: 750;
          letter-spacing: -.4px;
        }

        .owner-report-page .report-section {
          background: #fff;
          border: 1px solid #e7edf4;
          border-radius: 13px;
          padding: 21px;
          margin-bottom: 18px;
          box-shadow: 0 3px 12px rgba(25, 52, 82, .035);
        }

        .owner-report-page .section-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 17px;
        }

        .owner-report-page .section-heading h3 {
          margin: 0;
          font-size: 14px;
          font-weight: 750;
          color: #244464;
        }

        .owner-report-page .section-heading span {
          font-size: 11px;
          color: #91a0b2;
        }

        .owner-report-page .report-table-wrap {
          width: 100%;
          overflow-x: auto;
          border: 1px solid #edf1f5;
          border-radius: 9px;
        }

        .owner-report-page .report-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 650px;
          font-size: 12px;
        }

        .owner-report-page .report-table th {
          background: #f2f5f9;
          color: #536b84;
          font-weight: 700;
          text-align: left;
          padding: 13px 12px;
          white-space: nowrap;
          border-bottom: 1px solid #e5ebf2;
        }

        .owner-report-page .report-table td {
          padding: 13px 12px;
          color: #52677f;
          border-bottom: 1px solid #edf1f5;
          white-space: nowrap;
        }

        .owner-report-page .report-table tbody tr:last-child td {
          border-bottom: none;
        }

        .owner-report-page .report-table tbody tr:hover {
          background: #f8fafd;
        }

        .owner-report-page .report-table td:first-child {
          color: #244d77;
          font-weight: 600;
        }

        .owner-report-page .empty {
          text-align: center !important;
          padding: 25px !important;
          color: #96a3b3 !important;
        }

        .owner-report-page .error-text {
          margin: 14px 0 0;
          color: #dc5252;
          font-size: 12px;
        }

        @media (max-width: 900px) {
          .owner-report-page .filter-fields {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .owner-report-page .report-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .owner-report-page .report-heading h1 {
            font-size: 21px;
          }

          .owner-report-page .report-actions {
            width: 100%;
          }

          .owner-report-page .filter-fields {
            grid-template-columns: 1fr;
          }

          .owner-report-page .report-stats {
            grid-template-columns: 1fr;
          }

          .owner-report-page .report-stat strong {
            font-size: 20px;
          }

          .owner-report-page .report-section {
            padding: 14px;
          }
        }

        @media print {
          @page {
            size: landscape;
            margin: 12mm;
          }

          body * {
            visibility: hidden !important;
          }

          .owner-report-page .print-area,
          .owner-report-page .print-area * {
            visibility: visible !important;
          }

          .owner-report-page .print-area {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
          }

          .owner-report-page .report-section,
          .owner-report-page .report-stat {
            box-shadow: none !important;
            break-inside: avoid;
          }

          .owner-report-page .report-table {
            min-width: 0 !important;
            font-size: 9px !important;
          }

          .owner-report-page .report-table th,
          .owner-report-page .report-table td {
            padding: 7px !important;
          }
        }
      `}</style>

      {/* HEADER */}
      <div className="report-heading">
        <div>
          <h1>Rekap Transaksi</h1>
          <p>Ringkasan laporan pendapatan dan transaksi parkir.</p>
        </div>

        <div className="report-actions no-print">
          <button className="btn btn-light" onClick={() => window.print()}>
            <Printer size={17} /> Cetak Rekap
          </button>

          <button className="btn btn-primary" onClick={exportCSV}>
            <Download size={17} /> Export CSV
          </button>
        </div>
      </div>

      {/* FILTER */}
      <div className="filter-card no-print">
        <div className="filter-title">
          <CalendarDays size={18} />
          Filter Waktu
        </div>

        <div className="filter-fields">
          <div>
            <label>Dari Tanggal</label>
            <input
              type="date"
              value={tanggalAwal}
              max={tanggalAkhir || tanggalHariIni}
              onChange={e => setTanggalAwal(e.target.value)}
            />
          </div>

          <div>
            <label>Sampai Tanggal</label>
            <input
              type="date"
              value={tanggalAkhir}
              min={tanggalAwal || undefined}
              max={tanggalHariIni}
              onChange={e => setTanggalAkhir(e.target.value)}
            />
          </div>

          <button
            className="btn btn-light"
            onClick={() => {
              setTanggalAwal("");
              setTanggalAkhir("");
            }}
          >
            <RefreshCw size={16} /> Reset Filter
          </button>
        </div>

        {error && <p className="error-text">{error}</p>}
      </div>

      {/* AREA LAPORAN */}
      <div className="print-area">

        <div className="report-period">
          <h2>Laporan Parkir PK Mall Kagayaki Walk</h2>
          <p>Periode: {periodeLaporan}</p>
        </div>

        {/* STATISTIK */}
        <div className="report-stats">
          <div className="report-stat">
            <div className="stat-icon-new green">
              <Wallet size={23} />
            </div>
            <div>
              <small>Total Pendapatan (Backend)</small>
              <strong>
                {loading
                  ? "Memuat..."
                  : actions.money(report?.total_pendapatan || 0)}
              </strong>
            </div>
          </div>

          <div className="report-stat">
            <div className="stat-icon-new">
              <Receipt size={23} />
            </div>
            <div>
              <small>Total Transaksi Selesai</small>
              <strong>
                {loading
                  ? "Memuat..."
                  : Number(report?.total_transaksi || 0).toLocaleString("id-ID")}
              </strong>
            </div>
          </div>
        </div>

        {/* REKAP AREA */}
        <div className="report-section">
          <div className="section-heading">
            <h3>
              <TrendingUp
                size={16}
                style={{ verticalAlign: "middle", marginRight: 7 }}
              />
              Rekap Berdasarkan Area
            </h3>
            <span>Data dari backend</span>
          </div>

          <div className="report-table-wrap">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Area Parkir</th>
                  <th>Jumlah Transaksi</th>
                  <th>Total Pendapatan</th>
                </tr>
              </thead>

              <tbody>
                {(report?.rekap_area || []).map((r, i) => (
                  <tr key={`${r.id_area}-${i}`}>
                    <td>{r["area.nama_area"] || r.nama_area || "-"}</td>
                    <td>{Number(r.jumlah_transaksi || 0)}</td>
                    <td>{actions.money(r.total_pendapatan)}</td>
                  </tr>
                ))}

                {!loading && !(report?.rekap_area || []).length && (
                  <tr>
                    <td colSpan="3" className="empty">
                      Tidak ada transaksi selesai pada periode ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* DETAIL TRANSAKSI */}
        <div className="report-section">
          <div className="section-heading">
            <h3>
              <Receipt
                size={16}
                style={{ verticalAlign: "middle", marginRight: 7 }}
              />
              Detail Transaksi Selesai
            </h3>
            <span>{rows.length} transaksi</span>
          </div>

          <div className="report-table-wrap">
            <table className="report-table">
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
                {rows.map(t => (
                  <tr key={t.id_transaksi}>
                    <td>{t.id_parkir}</td>
                    <td>{t.nomor_polisi}</td>
                    <td>{t.nama_area}</td>
                    <td>{t.waktu_masuk}</td>
                    <td>{t.waktu_keluar}</td>
                    <td>{t.durasi}</td>
                    <td>{actions.money(t.tarif_total)}</td>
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
    </div>
  );
}
