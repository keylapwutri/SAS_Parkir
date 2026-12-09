import React, { useState } from "react";
import {
  ParkingCircle,
  UserRound,
  LockKeyhole
} from "lucide-react";

export default function LoginPage({ onLogin, initialError = "" }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      await onLogin(username.trim(), password);

      setPassword("");
    } catch (error) {
      setError(
        error.message || "Username atau password salah."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-screen">
      <div className="login-panel">

        <div className="login-logo">
          <ParkingCircle size={38} />
        </div>

        <h1>PK Mall Kagayaki Walk</h1>

        <p className="login-desc">
          Sistem Informasi Manajemen Parkir
        </p>

        <form onSubmit={submit} className="login-form">

          <label>Username</label>

          <div className="login-input">
            <UserRound size={18} />

            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Masukkan username"
              required
            />
          </div>

          <label>Password</label>

          <div className="login-input">
            <LockKeyhole size={18} />

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password"
              required
            />
          </div>

          {error && (
            <p className="error-text">{error}</p>
          )}

          <button
            type="submit"
            className="btn btn-primary login-submit"
            disabled={loading}
          >
            {loading ? "Memproses..." : "Masuk"}
          </button>

        </form>

        <p className="login-foot">
          © 2026 PK Mall Kagayaki Walk
        </p>

      </div>
    </div>
  );
}