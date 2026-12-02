import React from "react";

export default function LogAktivitasOwner({ data }) {
  const loginLogs = data.logs.filter(
    (l) => /login|logout/i.test(l.aktivitas)
  );

  return (
    <div>
      <div className="page-heading">
        <h1>Aktivitas Login</h1>

        <p>
          Owner dapat melihat riwayat login dan logout pengguna.
        </p>
      </div>

      <div className="content-card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID Log</th>
                <th>Nama Pengguna</th>
                <th>Username</th>
                <th>Aktivitas</th>
                <th>Waktu</th>
              </tr>
            </thead>

            <tbody>
              {loginLogs.map((l) => {
                const u = data.users.find(
                  (x) => x.id === l.id_pengguna
                );

                return (
                  <tr key={l.id}>
                    <td>{l.id}</td>

                    <td>
                      {u?.nama_lengkap || "-"}
                    </td>

                    <td>
                      {u?.nama_pengguna || "-"}
                    </td>

                    <td>{l.aktivitas}</td>

                    <td>{l.waktu_aktivitas}</td>
                  </tr>
                );
              })}

              {!loginLogs.length && (
                <tr>
                  <td colSpan="5" className="empty">
                    Belum ada aktivitas login.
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