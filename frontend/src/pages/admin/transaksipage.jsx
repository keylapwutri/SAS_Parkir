
import React, { useMemo, useState } from "react";
import { Download, Printer, Plus, Pencil, RefreshCw, X, Search, CheckCircle2 } from "lucide-react";

export default function TransaksiPage({ data, actions, user }) {
  const [plate, setPlate] = useState("");
  const [areaId, setAreaId] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("QRIS");
  const [editing, setEditing] = useState(null);
  const [keyword, setKeyword] = useState("");
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [manualForm, setManualForm] = useState({
    waktu_masuk: "", waktu_keluar: "", metode_pembayaran: "QRIS",
    id_petugas_masuk: "", id_petugas_keluar: ""
  });

  const availableAreas = (data.areas || []).filter(area =>
    area.status !== "Nonaktif" && Number(area.terisi || 0) < Number(area.kapasitas || 0)
  );

  const normalizePlate = value => String(value || "").replace(/\s+/g, "").toUpperCase();

  const registeredPlate = (data.vehicles || []).find(vehicle =>
    normalizePlate(vehicle.nomor_polisi) === normalizePlate(plate)
  );

  const selectedTariff = registeredPlate
    ? (data.tariffs || []).find(t =>
        String(t.jenis_kendaraan).toLowerCase() ===
        String(registeredPlate.jenis_kendaraan).toLowerCase()
      )
    : null;

  const durationMinutes = manualForm.waktu_masuk && manualForm.waktu_keluar
    ? Math.max(0, Math.ceil(
        (new Date(manualForm.waktu_keluar).getTime() -
        new Date(manualForm.waktu_masuk).getTime()) / 60000
      ))
    : 0;

  const durationHours = Math.ceil(durationMinutes / 60);

  const calculatedTotal = selectedTariff && durationMinutes > 0
    ? Math.min(
        durationHours * Number(selectedTariff.biaya_tarif || 0),
        Number(selectedTariff.tarif_maksimal || selectedTariff.maksimal_harian || 0)
      )
    : 0;

  const plateAlreadyParked = !!registeredPlate && (data.transactions || []).some(transaction =>
    String(transaction.id_kendaraan) === String(registeredPlate.id_kendaraan) &&
    transaction.status === "Masuk"
  );

  const filteredTransactions = useMemo(() => {
    const search = keyword.trim().toLowerCase();

    return (data.transactions || []).filter(transaction =>
      !search ||
      String(transaction.id_parkir || "").toLowerCase().includes(search) ||
      String(transaction.nomor_polisi || "").toLowerCase().includes(search) ||
      String(transaction.nama_area || "").toLowerCase().includes(search) ||
      String(transaction.status || "").toLowerCase().includes(search)
    );
  }, [data.transactions, keyword]);

  const exportCSV = () => {
    const rows = [
      ["ID Parkir", "Nomor Polisi", "Area", "Masuk", "Keluar", "Durasi", "Tarif Total", "Pembayaran", "Status"],
      ...filteredTransactions.map(t => [
        t.id_parkir,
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

    const csv = rows.map(row =>
      row.map(value => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")
    ).join("\n");

    const url = URL.createObjectURL(
      new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" })
    );

    const link = document.createElement("a");
    link.href = url;
    link.download = "log-transaksi-pk-mall.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const createTransaction = async event => {
    event.preventDefault();

    if (!registeredPlate || !areaId)
      return alert("Pilih kendaraan yang sudah terdaftar dan area parkir.");

    if (plateAlreadyParked)
      return alert("Kendaraan ini masih memiliki transaksi parkir aktif.");

    const tariff = selectedTariff;

    if (!tariff)
      return alert("Tarif untuk jenis kendaraan ini belum tersedia.");

    const entry = new Date(manualForm.waktu_masuk);
    const exit = new Date(manualForm.waktu_keluar);

    if (
      !manualForm.waktu_masuk ||
      !manualForm.waktu_keluar ||
      Number.isNaN(entry.getTime()) ||
      Number.isNaN(exit.getTime()) ||
      exit < entry
    ) {
      return alert("Waktu masuk dan keluar tidak valid.");
    }

    if (!manualForm.id_petugas_masuk || !manualForm.id_petugas_keluar)
      return alert("Pilih petugas masuk dan petugas keluar.");

    setSaving(true);

    try {
      await actions.createAdminTransaction({
        id_kendaraan: Number(registeredPlate.id_kendaraan),
        id_area: Number(areaId),
        id_tarif: Number(tariff.id_tarif),
        waktu_masuk: entry.toISOString(),
        waktu_keluar: exit.toISOString(),
        durasi: durationMinutes,
        tarif_total: calculatedTotal,
        status_transaksi: "selesai",
        tanggal: manualForm.waktu_masuk.slice(0, 10),
        metode_pembayaran: manualForm.metode_pembayaran,
        id_petugas_masuk: Number(manualForm.id_petugas_masuk),
        id_petugas_keluar: Number(manualForm.id_petugas_keluar)
      });

      setPlate("");
      setAreaId("");
      setManualForm({
        waktu_masuk: "",
        waktu_keluar: "",
        metode_pembayaran: "QRIS",
        id_petugas_masuk: "",
        id_petugas_keluar: ""
      });
      setCreateOpen(false);
      alert("Transaksi manual berhasil disimpan ke backend.");
    } catch (error) {
      alert(error.message || "Gagal menambahkan transaksi manual.");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = transaction => {
    if (transaction.status !== "Masuk") return;
    setEditing(transaction);
    setPaymentMethod("QRIS");
  };

  const saveEdit = async event => {
    event.preventDefault();
    if (!editing) return;

    const confirmed = window.confirm(
      `Selesaikan transaksi ${editing.id_parkir} untuk kendaraan ${editing.nomor_polisi}? Proses ini akan mencatat waktu keluar dan menghitung tarif melalui backend.`
    );

    if (!confirmed) return;

    setSaving(true);

    try {
      await actions.completeParkingExit({
        id_transaksi: editing.id_transaksi,
        metode_pembayaran: paymentMethod
      });

      setEditing(null);
      alert("Transaksi berhasil diperbarui menjadi selesai.");
    } catch (error) {
      alert(error.message || "Gagal memperbarui transaksi.");
    } finally {
      setSaving(false);
    }
  };

  const refresh = async () => {
    setRefreshing(true);

    try {
      await actions.refreshParkingData();
    } catch (error) {
      alert(error.message || "Gagal memuat ulang data transaksi.");
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div>
      {/* CSS KHUSUS CETAK */}
      <style>{`
        @media print {
          @page {
            size: landscape;
            margin: 12mm;
          }

          body * {
            visibility: hidden !important;
          }

          .print-area,
          .print-area * {
            visibility: visible !important;
          }

          .print-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            overflow: visible !important;
            background: white !important;
            color: black !important;
          }

          .print-area .no-print {
            display: none !important;
          }

          .print-area table {
            width: 100% !important;
            border-collapse: collapse !important;
            font-size: 10px !important;
          }

          .print-area th,
          .print-area td {
            border: 1px solid #333 !important;
            padding: 7px 6px !important;
            color: black !important;
            text-align: left !important;
          }

          .print-area th {
            background: #e5e7eb !important;
            font-weight: bold !important;
          }

          .print-area tr {
            page-break-inside: avoid !important;
          }

          .print-area .pill {
            border: none !important;
            background: transparent !important;
            color: black !important;
            padding: 0 !important;
          }

          .print-area th:last-child,
          .print-area td:last-child {
            display: none !important;
          }

          .print-title {
            display: block !important;
          }
        }

        .print-title {
          display: none;
        }
      `}</style>

      <div className="page-heading page-heading-row">
        <div>
          <h1>Log Transaksi</h1>
          <p>Kelola transaksi kendaraan masuk dan keluar sesuai fitur backend.</p>
        </div>

        <div className="button-row">
          <button className="btn btn-light" onClick={refresh} disabled={refreshing}>
            <RefreshCw size={17} /> {refreshing ? "Memuat..." : "Refresh"}
          </button>

          <button className="btn btn-light" onClick={() => window.print()}>
            <Printer size={17} /> Cetak
          </button>

          <button className="btn btn-primary" onClick={exportCSV}>
            <Download size={17} /> Export CSV
          </button>
        </div>
      </div>

      <div
        className="content-card"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap"
        }}
      >
        <div>
          <h3>Kelola Transaksi</h3>
          <p style={{ margin: "6px 0 0", color: "#718096", fontSize: 13 }}>
            Tambahkan transaksi kendaraan masuk melalui formulir popup.
          </p>
        </div>

        <button
          className="btn btn-primary"
          type="button"
          onClick={() => setCreateOpen(true)}
        >
          <Plus size={17} /> Tambah Transaksi
        </button>
      </div>

      {createOpen && (
        <div
          role="presentation"
          onMouseDown={event => {
            if (event.target === event.currentTarget && !saving)
              setCreateOpen(false);
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(15, 23, 42, .58)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-transaction-title"
            className="content-card"
            style={{
              width: "min(100%, 520px)",
              maxHeight: "90vh",
              overflowY: "auto",
              margin: 0,
              boxShadow: "0 24px 70px rgba(0,0,0,.25)"
            }}
          >
            <div className="page-heading-row" style={{ marginBottom: 18 }}>
              <div>
                <h3 id="create-transaction-title">
                  <Plus size={18} style={{ verticalAlign: "middle", marginRight: 6 }} />
                  Tambah Transaksi Masuk
                </h3>
                <p>Isi data kendaraan dan area parkir.</p>
              </div>

              <button
                type="button"
                className="btn btn-light"
                onClick={() => setCreateOpen(false)}
                disabled={saving}
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={createTransaction} style={{ display: "grid", gap: 14 }}>
              <div>
                <label>Kendaraan Terdaftar</label>
                <input
                  list="admin-registered-plates"
                  value={plate}
                  onChange={event => setPlate(event.target.value.toUpperCase())}
                  placeholder="Pilih / ketik nomor polisi"
                  required
                />

                <datalist id="admin-registered-plates">
                  {(data.vehicles || []).map(vehicle => (
                    <option
                      key={vehicle.id_kendaraan}
                      value={vehicle.nomor_polisi}
                    >
                      {vehicle.jenis_kendaraan}
                    </option>
                  ))}
                </datalist>
              </div>

              {registeredPlate && (
                <div
                  className="detail-grid"
                  style={{
                    gridTemplateColumns: "repeat(2,minmax(0,1fr))",
                    gap: 10
                  }}
                >
                  <div className="content-card" style={{ margin: 0, padding: 12 }}>
                    <small>Jenis Kendaraan</small>
                    <strong style={{ display: "block", marginTop: 5 }}>
                      {registeredPlate.jenis_kendaraan}
                    </strong>
                  </div>

                  <div className="content-card" style={{ margin: 0, padding: 12 }}>
                    <small>Tarif per Jam</small>
                    <strong style={{ display: "block", marginTop: 5 }}>
                      {selectedTariff
                        ? actions.money(selectedTariff.biaya_tarif)
                        : "Tarif belum tersedia"}
                    </strong>
                  </div>
                </div>
              )}

              <div>
                <label>Area Parkir</label>
                <select
                  value={areaId}
                  onChange={event => setAreaId(event.target.value)}
                  required
                >
                  <option value="">Pilih area</option>
                  {availableAreas.map(area => (
                    <option key={area.id_area} value={area.id_area}>
                      {area.nama_area} · {Math.max(
                        0,
                        Number(area.kapasitas) - Number(area.terisi)
                      )} slot tersedia
                    </option>
                  ))}
                </select>
              </div>

              <div className="inline-form">
                <div>
                  <label>Waktu Masuk</label>
                  <input
                    type="datetime-local"
                    value={manualForm.waktu_masuk}
                    onChange={e => setManualForm(v => ({
                      ...v,
                      waktu_masuk: e.target.value
                    }))}
                    required
                  />
                </div>

                <div>
                  <label>Waktu Keluar</label>
                  <input
                    type="datetime-local"
                    value={manualForm.waktu_keluar}
                    onChange={e => setManualForm(v => ({
                      ...v,
                      waktu_keluar: e.target.value
                    }))}
                    required
                  />
                </div>
              </div>

              <div
                className="detail-grid"
                style={{
                  gridTemplateColumns: "repeat(2,minmax(0,1fr))",
                  gap: 10
                }}
              >
                <div className="content-card" style={{ margin: 0, padding: 12 }}>
                  <small>Durasi Parkir</small>
                  <strong style={{ display: "block", marginTop: 5 }}>
                    {durationMinutes.toLocaleString("id-ID")} menit
                  </strong>
                </div>

                <div className="content-card" style={{ margin: 0, padding: 12 }}>
                  <small>Total Tarif</small>
                  <strong style={{ display: "block", marginTop: 5 }}>
                    {actions.money(calculatedTotal)}
                  </strong>
                </div>
              </div>

              <div>
                <label>Metode Pembayaran</label>
                <select
                  value={manualForm.metode_pembayaran}
                  onChange={e => setManualForm(v => ({
                    ...v,
                    metode_pembayaran: e.target.value
                  }))}
                >
                  <option value="QRIS">QRIS</option>
                  <option value="Debit">Debit</option>
                </select>
              </div>

              <div className="inline-form">
                <div>
                  <label>Petugas Masuk</label>
                  <select
                    value={manualForm.id_petugas_masuk}
                    onChange={e => setManualForm(v => ({
                      ...v,
                      id_petugas_masuk: e.target.value
                    }))}
                    required
                  >
                    <option value="">Pilih petugas</option>
                    {(data.users || [])
                      .filter(u => u.role === "Petugas")
                      .map(u => (
                        <option key={u.id_pengguna} value={u.id_pengguna}>
                          {u.nama_lengkap}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label>Petugas Keluar</label>
                  <select
                    value={manualForm.id_petugas_keluar}
                    onChange={e => setManualForm(v => ({
                      ...v,
                      id_petugas_keluar: e.target.value
                    }))}
                    required
                  >
                    <option value="">Pilih petugas</option>
                    {(data.users || [])
                      .filter(u => u.role === "Petugas")
                      .map(u => (
                        <option key={u.id_pengguna} value={u.id_pengguna}>
                          {u.nama_lengkap}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="button-row" style={{ justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="btn btn-light"
                  onClick={() => setCreateOpen(false)}
                  disabled={saving}
                >
                  Batal
                </button>

                <button
                  className="btn btn-primary"
                  type="submit"
                  disabled={
                    saving ||
                    !registeredPlate ||
                    !selectedTariff ||
                    !areaId ||
                    !manualForm.waktu_masuk ||
                    !manualForm.waktu_keluar ||
                    !data.users?.some(u => u.role === "Petugas")
                  }
                >
                  {saving ? "Menyimpan..." : "Simpan Transaksi"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editing && (
        <div className="content-card">
          <div className="page-heading-row" style={{ marginBottom: 16 }}>
            <div>
              <h3>
                <Pencil size={17} style={{ verticalAlign: "middle", marginRight: 6 }} />
                Perbarui Transaksi
              </h3>
              <p>
                {editing.id_parkir} · {editing.nomor_polisi} · {editing.nama_area}
              </p>
            </div>

            <button
              type="button"
              className="btn btn-light"
              onClick={() => setEditing(null)}
            >
              <X size={17} /> Batal
            </button>
          </div>

          <form className="inline-form" onSubmit={saveEdit}>
            <div>
              <label>Metode Pembayaran</label>
              <select
                value={paymentMethod}
                onChange={event => setPaymentMethod(event.target.value)}
              >
                <option value="QRIS">QRIS</option>
                <option value="Debit">Debit</option>
              </select>
            </div>

            <button className="btn btn-primary" type="submit" disabled={saving}>
              <CheckCircle2 size={17} />
              {saving ? "Memproses..." : "Simpan & Selesaikan"}
            </button>
          </form>
        </div>
      )}

      {/* AREA YANG AKAN DICETAK */}
      <div className="content-card print-area">
        <div className="print-title" style={{ textAlign: "center", marginBottom: 20 }}>
          <h2 style={{ margin: "0 0 6px" }}>LAPORAN TRANSAKSI PARKIR</h2>
          <p style={{ margin: 0 }}>PK Mall Kagayaki Walk</p>
          <p style={{ margin: "5px 0 0", fontSize: 12 }}>
            Tanggal cetak: {new Date().toLocaleDateString("id-ID")}
          </p>
          <hr style={{ marginTop: 15, border: "1px solid #333" }} />
        </div>

        <div className="page-heading-row" style={{ marginBottom: 16 }}>
          <div>
            <h3>Daftar Transaksi</h3>
            <p>{filteredTransactions.length} transaksi ditemukan</p>
          </div>

          <div
            className="no-print"
            style={{ minWidth: 230, position: "relative" }}
          >
            <Search
              size={17}
              style={{ position: "absolute", left: 11, top: 12, opacity: 0.6 }}
            />

            <input
              aria-label="Cari transaksi"
              placeholder="Cari nopol, ID, area, status..."
              value={keyword}
              onChange={event => setKeyword(event.target.value)}
              style={{ paddingLeft: 36, width: "100%" }}
            />
          </div>
        </div>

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
                <th>Total Tarif</th>
                <th>Pembayaran</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {filteredTransactions.map(transaction => (
                <tr key={transaction.id_transaksi}>
                  <td>{transaction.id_parkir}</td>
                  <td>{transaction.nomor_polisi}</td>
                  <td>{transaction.nama_area || "-"}</td>
                  <td>{transaction.waktu_masuk || "-"}</td>
                  <td>{transaction.waktu_keluar || "-"}</td>
                  <td>{transaction.durasi || "-"}</td>
                  <td>{actions.money(transaction.tarif_total)}</td>
                  <td>{transaction.metode_pembayaran || "-"}</td>

                  <td>
                    <span
                      className={`pill ${
                        transaction.status === "Selesai"
                          ? "pill-green"
                          : "pill-blue"
                      }`}
                    >
                      {transaction.status}
                    </span>
                  </td>

                  <td>
                    {transaction.status === "Masuk" ? (
                      <button
                        className="icon-btn"
                        title="Edit / selesaikan transaksi"
                        onClick={() => startEdit(transaction)}
                      >
                        <Pencil size={16} />
                      </button>
                    ) : (
                      <span className="empty">Selesai</span>
                    )}
                  </td>
                </tr>
              ))}

              {!filteredTransactions.length && (
                <tr>
                  <td colSpan="10" className="empty">
                    Belum ada transaksi yang sesuai.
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
