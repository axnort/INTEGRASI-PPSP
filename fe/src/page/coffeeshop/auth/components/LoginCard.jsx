function LoginCard({
  identifierValue,
  passwordValue,
  errorMessage,
  isSubmitting,
  onIdentifierChange,
  onPasswordChange,
  onSubmit,
  captchaNode = null,
}) {
  return (
    <div className="w-full rounded-2xl border border-[#e5e7eb] bg-white shadow-[0_18px_42px_rgba(15,23,42,0.08)]">
      <div className="border-b border-[#eef2f7] px-7 py-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,var(--brand-primary-500)_0%,#3f7ec5_100%)] shadow-[0_10px_24px_rgba(38,95,156,0.22)]">
            <img
              src="/logo_school.png"
              alt="Logo Sekolah"
              className="h-9 w-9 object-contain"
            />
          </div>
          <div>
            <p className="text-[0.72rem] font-semibold uppercase tracking-[0.22em] text-[var(--brand-secondary-500)]">
              Coffee Shop
            </p>
            <p className="font-['Montserrat'] text-base font-semibold text-[var(--text-high-emphasis)]">
              Portal Operasional SMK BODA
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <span className="inline-flex rounded-full bg-[rgba(38,95,156,0.08)] px-3 py-1 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-[var(--brand-primary-500)]">
            Login Pengguna
          </span>
          <h1 className="mb-0 font-['Montserrat'] text-[1.85rem] font-bold leading-tight text-[var(--text-high-emphasis)] sm:text-[2.1rem]">
            Login ke
            <br />
            Coffee Shop
          </h1>
          <p className="text-sm leading-6 text-[var(--text-low-emphasis)]">
            Masukkan akun siswa atau petugas untuk masuk ke modul operasional Coffee Shop SMK BODA.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <span className="rounded-lg bg-[#f6f7f9] px-3 py-1.5 text-xs font-semibold text-[var(--brand-primary-500)]">
              NIP / NISN
            </span>
            <span className="rounded-lg bg-[#fff7e7] px-3 py-1.5 text-xs font-semibold text-[#9a6700]">
              reCAPTCHA
            </span>
          </div>
        </div>
      </div>

      <div className="px-7 pb-7 pt-6">
        <form className="space-y-5" onSubmit={onSubmit}>
          <label className="block">
            <span className="mb-2 block text-[0.8rem] font-semibold uppercase tracking-[0.12em] text-[var(--text-high-emphasis)]">
              NIP / NISN
            </span>
            <input
              type="text"
              name="identifier"
              value={identifierValue}
              onChange={onIdentifierChange}
              placeholder="Masukkan NIP atau NISN"
              autoComplete="username"
              className="h-12 w-full rounded-xl border border-[#e5e7eb] bg-[#f6f7f9] px-4 text-[0.96rem] text-[var(--text-high-emphasis)] outline-none transition placeholder:text-[#9ca3af] focus:border-[var(--brand-primary-500)] focus:bg-white focus:ring-4 focus:ring-[rgba(38,95,156,0.12)]"
            />
          </label>

          <label className="block">
            <span className="mb-2 block text-[0.8rem] font-semibold uppercase tracking-[0.12em] text-[var(--text-high-emphasis)]">
              Kata Sandi
            </span>
            <input
              type="password"
              name="password"
              value={passwordValue}
              onChange={onPasswordChange}
              placeholder="Masukkan password"
              autoComplete="current-password"
              className="h-12 w-full rounded-xl border border-[#e5e7eb] bg-[#f6f7f9] px-4 text-[0.96rem] text-[var(--text-high-emphasis)] outline-none transition placeholder:text-[#9ca3af] focus:border-[var(--brand-primary-500)] focus:bg-white focus:ring-4 focus:ring-[rgba(38,95,156,0.12)]"
            />
          </label>

          <div className="rounded-xl border border-[#e5e7eb] bg-[#fbfcfd] p-3">
            {captchaNode}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="h-12 w-full rounded-xl bg-[var(--brand-primary-500)] px-4 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(38,95,156,0.22)] transition hover:bg-[var(--brand-primary-600)] disabled:cursor-not-allowed disabled:bg-[#93b2d5] disabled:shadow-none"
          >
            {isSubmitting ? 'Memproses Login...' : 'Login Coffee Shop'}
          </button>
        </form>

        {errorMessage ? (
          <p className="mt-4 whitespace-pre-line rounded-xl border border-[#f5c2c7] bg-[#fff5f5] px-4 py-3 text-sm leading-6 text-[var(--text-alert)]">
            {errorMessage}
          </p>
        ) : null}
      </div>
    </div>
  )
}

export default LoginCard
