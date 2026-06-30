import { useEffect, useRef, useState } from "react";
import { getCaptcha, login, requestPasswordChange } from "../../../../../api/sarpras/authApi";

function validatePassword(pw) {
  const errors = [];
  if (pw.length < 8) errors.push("Minimal 8 karakter");
  if (!/[A-Z]/.test(pw)) errors.push("Mengandung huruf kapital");
  if (!/[a-z]/.test(pw)) errors.push("Mengandung huruf kecil");
  if (!/[0-9]/.test(pw)) errors.push("Mengandung angka");
  if (!/[^A-Za-z0-9]/.test(pw)) errors.push("Mengandung simbol");
  return errors;
}

export default function UserLogin({ onLoginSuccess }) {
  const [npp, setNpp] = useState("");
  const [password, setPassword] = useState("");
  const [captchaId, setCaptchaId] = useState("");
  const [captchaSvg, setCaptchaSvg] = useState("");
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loadingCaptcha, setLoadingCaptcha] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [showResetForm, setShowResetForm] = useState(false);
  const [resetNpp, setResetNpp] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState("");
  const [resetCaptchaId, setResetCaptchaId] = useState("");
  const [resetCaptchaSvg, setResetCaptchaSvg] = useState("");
  const [resetCaptchaAnswer, setResetCaptchaAnswer] = useState("");
  const [resetLoadingCaptcha, setResetLoadingCaptcha] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [alertMessage, setAlertMessage] = useState("");
  const [alertType, setAlertType] = useState("error");
  const [alertVisible, setAlertVisible] = useState(false);
  const alertTimerRef = useRef(null);

  const resetPwErrors = validatePassword(resetNewPassword);
  const resetPwMismatch = resetConfirmPassword && resetNewPassword !== resetConfirmPassword;

  const showAlert = (message, type = "error") => {
    if (alertTimerRef.current) {
      clearTimeout(alertTimerRef.current);
    }

    setAlertMessage(message);
    setAlertType(type);
    setAlertVisible(true);

    alertTimerRef.current = setTimeout(() => {
      setAlertVisible(false);
      alertTimerRef.current = null;
    }, 2200);
  };

  const stripCaptchaBackground = (base64Svg) => {
    if (!base64Svg) {
      return "";
    }

    try {
      const rawSvg = atob(base64Svg);
      const cleanedSvg = rawSvg
        .replace(/fill="#f9f9f9"/gi, 'fill="transparent"')
        .replace(/fill="#fff"/gi, 'fill="transparent"')
        .replace(/<rect[^>]*fill="transparent"[^>]*\/>/gi, "");

      return btoa(cleanedSvg);
    } catch (error) {
      return base64Svg;
    }
  };

  const loadCaptcha = async () => {
    setLoadingCaptcha(true);
    setErrorMessage("");

    try {
      const response = await getCaptcha();
      const payload = response?.data || response;

      setCaptchaId(payload?.captcha_id || "");
      setCaptchaSvg(stripCaptchaBackground(payload?.captcha_svg || ""));
      setCaptchaAnswer("");
    } catch (error) {
      setCaptchaId("");
      setCaptchaSvg("");
      setErrorMessage("Captcha gagal dimuat. Coba refresh captcha.");
    } finally {
      setLoadingCaptcha(false);
    }
  };

  useEffect(() => {
    loadCaptcha();

    return () => {
      if (alertTimerRef.current) {
        clearTimeout(alertTimerRef.current);
      }
    };
  }, []);

  const loadResetCaptcha = async () => {
    setResetLoadingCaptcha(true);

    try {
      const response = await getCaptcha();
      const payload = response?.data || response;

      setResetCaptchaId(payload?.captcha_id || "");
      setResetCaptchaSvg(stripCaptchaBackground(payload?.captcha_svg || ""));
      setResetCaptchaAnswer("");
    } catch (error) {
      setResetCaptchaId("");
      setResetCaptchaSvg("");
      showAlert("Captcha reset password gagal dimuat.");
    } finally {
      setResetLoadingCaptcha(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!npp.trim() || !password || !captchaAnswer.trim() || !captchaId) {
      setErrorMessage("NPP, password, dan captcha wajib diisi.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await login({
        npp: npp.trim(),
        password,
        captcha_id: captchaId,
        captcha_answer: captchaAnswer.trim(),
      });

      const token = response?.access_token || "";
      if (token) {
        localStorage.setItem("access_token", token);
        localStorage.setItem("token_type", response?.token_type || "Bearer");
        localStorage.setItem("npp", npp.trim());
        localStorage.setItem("auth_last_activity", String(Date.now()));

        if (typeof onLoginSuccess === "function") {
          onLoginSuccess(token);
        }
      }

      setSuccessMessage(response?.message || "Login berhasil.");
    } catch (error) {
      const rawMessage = (error?.response?.data?.message || "").toLowerCase();
      let uiMessage = "NPP atau Kata Sandi salah";

      if (rawMessage.includes("captcha") && !rawMessage.includes("npp") && !rawMessage.includes("password")) {
        uiMessage = "Captcha tidak valid";
      }

      setErrorMessage(uiMessage);
      showAlert(uiMessage);
      await loadCaptcha();
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();

    if (!resetNpp.trim() || !resetNewPassword || !resetConfirmPassword || !resetCaptchaId || !resetCaptchaAnswer.trim()) {
      showAlert("Semua field reset password wajib diisi.");
      return;
    }

    if (resetPwErrors.length > 0) {
      showAlert("Password baru belum memenuhi syarat keamanan.");
      return;
    }

    if (resetPwMismatch) {
      showAlert("Konfirmasi password baru tidak cocok.");
      return;
    }

    setResetLoading(true);

    try {
      const response = await requestPasswordChange({
        npp: resetNpp.trim(),
        captcha_id: resetCaptchaId,
        captcha_answer: resetCaptchaAnswer.trim(),
        new_password: resetNewPassword,
        new_password_confirmation: resetConfirmPassword,
      });

      showAlert(response?.message || "Link konfirmasi perubahan password berhasil dikirim.", "success");

      setResetNewPassword("");
      setResetConfirmPassword("");
      await loadResetCaptcha();
    } catch (error) {
      showAlert(error?.response?.data?.message || "Gagal mengirim permintaan reset password.");
      await loadResetCaptcha();
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light p-3">
      {alertVisible ? (
        <div className={`alert-floating ${alertType === "success" ? "success" : "error"}`} role="alert" aria-live="assertive">
          {alertMessage}
        </div>
      ) : null}

      <div className="card shadow-sm border-0 overflow-hidden w-100">
        <div className="bg-primary text-white p-4">
          <div className="brand-wrap">
            <div className="logo-box"><i className="bi bi-shield-lock" aria-hidden="true"></i></div>
            <div>
              <h2>Halaman Login</h2>
              <p>SMK BOPKRI 2 Yogyakarta</p>
            </div>
          </div>

          <h1 className="sarpras-title">SARPRAS</h1>
        </div>

        <div className="p-4">
          <h2>{showResetForm ? "Reset Password" : "Selamat Datang"}</h2>
          <p className="subtitle">
            {showResetForm
              ? "Masukkan data akun untuk mengirim link konfirmasi perubahan password ke email terdaftar."
              : "Masuk untuk mengelola inventaris, peminjaman, pembelian, dan laporan sarpras sekolah."}
          </p>

          {!showResetForm ? (
            <>
              <form className="d-grid gap-3" onSubmit={handleSubmit}>
                <div className="col-md-6">
                  <label>NPP</label>
                  <div className="input-wrapper">
                    <input
                      type="text"
                      value={npp}
                      onChange={(event) => setNpp(event.target.value)}
                      placeholder="Masukkan NPP"
                      autoComplete="username"
                    />
                  </div>
                </div>

                <div className="col-md-6">
                  <label>Kata Sandi</label>
                  <div className="input-wrapper">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Masukkan Kata Sandi"
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword((value) => !value)}
                    >
                      {showPassword ? "Sembunyikan" : "Lihat"}
                    </button>
                  </div>
                </div>

                <div className="col-md-6">
                  <label>Captcha</label>

                  <div className="captcha-row">
                    <div className="captcha-box">
                      {captchaSvg ? (
                        <img
                          src={`data:image/svg+xml;base64,${captchaSvg}`}
                          alt="captcha"
                          className="captcha-image"
                        />
                      ) : (
                        <span>{loadingCaptcha ? "Memuat..." : "Captcha"}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="captcha-refresh"
                      title="Refresh captcha"
                      onClick={loadCaptcha}
                      disabled={loadingCaptcha || submitting}
                    >
                      ?
                    </button>
                  </div>

                  <div className="input-wrapper captcha-input">
                    <input
                      type="text"
                      placeholder="Masukkan captcha"
                      value={captchaAnswer}
                      onChange={(event) => setCaptchaAnswer(event.target.value)}
                    />
                  </div>
                </div>

                {errorMessage ? <p className="form-error">{errorMessage}</p> : null}
                {successMessage ? <p className="form-success">{successMessage}</p> : null}

                <button type="submit" className="btn btn-primary w-100" disabled={submitting}>
                  {submitting ? "Memproses..." : "Masuk"}
                </button>
              </form>

              <button
                type="button"
                className="reset-toggle"
                onClick={() => {
                  setShowResetForm(true);
                  loadResetCaptcha();
                }}
              >
                Lupa Password? Reset di sini
              </button>
            </>
          ) : (
            <div className="reset-section">
              <form className="reset-form" onSubmit={handleResetPassword}>
                <div className="col-md-6">
                  <label>NPP</label>
                  <div className="input-wrapper">
                    <input
                      type="text"
                      value={resetNpp}
                      onChange={(event) => setResetNpp(event.target.value)}
                      placeholder="Masukkan NPP"
                    />
                  </div>
                </div>

                <div className="col-md-6">
                  <label>Password Baru</label>
                  <div className="input-wrapper">
                    <input
                      type="password"
                      value={resetNewPassword}
                      onChange={(event) => setResetNewPassword(event.target.value)}
                      placeholder="Masukkan password baru"
                    />
                  </div>
                </div>

                <div className="col-md-6">
                  <label>Konfirmasi Password Baru</label>

                  <div className="input-wrapper">
                    <input
                      type="password"
                      value={resetConfirmPassword}
                      onChange={(event) => setResetConfirmPassword(event.target.value)}
                      placeholder="Ulangi password baru"
                    />
                  </div>
                </div>

                <div className="col-md-6">
                  <label>Captcha</label>

                  <div className="captcha-row">
                    <div className="captcha-box">
                      {resetCaptchaSvg ? (
                        <img
                          src={`data:image/svg+xml;base64,${resetCaptchaSvg}`}
                          alt="captcha reset password"
                          className="captcha-image"
                        />
                      ) : (
                        <span>{resetLoadingCaptcha ? "Memuat..." : "Captcha"}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="captcha-refresh"
                      title="Refresh captcha"
                      onClick={loadResetCaptcha}
                      disabled={resetLoadingCaptcha || resetLoading}
                    >
                      ?
                    </button>
                  </div>

                  <div className="input-wrapper captcha-input">
                    <input
                      type="text"
                      placeholder="Masukkan captcha"
                      value={resetCaptchaAnswer}
                      onChange={(event) => setResetCaptchaAnswer(event.target.value)}
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn-primary w-100" disabled={resetLoading}>
                  {resetLoading ? "Memproses..." : "Kirim Link Konfirmasi"}
                </button>

                <button
                  type="button"
                  className="reset-toggle"
                  onClick={() => {
                    setShowResetForm(false);
                  }}
                >
                  Kembali ke Login
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
