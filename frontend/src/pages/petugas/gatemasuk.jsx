
import React, { useState, useEffect } from "react";
import {
  Printer,
  Ticket,
  CarFront,
  ArrowUpFromLine,
  Clock,
  CheckCircle2
} from "lucide-react";

export default function GateMasuk({ data, actions, user }) {
  const [plat, setPlat] = useState("");
  const [newPlat, setNewPlat] = useState("");
  const [newJenis, setNewJenis] = useState("Motor");
  const [jenis, setJenis] = useState("Motor");
  const [savingVehicle, setSavingVehicle] = useState(false);
  const [savingEntry, setSavingEntry] = useState(false);
  const [area, setArea] = useState(
    data.areas.find(a => a.terisi < a.kapasitas)?.id || ""
  );
  const [ticket, setTicket] = useState(null);
  const [gateOpen, setGateOpen] = useState(false);
  const [remaining, setRemaining] = useState(5);
  const [shouldAutoPrint, setShouldAutoPrint] = useState(false);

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

  useEffect(() => {
    if (!shouldAutoPrint || !ticket) return;

    const printTimer = setTimeout(() => {
      window.print();
      setShouldAutoPrint(false);
    }, 700);

    return () => clearTimeout(printTimer);
  }, [shouldAutoPrint, ticket]);

  const availableAreas = data.areas.filter(
    a => Number(a.terisi) < Number(a.kapasitas)
  );

  // Pilih area tersedia secara otomatis jika data area baru selesai dimuat/berubah.
  useEffect(() => {
    const selectedStillAvailable = availableAreas.some(
      item => String(item.id) === String(area)
    );

    if (!selectedStillAvailable) {
      setArea(availableAreas[0]?.id || "");
    }
  }, [data.areas]);

  const registeredVehicles = [...(data.vehicles || [])].sort((a, b) =>
    String(a.nomor_polisi || "").localeCompare(String(b.nomor_polisi || ""))
  );

  const selectedVehicle = registeredVehicles.find(
    vehicle => String(vehicle.nomor_polisi || "").trim().toUpperCase() === plat.trim().toUpperCase()
  );

  const addVehicle = async (e) => {
    e.preventDefault();
    const normalized = newPlat.trim().toUpperCase();
    if (!normalized) return alert("Nomor polisi wajib diisi.");

    setSavingVehicle(true);
    try {
      const created = await actions.createVehicle({
        nomor_polisi: normalized,
        jenis_kendaraan: newJenis
      });
      setPlat(created.nomor_polisi);
      setJenis(created.jenis_kendaraan);
      setNewPlat("");
      actions.addLog(user.id, `Menambahkan kendaraan ${normalized}`);
      alert(`Kendaraan ${normalized} berhasil didaftarkan.`);
    } catch (error) {
      alert(error.message || "Gagal menambahkan kendaraan.");
    } finally {
      setSavingVehicle(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();

    if (gateOpen) {
      alert("Gate sedang terbuka. Tunggu sampai gate tertutup kembali.");
      return;
    }

    if (!selectedVehicle) {
      alert("Pilih nomor polisi yang sudah terdaftar. Jika belum terdaftar, tambahkan kendaraan pada form di atas.");
      return;
    }

    const selectedArea = data.areas.find(item => String(item.id) === String(area));
    if (!selectedArea || Number(selectedArea.terisi) >= Number(selectedArea.kapasitas)) {
      alert("Area parkir penuh atau tidak tersedia.");
      return;
    }

    if (data.transactions.some(transaction =>
      String(transaction.id_kendaraan) === String(selectedVehicle.id_kendaraan) &&
      transaction.status === "Masuk"
    )) {
      alert("Kendaraan ini masih tercatat berada di area parkir.");
      return;
    }

    setSavingEntry(true);
    try {
      const transaction = await actions.registerParkingEntry({
        id_kendaraan: selectedVehicle.id_kendaraan,
        id_area: selectedArea.id_area || selectedArea.id
      });

      if (!transaction) throw new Error("Transaksi berhasil dikirim, tetapi data karcis tidak ditemukan.");

      actions.addLog(user.id, `Mencatat kendaraan masuk ${selectedVehicle.nomor_polisi}`);
      setTicket({
        ...transaction,
        nomor_polisi: transaction.nomor_polisi || selectedVehicle.nomor_polisi,
        jenis_kendaraan: transaction.jenis_kendaraan || selectedVehicle.jenis_kendaraan,
        nama_area: transaction.nama_area || selectedArea.nama_area,
        nama_petugas_masuk: user.nama_lengkap
      });
      setPlat("");
      setRemaining(5);
      setGateOpen(true);
      setShouldAutoPrint(true);
    } catch (error) {
      console.error("Gagal mencatat kendaraan masuk:", error);
      alert(error.message || "Gagal mencatat kendaraan masuk. Periksa koneksi backend.");
    } finally {
      setSavingEntry(false);
    }
  };

  return (
    <div className="gate-page">

      <style>{`
        .gate-road {
          position: relative;
          min-height: 330px;
          overflow: hidden;
        }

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

        .gate-machine-screen {
          font-size: 9px !important;
          font-weight: 800 !important;
          color: #fff !important;
          background: #263445 !important;
          padding: 4px 7px !important;
          border-radius: 3px !important;
        }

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

        .gate-barrier.barrier-closed .gate-barrier-arm {
          transform: rotate(0deg) !important;
        }

        .gate-barrier.barrier-open .gate-barrier-arm {
          transform: rotate(85deg) !important;
        }

        .gate-submit:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        @media print {
          @page {
            size: 80mm auto;
            margin: 5mm;
          }

          body * {
            visibility: hidden !important;
          }

          .ticket-print,
          .ticket-print * {
            visibility: visible !important;
          }

          .ticket-print {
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

          .ticket-print .no-print {
            display: none !important;
          }

          .ticket-print .paper {
            width: 100% !important;
            margin: 0 !important;
            padding: 5px !important;
            box-shadow: none !important;
            border: none !important;
          }
        }
      `}</style>

      <div className="page-heading">
        <h1>Gate Masuk</h1>
        <p>
          Pencatatan kendaraan masuk dan penerbitan
          karcis parkir.
        </p>
      </div>

      <div className="content-card gate-simulation-card">

        <div className="gate-simulation-header">
          <div>
            <h3>Simulasi Gate Masuk</h3>
            <p>
              Sistem palang otomatis kendaraan masuk.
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
              JALUR KENDARAAN MASUK
            </div>

            <div className="gate-road-line"></div>

            <div
              className={`gate-barrier ${
                gateOpen ? "barrier-open" : "barrier-closed"
              }`}
            >
              <div className="gate-barrier-arm"></div>
            </div>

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
                  <CheckCircle2 size={20} />
                ) : (
                  <ArrowUpFromLine size={20} />
                )}
              </div>

              <div>
                <strong>
                  {gateOpen
                    ? "Palang gate sedang terbuka"
                    : "Gate siap menerima kendaraan"}
                </strong>

                <p>
                  {gateOpen
                    ? "Kendaraan dapat melewati jalur masuk."
                    : "Masukkan data kendaraan untuk membuka gate."}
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

      <div className="content-card gate-form-card">
        <div className="gate-form-heading">
          <div className="gate-heading-icon"><CarFront size={25} /></div>
          <div>
            <h3>Tambah Kendaraan</h3>
            <p>Daftarkan nomor polisi agar bisa digunakan kembali pada kunjungan berikutnya.</p>
          </div>
        </div>

        <form className="gate-form" onSubmit={addVehicle}>
          <div className="gate-form-two">
            <div>
              <label>Nomor Polisi</label>
              <input className="gate-input" placeholder="Contoh: B 1234 ABC" value={newPlat}
                onChange={e => setNewPlat(e.target.value.toUpperCase())} required disabled={savingVehicle || gateOpen} />
            </div>
            <div>
              <label>Jenis Kendaraan</label>
              <select className="gate-input" value={newJenis} onChange={e => setNewJenis(e.target.value)} disabled={savingVehicle || gateOpen}>
                <option value="Motor">Motor</option>
                <option value="Mobil">Mobil</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-primary gate-submit" disabled={savingVehicle || gateOpen}>
            {savingVehicle ? "Menyimpan..." : "Tambah Kendaraan"}
          </button>
        </form>
      </div>

      <div className="content-card gate-form-card">
        <div className="gate-form-heading">
          <div className="gate-heading-icon"><Ticket size={25} /></div>
          <div>
            <h3>Kendaraan Masuk</h3>
            <p>Pilih nomor polisi yang sudah terdaftar, lalu tentukan area parkir.</p>
          </div>
        </div>

        <form className="gate-form" onSubmit={submit}>
          <div>
            <label>Cari / Pilih Nomor Polisi</label>
            <input className="gate-input" list="registered-plates" placeholder="Ketik nomor polisi untuk mencari..."
              value={plat} onChange={e => {
                const value = e.target.value.toUpperCase();
                setPlat(value);
                const match = registeredVehicles.find(v => String(v.nomor_polisi).toUpperCase() === value.trim());
                if (match) setJenis(match.jenis_kendaraan);
              }} required disabled={gateOpen} />
            <datalist id="registered-plates">
              {registeredVehicles.map(vehicle => (
                <option key={vehicle.id_kendaraan} value={vehicle.nomor_polisi}>
                  {vehicle.jenis_kendaraan}
                </option>
              ))}
            </datalist>
            {selectedVehicle ? (
              <p className="gate-helper" style={{ marginTop: 7, color: "#15803d" }}>
                Kendaraan terdaftar · {selectedVehicle.jenis_kendaraan}
              </p>
            ) : (
              <p className="gate-helper" style={{ marginTop: 7 }}>
                {plat ? "Nomor polisi belum terdaftar. Tambahkan kendaraan terlebih dahulu." : `${registeredVehicles.length} kendaraan tersedia dalam database.`}
              </p>
            )}
          </div>

          <div className="gate-form-two">
            <div>
              <label>Jenis Kendaraan</label>
              <input className="gate-input" value={selectedVehicle?.jenis_kendaraan || jenis} readOnly />
            </div>
            <div>
              <label>Area Parkir</label>
              <select className="gate-input" value={area} onChange={e => setArea(e.target.value)} required disabled={gateOpen}>
                <option value="">Pilih Area Parkir</option>
                {availableAreas.map(a => (
                  <option key={a.id} value={a.id}>
                    {a.nama_area} — sisa {a.kapasitas - a.terisi} slot
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button type="submit" className="btn btn-primary gate-submit"
            disabled={availableAreas.length === 0 || gateOpen || savingEntry || !selectedVehicle}>
            <Ticket size={18} />
            {savingEntry ? "Memproses..." : gateOpen ? `Gate Terbuka (${remaining} detik)` : "Buka Gate / Cetak Karcis"}
          </button>
          {gateOpen && <p className="gate-warning">Gate sedang terbuka. Tunggu sampai palang menutup kembali.</p>}
          {availableAreas.length === 0 && <p className="gate-warning">Semua area parkir sedang penuh.</p>}
        </form>
      </div>

      {ticket && (
        <div className="content-card print-area ticket-print">

          <div className="card-title no-print">
            <div>
              <h3>Karcis Parkir Berhasil Dibuat</h3>
              <p>
                Karcis sudah dikirim ke proses pencetakan.
              </p>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.print()}
            >
              <Printer size={17} />
              Cetak Ulang Karcis
            </button>
          </div>

          <div className="paper">

            <h2>PK MALL KAGAYAKI WALK</h2>

            <p className="paper-subtitle">
              KARCIS PARKIR KENDARAAN MASUK
            </p>

            <hr />

            <p>
              ID Parkir: <b>{ticket.id_parkir || `PK${String(ticket.id_transaksi || "").padStart(6, "0")}`}</b>
            </p>

            <p>
              Nomor Polisi: <b>{ticket.nomor_polisi}</b>
            </p>

            <p>
              Jenis Kendaraan: {ticket.jenis_kendaraan}
            </p>

            <p>
              Waktu Masuk: {ticket.waktu_masuk}
            </p>

            <p>
              Area Parkir: {ticket.nama_area}
            </p>

            <p>
              Tarif Per Jam: {actions.money(ticket.biaya_tarif)}
            </p>

            <p>
              Maksimal Tarif Harian:{" "}
              {ticket.maksimal_harian > 0
                ? actions.money(ticket.maksimal_harian)
                : "Belum diatur"}
            </p>

            <p>
              Petugas Masuk: {ticket.nama_petugas_masuk}
            </p>

            <hr />

            <p className="paper-note">
              Simpan karcis ini dan tunjukkan saat keluar.
            </p>

          </div>
        </div>
      )}

    </div>
  );
}
