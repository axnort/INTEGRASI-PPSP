import { useState } from 'react'
import { Navigate } from 'react-router'
import { Card, CardBody } from '../../../components/ui/Card.jsx'
import Button from '../../../components/ui/Button.jsx'
import FormInput from '../../../components/ui/FormInput.jsx'
import Modal from '../../../components/ui/Modal.jsx'
import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import { useAlert } from '../../../hooks/useAlert.js'

const ROLE_LABELS = {
  kitchen: 'Kitchen',
  kasir: 'Kasir',
  barista: 'Barista',
  waiter: 'Waiter',
  guru_pendamping: 'Guru Pendamping',
  guru_koordinator: 'Guru Koordinator',
}

const STATUS_LABELS = {
  hadir: 'Hadir',
  izin: 'Izin',
  sakit: 'Sakit',
  alpha: 'Alpha',
  belum_hadir: 'Belum Hadir',
  pending: 'Menunggu',
}

const getInitials = (name) =>
  String(name || 'CS')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

const formatDate = (value) => {
  if (!value) return '-'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

const normalizeStatusLabel = (value) => {
  const key = String(value || '').trim().toLowerCase()

  if (!key) return 'Belum Presensi'

  return STATUS_LABELS[key] || key.replace(/_/g, ' ')
}

function ProfileField({ label, value, isMonospace = false, isLink = false, href = '#' }) {
  return (
    <div className="d-flex flex-column border-bottom border-light pb-2">
      <span className="text-secondary small fw-medium mb-1" style={{ fontSize: 12 }}>
        {label}
      </span>
      {isLink && value ? (
        <a
          href={href}
          className="text-primary fw-bold text-decoration-none hover:underline text-truncate"
          style={{ fontSize: 14 }}
        >
          {value}
        </a>
      ) : (
        <span className={`text-dark fw-bold ${isMonospace ? 'font-monospace' : ''}`} style={{ fontSize: 14 }}>
          {value || '-'}
        </span>
      )}
    </div>
  )
}

function ScheduleCard({ schedule }) {
  const roleLabel = schedule?.role_label || ROLE_LABELS[schedule?.role_key] || '-'

  return (
    <div className="rounded border border-slate-200 bg-white p-3 shadow-sm">
      <div className="d-flex align-items-start justify-content-between gap-3">
        <div>
          <p className="mb-1 text-xs fw-semibold text-secondary">Jadwal #{schedule?.id_jadwal || '-'}</p>
          <h6 className="mb-1 fw-bold text-dark">{roleLabel}</h6>
          <p className="mb-0 text-sm text-secondary">{formatDate(schedule?.tanggal)}</p>
        </div>
        <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-2">
          {normalizeStatusLabel(schedule?.status_presensi)}
        </span>
      </div>
    </div>
  )
}

function Profile() {
  const { user, actor, access, role, loading, isAuthenticated, changePassword } = useCoffeeshopAuth()
  const alert = useAlert()
  const [activeTab, setActiveTab] = useState('profil')
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false)
  const [passwordFormData, setPasswordFormData] = useState({
    current_password: '',
    new_password: '',
    new_password_confirmation: '',
  })
  const [isPasswordSubmitting, setIsPasswordSubmitting] = useState(false)
  const [validationErrors, setValidationErrors] = useState({})
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const profile = user || actor || {}
  const schedules = Array.isArray(access?.jadwal_hari_ini) ? access.jadwal_hari_ini : []
  const roleLabel = ROLE_LABELS[role] || schedules[0]?.role_label || 'Coffee Shop User'
  const actorName = profile?.name || profile?.nama || profile?.username || 'Pengguna Coffee Shop'
  const actorType = profile?.actor_type === 'siswa' ? 'Siswa' : profile?.actor_type === 'karyawan' ? 'Karyawan' : '-'

  const displayGender = profile?.gender === 'L' ? 'Laki-laki' : profile?.gender === 'P' ? 'Perempuan' : profile?.gender || '-'
  const tempatTanggalLahir = [
    profile?.tempat_lahir,
    profile?.tanggal_lahir ? formatDate(profile.tanggal_lahir) : null,
  ].filter(Boolean).join(', ') || '-'

  const alamat = profile?.alamat || {}
  const buildAddress = (addr = {}) => {
    return [
      addr.jalan,
      addr.kelurahan,
      addr.kecamatan,
      addr.kota_kabupaten,
      addr.provinsi,
    ].filter(Boolean).join(', ') || addr.jalan || '-'
  }
  const rtRw = alamat.rt || alamat.rw ? [alamat.rt, alamat.rw].filter(Boolean).join(' / ') : '-'

  if (loading) {
    return (
      <div className="d-flex min-vh-100 align-items-center justify-content-center bg-light">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Memuat...</span>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) return <Navigate to="/coffeeshop/login" replace />

  const handlePasswordChange = (event) => {
    const { name, value } = event.target
    setPasswordFormData((current) => ({ ...current, [name]: value }))
  }

  const resetPasswordState = () => {
    setPasswordFormData({
      current_password: '',
      new_password: '',
      new_password_confirmation: '',
    })
    setValidationErrors({})
    setErrorMsg('')
    setSuccessMsg('')
  }

  const closePasswordModal = () => {
    if (isPasswordSubmitting) return
    setIsPasswordModalOpen(false)
    resetPasswordState()
  }

  const submitPassword = async (event) => {
    event.preventDefault()
    setValidationErrors({})
    setErrorMsg('')
    setSuccessMsg('')

    if (passwordFormData.new_password !== passwordFormData.new_password_confirmation) {
      setValidationErrors({
        new_password_confirmation: ['Konfirmasi password baru tidak cocok.'],
      })
      return
    }

    const confirmed = await alert.confirm({
      title: 'Ubah Password',
      message: 'Apakah Anda yakin ingin mengubah password akun Coffee Shop?',
      confirmText: 'Ya, Ubah',
      confirmClassName: 'btn-primary',
    })

    if (!confirmed) return

    setIsPasswordSubmitting(true)

    try {
      const result = await changePassword(passwordFormData)
      const message = result?.message || 'Password berhasil diubah.'

      alert.success(message)
      setSuccessMsg(message)
      setPasswordFormData({
        current_password: '',
        new_password: '',
        new_password_confirmation: '',
      })

      window.setTimeout(() => {
        setIsPasswordModalOpen(false)
        setSuccessMsg('')
      }, 1200)
    } catch (error) {
      if (error?.data?.errors) {
        setValidationErrors(error.data.errors)
      }
      setErrorMsg(error?.message || 'Terjadi kesalahan sistem saat mengubah password.')
    } finally {
      setIsPasswordSubmitting(false)
    }
  }

  return (
    <div className="pb-5 w-100">
      <div className="row g-4" style={{ gap: 0 }}>
        <div className="col-12 col-lg-4">
          <div>
            <Card className="shadow-sm border-0" style={{ borderRadius: 8, overflow: 'hidden' }}>
              <CardBody className="p-0">
                <div className="position-relative text-center pb-4">
                  <div
                    style={{
                      height: 110,
                      background: 'linear-gradient(135deg, var(--brand-primary-500) 0%, #1f6f8b 100%)',
                    }}
                  />
                  <div style={{ marginTop: -55 }} className="position-relative z-2">
                    <div
                      className="rounded-circle border border-4 border-white shadow bg-primary d-inline-flex align-items-center justify-content-center text-white fw-bold"
                      style={{ width: 110, height: 110, fontSize: 34 }}
                    >
                      {getInitials(actorName)}
                    </div>
                  </div>

                  <h5 className="mt-3 mb-1 fw-bold text-dark px-3">{actorName}</h5>
                  <p className="text-secondary mb-2 small font-monospace">{profile?.nisn || profile?.nip || profile?.username || profile?.id || '-'}</p>

                  <div className="d-flex justify-content-center flex-wrap gap-1 px-3 mb-3">
                    <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-1 text-xs">
                      {roleLabel}
                    </span>
                    {profile?.actor_type === 'siswa' && profile?.program_keahlian && (
                      <span className="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-1 text-xs">
                        {profile.program_keahlian}
                      </span>
                    )}
                    {profile?.actor_type === 'siswa' && profile?.kelas_aktif?.kode_kelas && (
                      <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-1 text-xs">
                        {profile.kelas_aktif.kode_kelas}
                      </span>
                    )}
                    <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-1 text-xs">
                      {actorType}
                    </span>
                  </div>

                  <div className="px-4 mt-4">
                    <Button
                      onClick={() => setIsPasswordModalOpen(true)}
                      variant="outline"
                      className="w-100 d-flex justify-content-center align-items-center gap-2"
                      style={{ borderRadius: 8 }}
                    >
                      <i className="bi bi-key-fill" />
                      Ubah Password
                    </Button>
                  </div>
                </div>
              </CardBody>
            </Card>
          </div>
        </div>

        <div className="col-12 col-lg-8">
          <div>
            <Card className="shadow-sm border-0" style={{ borderRadius: 8 }}>
              <div className="card-header bg-white border-bottom-0 p-0">
                <ul className="nav nav-tabs px-3 pt-2 border-bottom-0" role="tablist">
                  <li className="nav-item" role="presentation">
                    <button
                      className={`nav-link fw-bold d-flex align-items-center gap-2 px-3 py-2 border-0 ${activeTab === 'profil' ? 'text-primary active' : 'text-secondary bg-transparent'}`}
                      onClick={() => setActiveTab('profil')}
                      type="button"
                      style={{
                        borderRadius: 0,
                        borderBottom: activeTab === 'profil' ? '3px solid var(--brand-primary-500)' : '3px solid transparent',
                        color: activeTab === 'profil' ? 'var(--brand-primary-600)' : '#64748b',
                        fontSize: 15,
                      }}
                    >
                      <i className="bi bi-person-vcard-fill" />
                      {profile?.actor_type === 'siswa' ? 'Profil Siswa' : profile?.actor_type === 'karyawan' ? 'Profil Karyawan' : 'Informasi Akun'}
                    </button>
                  </li>
                  {(profile?.actor_type === 'siswa' || profile?.actor_type === 'karyawan') && (
                    <li className="nav-item" role="presentation">
                      <button
                        className={`nav-link fw-bold d-flex align-items-center gap-2 px-3 py-2 border-0 ${activeTab === 'alamat' ? 'text-primary active' : 'text-secondary bg-transparent'}`}
                        onClick={() => setActiveTab('alamat')}
                        type="button"
                        style={{
                          borderRadius: 0,
                          borderBottom: activeTab === 'alamat' ? '3px solid var(--brand-primary-500)' : '3px solid transparent',
                          color: activeTab === 'alamat' ? 'var(--brand-primary-600)' : '#64748b',
                          fontSize: 15,
                        }}
                      >
                        <i className="bi bi-geo-alt-fill" />
                        Alamat
                      </button>
                    </li>
                  )}
                  <li className="nav-item" role="presentation">
                    <button
                      className={`nav-link fw-bold d-flex align-items-center gap-2 px-3 py-2 border-0 ${activeTab === 'jadwal' ? 'text-primary active' : 'text-secondary bg-transparent'}`}
                      onClick={() => setActiveTab('jadwal')}
                      type="button"
                      style={{
                        borderRadius: 0,
                        borderBottom: activeTab === 'jadwal' ? '3px solid var(--brand-primary-500)' : '3px solid transparent',
                        color: activeTab === 'jadwal' ? 'var(--brand-primary-600)' : '#64748b',
                        fontSize: 15,
                      }}
                    >
                      <i className="bi bi-calendar-week-fill" />
                      Jadwal Hari Ini
                    </button>
                  </li>
                </ul>
              </div>

              <CardBody className="p-4 bg-white" style={{ borderTop: '1px solid #f1f5f9' }}>
                {activeTab === 'profil' && (
                  <div>
                    <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom border-light">
                      <i className="bi bi-person-vcard text-primary fs-5" />
                      <h5 className="mb-0 fw-bold text-dark" style={{ fontSize: 15 }}>
                        {profile?.actor_type === 'siswa' ? 'Profil Siswa' : profile?.actor_type === 'karyawan' ? 'Profil Karyawan' : 'Informasi Akun Coffee Shop'}
                      </h5>
                    </div>
                    {profile?.actor_type === 'siswa' ? (
                      <div className="row g-3" style={{ gap: 0 }}>
                        <div className="col-12 col-md-6">
                          <div className="d-flex flex-column gap-3">
                            <ProfileField label="NISN" value={profile?.nisn} isMonospace />
                            <ProfileField label="Nama Siswa" value={actorName} />
                            <ProfileField label="Program Keahlian" value={profile?.program_keahlian} />
                            <ProfileField label="Kode Kelas" value={profile?.kelas_aktif?.kode_kelas} />
                            <ProfileField label="Tempat, Tanggal Lahir" value={tempatTanggalLahir} />
                          </div>
                        </div>
                        <div className="col-12 col-md-6">
                          <div className="d-flex flex-column gap-3">
                            <ProfileField label="Gender" value={displayGender} />
                            <ProfileField label="Golongan Darah" value={profile?.golongan_darah} />
                            <ProfileField label="Nomor HP" value={profile?.no_hp} />
                            <ProfileField label="Email" value={profile?.email} isLink href={`mailto:${profile?.email}`} />
                          </div>
                        </div>
                      </div>
                    ) : profile?.actor_type === 'karyawan' ? (
                      <div className="row g-3" style={{ gap: 0 }}>
                        <div className="col-12 col-md-6">
                          <div className="d-flex flex-column gap-3">
                            <ProfileField label="NIP" value={profile?.nip} isMonospace />
                            <ProfileField label="Nama Karyawan" value={actorName} />
                            <ProfileField label="Status Kepegawaian" value={profile?.status_kepegawaian} />
                            <ProfileField label="Jabatan Fungsional" value={profile?.jabatan_fungsional} />
                            <ProfileField label="Tempat, Tanggal Lahir" value={tempatTanggalLahir} />
                          </div>
                        </div>
                        <div className="col-12 col-md-6">
                          <div className="d-flex flex-column gap-3">
                            <ProfileField label="Gender" value={displayGender} />
                            <ProfileField label="Nomor HP" value={profile?.no_hp} />
                            <ProfileField label="Email" value={profile?.email} isLink href={`mailto:${profile?.email}`} />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="row g-3" style={{ gap: 0 }}>
                        <div className="col-12 col-md-6">
                          <div className="d-flex flex-column gap-3">
                            <ProfileField label="Nama" value={actorName} />
                            <ProfileField label="Tipe Akun" value={actorType} />
                            <ProfileField label="Username" value={profile?.username} isMonospace />
                          </div>
                        </div>
                        <div className="col-12 col-md-6">
                          <div className="d-flex flex-column gap-3">
                            <ProfileField label="Role Aktif" value={roleLabel} />
                            <ProfileField label="Tanggal Login Role" value={formatDate(access?.login_date)} />
                            <ProfileField label="ID Akun" value={profile?.id} isMonospace />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'alamat' && (profile?.actor_type === 'siswa' || profile?.actor_type === 'karyawan') && (
                  <div>
                    <div className="d-flex align-items-center gap-2 mb-3 pb-2 border-bottom border-light">
                      <i className="bi bi-geo-alt-fill text-primary fs-5" />
                      <h5 className="mb-0 fw-bold text-dark" style={{ fontSize: 15 }}>
                        {profile?.actor_type === 'siswa' ? 'Alamat Siswa' : 'Alamat Karyawan'}
                      </h5>
                    </div>
                    {profile?.actor_type === 'siswa' ? (
                      <div className="row g-3" style={{ gap: 0 }}>
                        <div className="col-12 col-md-6">
                          <div className="d-flex flex-column gap-3">
                            <ProfileField label="Alamat Lengkap" value={buildAddress(alamat)} />
                            <ProfileField label="RT / RW" value={rtRw} />
                          </div>
                        </div>
                        <div className="col-12 col-md-6">
                          <div className="d-flex flex-column gap-3">
                            <ProfileField label="Kode Pos" value={alamat.kode_pos} />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="row g-3" style={{ gap: 0 }}>
                        <div className="col-12">
                          <div className="d-flex flex-column gap-3">
                            <ProfileField label="Alamat Lengkap" value={alamat.jalan} />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'jadwal' && (
                  <div>
                    <div className="d-flex align-items-center justify-content-between gap-3 mb-3 pb-2 border-bottom border-light">
                      <div className="d-flex align-items-center gap-2">
                        <i className="bi bi-calendar-week text-primary fs-5" />
                        <h5 className="mb-0 fw-bold text-dark" style={{ fontSize: 15 }}>
                          {role === 'guru_koordinator' ? 'Akses Pengawasan Koordinator' : 'Informasi Jadwal Akun'}
                        </h5>
                      </div>
                      {role !== 'guru_koordinator' && (
                        <span className="badge bg-light text-secondary border rounded-pill px-3 py-2">
                          {schedules.length} jadwal
                        </span>
                      )}
                    </div>

                    {schedules.length > 0 ? (
                      <div className="d-flex flex-column gap-3">
                        {schedules.map((schedule, index) => (
                          <ScheduleCard key={schedule?.id_jadwal || index} schedule={schedule} />
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-5">
                        {role === 'guru_koordinator' ? (
                          <>
                            <i className="bi bi-shield-fill-check text-primary" style={{ fontSize: '3rem', opacity: 0.85 }} />
                            <p className="text-dark fw-bold mt-3 mb-1" style={{ fontSize: 16 }}>
                              Akses Supervisi Aktif
                            </p>
                            <p className="text-secondary mb-0 mx-auto px-4 small" style={{ maxWidth: '480px' }}>
                              Sebagai Guru Koordinator, Anda memiliki hak akses penuh untuk mengelola, memantau seluruh jadwal presensi, serta melihat rekapitulasi penilaian kinerja siswa di Coffee Shop.
                            </p>
                          </>
                        ) : role === 'guru_pendamping' ? (
                          <>
                            <i className="bi bi-clipboard2-check text-success" style={{ fontSize: '3rem', opacity: 0.85 }} />
                            <p className="text-dark fw-bold mt-3 mb-1" style={{ fontSize: 16 }}>
                              Akses Pendampingan Aktif
                            </p>
                            <p className="text-secondary mb-0 mx-auto px-4 small" style={{ maxWidth: '480px' }}>
                              Sebagai Guru Pendamping, tugas Anda adalah memantau dan melakukan input nilai kinerja harian untuk siswa yang bertugas di Coffee Shop hari ini.
                            </p>
                          </>
                        ) : profile?.actor_type === 'siswa' ? (
                          <>
                            <i className="bi bi-calendar-x text-secondary" style={{ fontSize: '3rem', opacity: 0.5 }} />
                            <p className="text-dark fw-bold mt-3 mb-1" style={{ fontSize: 16 }}>
                              Tidak Ada Jadwal Hari Ini
                            </p>
                            <p className="text-secondary mb-0 mx-auto px-4 small" style={{ maxWidth: '480px' }}>
                              Anda tidak memiliki jadwal tugas aktif di Coffee Shop untuk hari ini. Silakan hubungi Guru Koordinator jika Anda dijadwalkan bertugas.
                            </p>
                          </>
                        ) : (
                          <>
                            <i className="bi bi-calendar-x text-secondary" style={{ fontSize: '2.5rem', opacity: 0.35 }} />
                            <p className="text-secondary mt-2 mb-0 small">
                              Belum ada jadwal Coffee Shop aktif untuk akun ini hari ini.
                            </p>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      </div>

      <Modal
        isOpen={isPasswordModalOpen}
        onClose={closePasswordModal}
        title="Ubah Password"
        subtitle="Gunakan password baru yang kuat untuk akun Coffee Shop."
        maxWidth="450px"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={closePasswordModal}
              disabled={isPasswordSubmitting}
            >
              Batal
            </Button>
            <Button
              type="submit"
              form="coffeeshopPasswordForm"
              disabled={isPasswordSubmitting}
            >
              {isPasswordSubmitting ? 'Menyimpan...' : 'Simpan Password'}
            </Button>
          </>
        }
      >
        <form id="coffeeshopPasswordForm" onSubmit={submitPassword}>
          {errorMsg && (
            <div className="p-2 text-sm text-danger bg-danger-subtle border border-danger-subtle rounded d-flex align-items-start gap-2 mb-3">
              <i className="bi bi-exclamation-triangle-fill" />
              <span>{errorMsg}</span>
            </div>
          )}
          {successMsg && (
            <div className="p-2 text-sm text-success bg-success-subtle border border-success-subtle rounded d-flex align-items-start gap-2 mb-3">
              <i className="bi bi-check-circle-fill" />
              <span>{successMsg}</span>
            </div>
          )}

          <FormInput
            label="Password Lama"
            type="password"
            name="current_password"
            value={passwordFormData.current_password}
            onChange={handlePasswordChange}
            required
            placeholder="Masukkan password saat ini"
            error={validationErrors.current_password}
          />

          <FormInput
            label="Password Baru"
            type="password"
            name="new_password"
            value={passwordFormData.new_password}
            onChange={handlePasswordChange}
            required
            placeholder="Buat password baru"
            error={validationErrors.new_password}
          />

          <FormInput
            label="Konfirmasi Password Baru"
            type="password"
            name="new_password_confirmation"
            value={passwordFormData.new_password_confirmation}
            onChange={handlePasswordChange}
            required
            placeholder="Ketik ulang password baru"
            error={validationErrors.new_password_confirmation}
          />
        </form>
      </Modal>
    </div>
  )
}

export default Profile
