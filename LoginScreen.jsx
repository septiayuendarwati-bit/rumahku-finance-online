import { useState } from "react";

export default function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    const cleanUser = username.trim().toLowerCase();
    const cleanPass = password.trim();

    if (cleanUser === "septi" && cleanPass === "1212") {
      onLogin();
    } else {
      setError("Username atau password salah.");
    }
  }

  return (
    <div className="login-wrapper">
      <form className="glass-card login-card" onSubmit={handleSubmit}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "4px" }}>
          <img
            src="/logo.png"
            alt="Logo SAE Finance"
            style={{ width: "44px", height: "44px", borderRadius: "12px", objectFit: "cover" }}
          />
          <div>
            <span style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "2px", color: "var(--muted)" }}>
              KEUANGAN KELUARGA
            </span>
            <h2 style={{ margin: 0, fontSize: "20px" }}>SAE Finance</h2>
          </div>
        </div>

        <p style={{ margin: "0 0 4px", fontSize: "13px", color: "var(--muted)" }}>
          Masukkan username dan password untuk membuka ruang keuangan Anda.
        </p>

        <input
          type="text"
          autoComplete="username"
          placeholder="Username"
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            setError("");
          }}
          required
        />

        <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
          <input
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError("");
            }}
            style={{ width: "100%", paddingRight: "42px" }}
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
            style={{
              position: "absolute",
              right: "8px",
              padding: "4px 6px",
              background: "transparent",
              color: "var(--muted)",
              fontSize: "12px",
              fontWeight: 600,
            }}
          >
            {showPassword ? "Tutup" : "Lihat"}
          </button>
        </div>

        {error && <span className="error-text">{error}</span>}
        <button type="submit">Buka Aplikasi →</button>

        <small style={{ textAlign: "center", fontSize: "11px", color: "var(--muted)", marginTop: "4px" }}>
          🔒 Otomatis terkunci jika 5 menit tidak digunakan
        </small>
      </form>
    </div>
  );
}
