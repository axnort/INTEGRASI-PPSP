import { useState } from "react";
import { getApiBaseUrl } from "../../../../../api/sarpras/apiBaseUrl";

const API = getApiBaseUrl();

function validatePassword(pw) {
  const errors = [];
  if (pw.length < 8) errors.push("Minimal 8 karakter");
  if (!/[A-Z]/.test(pw)) errors.push("Mengandung huruf kapital");
  if (!/[a-z]/.test(pw)) errors.push("Mengandung huruf kecil");
  if (!/[0-9]/.test(pw)) errors.push("Mengandung angka");
  if (!/[^A-Za-z0-9]/.test(pw)) errors.push("Mengandung simbol");
  return errors;
}

function StrengthBar({ password }) {
  const score = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  const colors = ["#e53e3e", "#e53e3e", "#f4b51f", "#f4b51f", "#0f9e75"];
  const labels = ["", "Lemah", "Lemah", "Sedang", "Kuat", "Sangat Kuat"];
  return password ? (
    <div style={{ marginTop: 8 }}>
      <div style={{ display: "flex", gap: 4, marginBottom: 4 }}>
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} style={{
            flex: 1, height: 4, borderRadius: 99,
            background: i <= score ? colors[score - 1] : "#e2e8f0",
            transition: "background .3s",
          }} />
        ))}
      </div>
      <span style={{ fontSize: 11, color: score > 0 ? colors[score - 1] : "#94a3b8", fontWeight: 600 }}>
        {labels[score]}
      </span>
    </div>
  ) : null;
}

export default function UbahPassword() {
  const [npp, setNpp] = useState("");
  const [current, setCurrent] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const pwErrors = validatePassword(newPw);
  const mismatch = confirm && newPw !== confirm;

  const handleSubmit = async e => {
    e.preventDefault();
    if (pwErrors.length > 0) { setMsg({ text: "Password tidak memenuhi syarat.", type: "error" }); return; }
    if (newPw !== confirm) { setMsg({ text: "Konfirmasi password tidak cocok.", type: "error" }); return; }
    setLoading(true);
    try {
      const res = await fetch(`${API}/auth/password/change/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ npp, current_password: current, new_password: newPw, new_password_confirmation: confirm }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Gagal");
      setMsg({ text: data.message || "Link konfirmasi dikirim ke email Anda.", type: "success" });
      setNpp(""); setCurrent(""); setNewPw(""); setConfirm("");
    } catch (err) {
      setMsg({ text: err.message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light p-3">
      <div className="card shadow-sm border-0 p-4 w-100">
        <div className="text-center mb-4">
          <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary text-white mb-3"><i className="bi bi-key" aria-hidden="true"></i></div>
          <h1>Ubah Password</h1>
          <p>Masukkan data Anda dan password baru. Link konfirmasi akan dikirim ke email terdaftar.</p>
        </div>

        {msg.text && <div className={`alert ${msg.type === "success" ? "alert-success" : "alert-danger"}`}>{msg.text}</div>}

        <form onSubmit={handleSubmit} className="d-grid gap-3">
          <div className="d-grid gap-2">
            <label>NPP</label>
            <input type="text" value={npp} onChange={e => setNpp(e.target.value)} placeholder="Masukkan NPP" required />
          </div>

          <div className="d-grid gap-2">
            <label>Password Saat Ini</label>
            <div className="input-group">
              <input type={showCurrent ? "text" : "password"} value={current} onChange={e => setCurrent(e.target.value)} placeholder="Password lama" required />
              <button type="button" className="btn btn-outline-secondary" onClick={() => setShowCurrent(v => !v)}>{showCurrent ? "Sembunyikan" : "Lihat"}</button>
            </div>
          </div>

          <div className="d-grid gap-2">
            <label>Password Baru</label>
            <div className="input-group">
              <input type={showNew ? "text" : "password"} value={newPw} onChange={e => setNewPw(e.target.value)} placeholder="Password baru" required />
              <button type="button" className="btn btn-outline-secondary" onClick={() => setShowNew(v => !v)}>{showNew ? "Sembunyikan" : "Lihat"}</button>
            </div>
            <StrengthBar password={newPw} />
            {newPw && pwErrors.length > 0 && (
              <ul className="small text-muted mb-0 ps-3">
                {["Minimal 8 karakter","Mengandung huruf kapital","Mengandung huruf kecil","Mengandung angka","Mengandung simbol"].map(r => (
                  <li key={r} style={{ color: pwErrors.includes(r) ? "#e53e3e" : "#0f9e75" }}>
                    {pwErrors.includes(r) ? "x" : "v"} {r}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="d-grid gap-2">
            <label>Konfirmasi Password Baru</label>
            <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Ulangi password baru" required style={{ borderColor: mismatch ? "#e53e3e" : undefined }} />
            {mismatch && <span className="text-danger small">Password tidak cocok</span>}
          </div>

          <button type="submit" className="btn btn-primary w-100" disabled={loading}>
            {loading ? "Memproses..." : "Kirim Link Konfirmasi"}
          </button>

          <a href="/" className="btn btn-link text-decoration-none">Kembali ke Login</a>
        </form>
      </div>
    </div>
  );
}
