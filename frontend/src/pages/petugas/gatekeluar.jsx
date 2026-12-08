
import React, { useState, useEffect } from "react";
import {
  Search,
  Printer,
  CheckCircle,
  RefreshCw,
  CarFront,
  Clock,
  ArrowUpFromLine,
  X,
  QrCode
} from "lucide-react";

export default function GateKeluar({ data, actions, user }) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState(null);
  const [method, setMethod] = useState("QRIS");
  const [receipt, setReceipt] = useState(null);
  const [paymentState, setPaymentState] = useState("idle");
  const [total, setTotal] = useState(0);
  const [hours, setHours] = useState(0);
  const [dailyLimit, setDailyLimit] = useState(0);

  const [gateOpen, setGateOpen] = useState(false);
  const [remaining, setRemaining] = useState(5);

  const [qrisOpen, setQrisOpen] = useState(false);

  // Mendapatkan data tarif transaksi
  const getTariff = (transaction) => {
    const currentTariff = data.tariffs.find(
      t =>
        t.id === transaction.id_tarif ||
        t.jenis_kendaraan === transaction.jenis_kendaraan
    );

    const hourlyRate = Number(
      transaction.biaya_tarif ??
      currentTariff?.biaya_tarif ??
      0
    );

    const maxDailyRate = Number(
      transaction.maksimal_harian ??
      currentTariff?.maksimal_harian ??
      0
    );

    return {
      hourlyRate,
      maxDailyRate
    };
  };

  // Gate otomatis menutup setelah 5 detik
  useEffect(() => {
    if (!gateOpen) {
      setRemaining(5);
      return;
    }

    const startedAt = Date.now();

    const interval = setInterval(() => {
      const elapsed = Math.floor(
        (Date.now() - startedAt) / 1000
      );

      const left = Math.max(0, 5 - elapsed);

      setRemaining(left);

      if (left <= 0) {
        setGateOpen(false);
      }
    }, 200);

    return () => clearInterval(interval);
  }, [gateOpen]);

  // Daftar transaksi aktif yang berasal langsung dari database backend.
  const activeTransactions = (data.transactions || []).filter(t => t.status === "Masuk");
  const visibleActiveTransactions = activeTransactions.filter(t => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return true;
    return String(t.nomor_polisi || "").toLowerCase().includes(keyword) ||
      String(t.id_parkir || "").toLowerCase().includes(keyword);
  });

  const chooseTransaction = item => {
    if (gateOpen) return;
    setFound(item);
    setQuery(item.nomor_polisi || item.id_parkir || "");
    setReceipt(null);
    setPaymentState("idle");
    setTotal(0);
    setHours(0);
    setDailyLimit(0);
    setQrisOpen(false);
  };

  const search = (e) => {
    e.preventDefault();
    if (gateOpen) {
      alert("Gate sedang terbuka. Tunggu sampai gate tertutup.");
      return;
    }
    const keyword = query.trim().toLowerCase();
    if (!keyword) return;
    const item = activeTransactions.find(t =>
      String(t.id_parkir || "").toLowerCase() === keyword ||
      String(t.nomor_polisi || "").toLowerCase() === keyword
    ) || visibleActiveTransactions[0];
    if (item) chooseTransaction(item);
    else {
      setFound(null);
      alert("Transaksi aktif tidak ditemukan.");
    }
  };

  // Menghitung biaya parkir
  const preparePayment = () => {
    if (!found || paymentState === "success") return;

    const entryTime = new Date(
      found.waktu_masuk_raw || found.tanggal || found.waktu_masuk
    ).getTime();

    if (!Number.isFinite(entryTime)) {
      alert("Waktu masuk kendaraan tidak valid.");
      return;
    }

    const elapsed = Math.max(
      1,
      Math.ceil((Date.now() - entryTime) / 3600000)
    );

    const { hourlyRate, maxDailyRate } = getTariff(found);

    if (
      !Number.isFinite(hourlyRate) ||
      hourlyRate <= 0
    ) {
      alert("Tarif parkir tidak valid. Periksa pengaturan tarif.");
      return;
    }

    // Samakan estimasi frontend dengan rumus tarif pada backend.
    const normalAmount = elapsed * hourlyRate;
    const amount =
      maxDailyRate > 0
        ? Math.min(normalAmount, maxDailyRate)
        : normalAmount;

    setHours(elapsed);
    setTotal(amount);
    setDailyLimit(maxDailyRate);
    setPaymentState("waiting");

    // QRIS langsung membuka popup
    if (method === "QRIS") {
      setQrisOpen(true);
    }
  };

  // Menyelesaikan pembayaran
  const completePayment = async (success) => {
    if (!found || paymentState !== "waiting") return;

    if (!success) {
      setPaymentState("failed");
      setQrisOpen(false);
      return;
    }

    try {
      // Backend menyelesaikan transaksi sekaligus mengurangi tb_area.terisi.
      const updated = await actions.completeParkingExit({
        id_transaksi: found.id_transaksi,
        metode_pembayaran: method
      });

      const completedTransaction = updated || {
        ...found,
        waktu_keluar: new Date().toLocaleString("id-ID"),
        durasi: `${hours} jam`,
        tarif_total: total,
        metode_pembayaran: method,
        status: "Selesai",
        id_petugas_keluar: user.id,
        nama_petugas_keluar: user.nama_lengkap
      };
      completedTransaction.nama_petugas_keluar = completedTransaction.nama_petugas_keluar || user.nama_lengkap;

      actions.addLog(
        user.id,
        `Pembayaran berhasil dan transaksi ${found.id_parkir} diselesaikan`
      );

      setReceipt(completedTransaction);
      setFound(null);
      setQuery("");
      setPaymentState("success");
      setQrisOpen(false);
    } catch (error) {
      console.error("Gagal menyelesaikan transaksi keluar:", error);
      alert(error.message || "Pembayaran belum dapat diselesaikan. Silakan coba kembali.");
      // Tetap di tahap konfirmasi agar petugas dapat mencoba lagi.
      setPaymentState("waiting");
    }
  };

  // Membuka gate dan mencetak struk
  const openGateAndPrint = () => {
    if (!receipt || gateOpen) return;

    setRemaining(5);
    setGateOpen(true);
    // Panggil dialog cetak langsung dari klik petugas agar tidak tertahan popup blocker.
    window.print();
  };

  const { hourlyRate, maxDailyRate } = found
    ? getTariff(found)
    : { hourlyRate: 0, maxDailyRate: 0 };

  return (
    <div className="gate-page">

      <style>{`
        /* AREA GATE */
        .gate-road {
          position: relative;
          min-height: 330px;
          overflow: hidden;
        }

        /* MESIN GATE - SAMA DENGAN GATE MASUK */
        .gate-machine {
          position: absolute !important;
          right: 5% !important;
          bottom: 34px !important;
          width: 82px !important;
          height: 112px !important;
          background: #f59e0b !important;
          border: 3px solid #d97706 !important;
          border-radius: 7px !important;
          display: flex !important;
          flex-direction: column !important;
          align-items: center !important;
          justify-content: flex-start !important;
          padding-top: 14px !important;
          z-index: 5 !important;
          box-shadow: 0 4px 8px rgba(0,0,0,.2);
        }

        /* LAMPU INDIKATOR */
        .gate-machine-light {
          width: 21px !important;
          height: 21px !important;
          border-radius: 50% !important;
          margin-bottom: 8px !important;
          transition: .3s;
        }

        .gate-machine-light.light-red {
          background: #ef4444 !important;
          box-shadow: 0 0 12px #ef4444 !important;
        }

        .gate-machine-light.light-green {
          background: #22c55e !important;
          box-shadow: 0 0 12px #22c55e !important;
        }

        /* LAYAR MESIN */
        .gate-machine-screen {
          font-size: 9px !important;
          font-weight: 800 !important;
          color: #fff !important;
          background: #263445 !important;
          padding: 4px 7px !important;
          border-radius: 3px !important;
        }

        /* ENGSEL DAN BATANG PALANG - SAMA DENGAN GATE MASUK */
        .gate-barrier {
          position: absolute !important;
          right: calc(5% + 41px) !important;
          bottom: 145px !important;
          width: 0 !important;
          height: 0 !important;
          z-index: 4 !important;
          transform: none !important;
        }

        .gate-barrier-arm {
          position: absolute !important;
          right: 0 !important;
          bottom: -6px !important;
          width: min(760px, calc(100vw - 150px)) !important;
          min-width: 220px !important;
          height: 20px !important;
          border-radius: 5px !important;
          background: repeating-linear-gradient(
            135deg,
            #ffffff 0px,
            #ffffff 22px,
            #dc2626 22px,
            #dc2626 44px
          ) !important;
          border: 1px solid #b91c1c !important;
          transform-origin: right center !important;
          transition: transform .7s ease-in-out !important;
          box-shadow: 0 2px 4px rgba(0,0,0,.2);
        }

        /* GATE TERTUTUP */
        .gate-barrier.barrier-closed .gate-barrier-arm {
          transform: rotate(0deg) !important;
        }

        /* GATE TERBUKA KE ATAS */
        .gate-barrier.barrier-open .gate-barrier-arm {
          transform: rotate(85deg) !important;
        }

        /* POPUP QRIS */
        .qris-modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(15, 23, 42, 0.65);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          z-index: 9999;
        }

        .qris-modal {
          background: white;
          width: 100%;
          max-width: 420px;
          border-radius: 16px;
          padding: 24px;
          position: relative;
          text-align: center;
          box-shadow: 0 15px 50px rgba(0,0,0,0.2);
          color: #1e293b;
        }

        .qris-modal-close {
          position: absolute;
          right: 16px;
          top: 16px;
          border: none;
          background: #f1f5f9;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .qris-modal-title {
          font-size: 20px;
          font-weight: 700;
          margin-bottom: 5px;
        }

        .qris-modal-subtitle {
          font-size: 13px;
          color: #64748b;
          margin-bottom: 20px;
        }

        .qris-amount {
          background: #f1f5f9;
          border-radius: 10px;
          padding: 15px;
          margin-bottom: 20px;
        }

        .qris-amount small {
          display: block;
          color: #64748b;
          margin-bottom: 5px;
        }

        .qris-amount strong {
          font-size: 25px;
          color: #1e3a8a;
        }

        .fake-qr {
          width: 190px;
          height: 190px;
          margin: 0 auto 15px;
          border: 8px solid white;
          outline: 1px solid #e2e8f0;
          border-radius: 5px;
          position: relative;
          background:
            repeating-conic-gradient(
              #111827 0% 25%,
              white 0% 50%
            ) 0 0 / 16px 16px;
        }

        .qr-finder {
          position: absolute;
          width: 43px;
          height: 43px;
          background: white;
          border: 7px solid #111827;
          box-shadow: inset 0 0 0 6px white,
                      inset 0 0 0 12px #111827;
        }

        .qr-finder.one {
          top: 0;
          left: 0;
        }

        .qr-finder.two {
          top: 0;
          right: 0;
        }

        .qr-finder.three {
          bottom: 0;
          left: 0;
        }

        .qris-demo-label {
          display: inline-block;
          background: #dbeafe;
          color: #1e40af;
          padding: 6px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 700;
          margin-bottom: 10px;
        }

        .qris-demo-note {
          display: block;
          font-size: 11px;
          color: #64748b;
          line-height: 1.5;
          margin: 12px 0 18px;
        }

        .qris-modal .btn {
          width: 100%;
          justify-content: center;
          margin-top: 8px;
        }

        .payment-result {
          padding: 16px;
          border-radius: 10px;
          margin-top: 18px;
        }

        .payment-result.failed {
          background: #fef2f2;
          color: #b91c1c;
        }

        /* AREA CETAK STRUK SAJA */
        .active-parking-scroll {
          display: grid;
          gap: 8px;
          max-height: 300px;
          overflow-y: auto;
          padding-right: 4px;
        }
        .active-parking-item {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 12px;
          text-align: left;
          padding: 12px 14px;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          background: #fff;
          cursor: pointer;
          color: inherit;
        }
        .active-parking-item:hover,
        .active-parking-item.selected {
          border-color: #2563eb;
          background: #eff6ff;
        }
        .active-parking-item:disabled { opacity: .6; cursor: not-allowed; }
        .active-parking-icon { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 9px; background: #eff6ff; color: #2563eb; flex: 0 0 auto; }
        .active-parking-main, .active-parking-meta { display: grid; gap: 3px; }
        .active-parking-main { flex: 1; min-width: 0; }
        .active-parking-main small, .active-parking-meta small { color: #64748b; font-size: 12px; }
        .active-parking-meta { text-align: right; }
        .active-parking-meta b { font-size: 12px; }
        .active-parking-empty { padding: 20px; }

        @media print {
          @page {
            size: 80mm auto;
            margin: 5mm;
          }

          body * {
            visibility: hidden !important;
          }

          .receipt-print,
          .receipt-print * {
            visibility: visible !important;
          }

          .receipt-print {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background: white !important;
          }

          .receipt-print .no-print {
            display: none !important;
          }

          .receipt-print .paper {
            width: 100% !important;
            margin: 0 !important;
            padding: 5px !important;
            box-shadow: none !important;
            border: none !important;
          }
        }
      `}</style>

      <div className="page-heading">
        <h1>Gate Keluar</h1>
        <p>
          Periksa transaksi aktif, proses pembayaran,
          lalu cetak struk.
        </p>
      </div>

      {/* SIMULASI GATE KELUAR */}
      <div className="content-card gate-simulation-card">

        <div className="gate-simulation-header">
          <div>
            <h3>Simulasi Gate Keluar</h3>
            <p>
              Sistem palang otomatis kendaraan keluar.
            </p>
          </div>

          <span
            className={`gate-status-badge ${
              gateOpen ? "is-open" : "is-closed"
            }`}
          >
            <span className="gate-status-dot"></span>
            {gateOpen ? "GATE TERBUKA" : "GATE TERTUTUP"}
          </span>
        </div>

        <div className="gate-simulation-body">

          <div className="gate-road">

            <div className="gate-road-label">
              <ArrowUpFromLine size={15} />
              JALUR KENDARAAN KELUAR
            </div>

            <div className="gate-road-line"></div>

            {/* PALANG GATE */}
            <div
              className={`gate-barrier ${
                gateOpen ? "barrier-open" : "barrier-closed"
              }`}
            >
              <div className="gate-barrier-arm"></div>
            </div>

            {/* MESIN GATE */}
            <div className="gate-machine">
              <div
                className={`gate-machine-light ${
                  gateOpen ? "light-green" : "light-red"
                }`}
              ></div>

              <div className="gate-machine-screen">
                {gateOpen ? "OPEN" : "CLOSED"}
              </div>
            </div>

          </div>

          <div className="gate-simulation-footer">

            <div className="gate-info">
              <div className="gate-info-icon">
                {gateOpen ? (
                  <CheckCircle size={20} />
                ) : (
                  <ArrowUpFromLine size={20} />
                )}
              </div>

              <div>
                <strong>
                  {gateOpen
                    ? "Pembayaran berhasil, gate terbuka"
                    : "Gate siap memproses kendaraan keluar"}
                </strong>

                <p>
                  {gateOpen
                    ? "Kendaraan dapat melewati jalur keluar."
                    : "Cari transaksi dan selesaikan pembayaran untuk membuka gate."}
                </p>
              </div>
            </div>

            {gateOpen && (
              <div className="gate-countdown">
                <Clock size={17} />
                <strong>
                  0:{String(remaining).padStart(2, "0")}
                </strong>
              </div>
            )}

          </div>
        </div>
      </div>

      {/* PENCARIAN KENDARAAN */}
      <div className="content-card gate-form-card">

        <div className="gate-form-heading">
          <div className="gate-heading-icon">
            <Search size={24} />
          </div>

          <div>
            <h3>Cari Karcis / Kendaraan</h3>
            <p>
              Masukkan ID parkir atau nomor polisi kendaraan.
            </p>
          </div>
        </div>

        <form className="search-row" onSubmit={search}>

          <input
            className="gate-input"
            placeholder="Contoh: PK1234567 atau B 1234 ABC"
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setFound(null);
              setPaymentState("idle");
              setQrisOpen(false);
              setTotal(0);
              setHours(0);
            }}
            required
            disabled={gateOpen}
          />

          <button
            type="submit"
            className="btn btn-primary"
            disabled={gateOpen}
          >
            <Search size={17} />
            Cari Kendaraan
          </button>

        </form>
      </div>

      {/* DAFTAR KENDARAAN AKTIF */}
      <div className="content-card active-parking-list">
        <div className="gate-form-heading">
          <div className="gate-heading-icon"><CarFront size={24} /></div>
          <div>
            <h3>Kendaraan Sedang Parkir</h3>
            <p>Pilih langsung dari daftar atau ketik nomor polisi pada kolom pencarian di atas.</p>
          </div>
          <span className="pill pill-blue">{activeTransactions.length} aktif</span>
        </div>

        <div className="active-parking-scroll">
          {visibleActiveTransactions.map(item => (
            <button
              type="button"
              key={item.id_transaksi}
              className={`active-parking-item ${found?.id_transaksi === item.id_transaksi ? "selected" : ""}`}
              onClick={() => chooseTransaction(item)}
              disabled={gateOpen}
            >
              <span className="active-parking-icon"><CarFront size={19} /></span>
              <span className="active-parking-main">
                <strong>{item.nomor_polisi}</strong>
                <small>{item.jenis_kendaraan} · {item.nama_area || "Area belum tersedia"}</small>
              </span>
              <span className="active-parking-meta">
                <b>{item.id_parkir}</b>
                <small>{item.waktu_masuk}</small>
              </span>
            </button>
          ))}
          {!visibleActiveTransactions.length && (
            <div className="empty active-parking-empty">
              {activeTransactions.length ? "Tidak ada kendaraan yang cocok dengan pencarian." : "Belum ada kendaraan yang sedang parkir."}
            </div>
          )}
        </div>
      </div>

      {/* RINCIAN KENDARAAN */}
      {found && (

        <div className="content-card exit-card">

          <div className="gate-form-heading">
            <div className="gate-heading-icon">
              <CarFront size={24} />
            </div>

            <div>
              <h3>Rincian Kendaraan</h3>
              <p>
                Pastikan data kendaraan sudah benar.
              </p>
            </div>
          </div>

          <div className="detail-grid">

            <div>
              <small>ID Parkir</small>
              <b>{found.id_parkir}</b>
            </div>

            <div>
              <small>Nomor Polisi</small>
              <b>{found.nomor_polisi}</b>
            </div>

            <div>
              <small>Jenis Kendaraan</small>
              <b>{found.jenis_kendaraan}</b>
            </div>

            <div>
              <small>Area</small>
              <b>{found.nama_area}</b>
            </div>

            <div>
              <small>Waktu Masuk</small>
              <b>{found.waktu_masuk}</b>
            </div>

            <div>
              <small>Tarif Per Jam</small>
              <b>{actions.money(hourlyRate)}</b>
            </div>

            <div>
              <small>Maksimal Tarif Harian</small>
              <b>
                {maxDailyRate > 0
                  ? actions.money(maxDailyRate)
                  : "Belum diatur"}
              </b>
            </div>

          </div>

          {/* FORM PEMBAYARAN */}
          {paymentState !== "success" && (

            <div className="exit-payment-form">

              <label>Metode Pembayaran</label>

              <select
                className="payment-select"
                value={method}
                onChange={e => {
                  setMethod(e.target.value);
                  setPaymentState("idle");
                  setQrisOpen(false);
                }}
              >
                <option>QRIS</option>
                <option>Debit</option>
              </select>

              {paymentState === "idle" && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={preparePayment}
                >
                  Hitung Total & Lanjut Pembayaran
                </button>
              )}

              {paymentState === "waiting" && method !== "QRIS" && (

                <div className="payment-panel">

                  <div className="payment-total">
                    <small>Total Pembayaran</small>

                    <strong>
                      {actions.money(total)}
                    </strong>

                    <span>
                      Durasi parkir: {hours} jam
                    </span>
                  </div>

                  <p className="payment-instruction">
                    Silakan proses pembayaran {method.toLowerCase()}
                    pada mesin pembayaran.
                  </p>

                  <div className="payment-actions">

                    <button
                      type="button"
                      className="btn btn-light"
                      onClick={() => setPaymentState("idle")}
                    >
                      Batal
                    </button>

                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => completePayment(true)}
                    >
                      <CheckCircle size={17} />
                      Konfirmasi Pembayaran
                    </button>

                  </div>
                </div>
              )}

            </div>
          )}

          {/* PEMBAYARAN GAGAL */}
          {paymentState === "failed" && (

            <div className="payment-result failed">

              <b>Pembayaran Gagal</b>

              <p>
                Pembayaran belum berhasil.
                Silakan coba kembali.
              </p>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setPaymentState("idle");
                  setQrisOpen(false);
                }}
              >
                <RefreshCw size={16} />
                Ulangi Pembayaran
              </button>

            </div>
          )}

        </div>
      )}

      {/* POPUP QRIS */}
      {qrisOpen && paymentState === "waiting" && (

        <div
          className="qris-modal-overlay"
          onClick={e => {
            if (e.target === e.currentTarget) {
              setQrisOpen(false);
              setPaymentState("idle");
            }
          }}
        >

          <div className="qris-modal">

            <button
              type="button"
              className="qris-modal-close"
              onClick={() => {
                setQrisOpen(false);
                setPaymentState("idle");
              }}
              aria-label="Tutup popup QRIS"
            >
              <X size={18} />
            </button>

            <div className="qris-modal-title">
              Pembayaran QRIS
            </div>

            <p className="qris-modal-subtitle">
              Scan kode QR menggunakan aplikasi pembayaran.
            </p>

            <div className="qris-amount">
              <small>Total Pembayaran</small>
              <strong>{actions.money(total)}</strong>
            </div>

            <div className="fake-qr">
              <div className="qr-finder one"></div>
              <div className="qr-finder two"></div>
              <div className="qr-finder three"></div>
            </div>

            <div className="qris-demo-label">
              <QrCode size={14} />
              QRIS DEMO
            </div>

            <span className="qris-demo-note">
              Terimakasih sudah menggunakan layanan kami
            </span>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => completePayment(true)}
            >
              <CheckCircle size={17} />
              Bayar 
            </button>
          </div>
        </div>
      )}

      {/* STRUK PEMBAYARAN */}
      {receipt && (

        <div className="content-card print-area receipt-print">

          <div className="card-title no-print">

            <div>
              <h3>
                <CheckCircle size={17} />
                Pembayaran Berhasil
              </h3>

              <p>
                Transaksi selesai. Gate siap dibuka dan struk siap dicetak.
              </p>
            </div>

          </div>

          <div className="paper">

            <h2>PK MALL KAGAYAKI WALK</h2>

            <p className="paper-subtitle">
              STRUK PEMBAYARAN PARKIR
            </p>

            <hr />

            <p>
              ID Parkir: <b>{receipt.id_parkir}</b>
            </p>

            <p>
              Nomor Polisi: {receipt.nomor_polisi}
            </p>

            <p>
              Jenis Kendaraan: {receipt.jenis_kendaraan}
            </p>

            <p>
              Waktu Masuk: {receipt.waktu_masuk}
            </p>

            <p>
              Waktu Keluar: {receipt.waktu_keluar}
            </p>

            <p>
              Area Parkir: {receipt.nama_area}
            </p>

            <p>
              Durasi: {receipt.durasi}
            </p>

            <p>
              Tarif Per Jam: {actions.money(receipt.biaya_tarif)}
            </p>

            {receipt.maksimal_harian > 0 && (
              <p>
                Maksimal Tarif Harian: {actions.money(receipt.maksimal_harian)}
              </p>
            )}

            <p>
              Metode Pembayaran: {receipt.metode_pembayaran}
            </p>

            <hr />

            <h3>
              Total: {actions.money(receipt.tarif_total)}
            </h3>

            <p>
              Petugas Masuk: {receipt.nama_petugas_masuk}
            </p>

            <p>
              Petugas Keluar: {receipt.nama_petugas_keluar}
            </p>

            <hr />

            <p className="paper-note">
              Terima kasih telah menggunakan fasilitas parkir kami.
            </p>

          </div>

          {/* TOMBOL BUKA GATE DAN CETAK STRUK */}
          <div className="no-print" style={{ marginTop: 20 }}>

            {!gateOpen ? (

              <button
                type="button"
                className="btn btn-primary"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={openGateAndPrint}
              >
                <Printer size={18} />
                Buka Gate/Cetak Struk
              </button>

            ) : (

              <button
                type="button"
                className="btn btn-primary"
                style={{ width: "100%", justifyContent: "center" }}
                disabled
              >
                <CheckCircle size={18} />
                Gate Terbuka ({remaining} detik)
              </button>

            )}

            <button
              type="button"
              className="btn btn-light"
              style={{ width: "100%", marginTop: 10, justifyContent: "center" }}
              onClick={() => window.print()}
            >
              <Printer size={17} />
              Cetak Ulang Struk
            </button>

          </div>

        </div>
      )}

    </div>
  );
}
