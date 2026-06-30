import { useEffect, useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { useAlert } from '../../../hooks/useAlert.js'
import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import {
  getNilaiKinerjaByIdRequest,
  updateNilaiKinerjaRequest,
  verifyNilaiKinerjaRequest,
} from '../../../api/coffeeshop/nilai-kinerja-api.js'
import {
  calculateFinalScore,
  cloneScores,
  formatDisplayDate,
  getCompetencySectionsForRole,
  getPendampingAssessmentReferences,
  savePendampingDraft,
  submitPendampingAssessment,
  getCapaianLabel,
} from './services/nilaiKinerjaService'
import { PenilaianActionButtons, PenilaianButton } from './components/PenilaianActionButtons.jsx'
import PenilaianStatusBadge from './components/PenilaianStatusBadge.jsx'

function renderCapaianBadge(score) {
  const label = getCapaianLabel(score)
  if (!label) {
    return <span className="text-muted small">-</span>
  }

  const badgeClass =
    label === 'Sangat Kompeten'
      ? 'bg-success-subtle text-success'
      : label === 'Kompeten'
        ? 'bg-primary-subtle text-primary'
        : label === 'Cukup Kompeten'
          ? 'bg-warning-subtle text-warning'
          : 'bg-danger-subtle text-danger'

  return (
    <span className={`badge fw-semibold ${badgeClass}`}>
      {label}
    </span>
  )
}

function AttendanceBadge({ status }) {
  const className =
    status === 'Hadir'
      ? 'bg-success-subtle text-success'
      : status === 'Izin'
        ? 'bg-warning-subtle text-warning'
        : status === 'Sakit'
          ? 'bg-info-subtle text-info'
          : status === 'Terlambat'
            ? 'bg-danger-subtle text-danger'
            : 'bg-secondary-subtle text-secondary'

  return (
    <span className={`badge rounded-pill fw-semibold ${className}`.trim()}>
      {status}
    </span>
  )
}

function SubmissionBadge({ status }) {
  const className =
    status === 'Tersubmit'
      ? 'bg-primary-subtle text-primary'
      : status === 'Draft'
        ? 'bg-warning-subtle text-warning'
        : 'bg-secondary-subtle text-secondary'

  return (
    <span className={`badge rounded-pill fw-semibold ${className}`.trim()}>
      {status}
    </span>
  )
}

function UserIcon({ className = '' }) {
  return <i className={`bi bi-person ${className}`.trim()}></i>
}

function unwrapData(payload) {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return unwrapData(payload.data)
  }

  return payload
}

function normalizeAttendanceStatus(value) {
  const status = String(value ?? '').trim().toUpperCase()

  if (status === 'HADIR') return 'Hadir'
  if (status === 'IZIN') return 'Izin'
  if (status === 'SAKIT') return 'Sakit'
  if (status === 'TERLAMBAT') return 'Terlambat'
  if (status === 'TIDAK HADIR') return 'Tidak Hadir'

  return 'Belum Hadir'
}

function toRoleKey(roleId, roleLabel = '') {
  const normalizedLabel = String(roleLabel ?? '').trim().toLowerCase()

  if (Number(roleId) === 1 || normalizedLabel.includes('kitchen') || normalizedLabel.includes('dapur')) {
    return 'kitchen'
  }

  if (Number(roleId) === 2 || normalizedLabel.includes('kasir')) {
    return 'kasir'
  }

  if (Number(roleId) === 3 || normalizedLabel.includes('barista')) {
    return 'barista'
  }

  if (Number(roleId) === 4 || normalizedLabel.includes('waiter')) {
    return 'waiter'
  }

  return ''
}

function createScoresFromDetail(detailPenilaian = [], sections = []) {
  const scoreMap = sections.reduce((result, section) => ({
    ...result,
    [section.id]: section.items.reduce((itemsResult, item) => ({
      ...itemsResult,
      [item.id]: '',
    }), {}),
  }), {})

  detailPenilaian.forEach((detail) => {
    const normalizedLabel = String(detail?.elemenKompetensi ?? detail?.elemen_kompetensi ?? '').trim().toLowerCase()

    sections.forEach((section) => {
      section.items.forEach((item) => {
        if (String(item.text ?? '').trim().toLowerCase() === normalizedLabel) {
          scoreMap[section.id][item.id] = String(detail?.nilai ?? '')
        }
      })
    })
  })

  return scoreMap
}

function buildDetailPenilaianFromScores(scores = {}, sections = []) {
  return sections.flatMap((section) =>
    section.items.map((item, index) => ({
      id: `${section.id}-${item.id}-${index}`,
      kategori: section.title,
      elemenKompetensi: item.text,
      nilai: Number(scores?.[section.id]?.[item.id] ?? 0),
      capaian: '',
      keterangan: '',
    })),
  )
}

function normalizeNilaiRow(item) {
  const detailPenilaian = Array.isArray(item?.detail_penilaian) ? item.detail_penilaian : []
  const jadwal = item?.jadwal ?? {}
  const siswa = item?.siswa ?? {}
  const role = jadwal?.role_coffeeshop ?? {}
  const roleId = Number(role?.id_role_coffeeshop ?? 0)
  const roleName = String(role?.nama_role_coffeeshop ?? '-').trim() || '-'
  const tanggal = String(jadwal?.tanggal_jadwal_coffeeshop ?? '').slice(0, 10)

  return {
    nilaiId: Number(item?.id_nilai_kinerja ?? 0),
    jadwalId: Number(jadwal?.id_jadwal_coffeeshop ?? 0),
    studentId: Number(siswa?.id_siswa_tetap ?? 0),
    namaSiswa: String(siswa?.nama_siswa_tetap ?? '-').trim() || '-',
    kelas: String(
      siswa?.nama_kelas_lengkap
      ?? siswa?.kelas?.nama_kelas_lengkap
      ?? siswa?.kelas?.kode_kelas
      ?? '-',
    ).trim() || '-',
    role: roleName,
    roleId,
    roleKey: toRoleKey(roleId, roleName),
    tanggal,
    tanggalLabel: formatDisplayDate(tanggal),
    attendance: normalizeAttendanceStatus(jadwal?.status_presensi),
    nilaiAkhir: Number(item?.nilai_kinerja ?? 0),
    isVerified: Boolean(item?.is_verified),
    status: 'Tersubmit',
    catatan: String(item?.ket_kinerja ?? '').trim(),
    validatorNama: String(item?.validator_koordinator?.nama_karyawan ?? '').trim(),
    detailPenilaian: detailPenilaian.map((detail, index) => ({
      id: Number(detail?.id_dt_penilaian_kinerja ?? 0) || `detail-${index}`,
      kategori: String(detail?.kategori ?? '-').trim() || '-',
      elemenKompetensi: String(detail?.elemen_kompetensi ?? '-').trim() || '-',
      nilai: Number(detail?.nilai ?? 0),
      capaian: String(detail?.capaian ?? '').trim(),
      keterangan: String(detail?.keterangan ?? '').trim(),
    })),
  }
}

function buildVerifyPayload(row) {
  return {
    nilai_kinerja: row.nilaiAkhir,
    ket_kinerja: row.catatan || null,
    detail_penilaian: row.detailPenilaian.map((detail) => ({
      kategori: detail.kategori,
      elemen_kompetensi: detail.elemenKompetensi,
      nilai: detail.nilai,
      capaian: detail.capaian || null,
      keterangan: detail.keterangan || null,
    })),
  }
}

function PenilaianDetailPage() {
  const alert = useAlert()
  const navigate = useNavigate()
  const location = useLocation()
  const params = useParams()
  const [searchParams] = useSearchParams()
  const { role } = useCoffeeshopAuth()
  const [references, setReferences] = useState(null)
  const [row, setRow] = useState(() => location.state?.row ?? null)
  const [editorState, setEditorState] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingReferences, setIsLoadingReferences] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const nilaiId = Number(params.nilaiId ?? 0)
  const pageMode = String(searchParams.get('mode') ?? '').trim().toLowerCase()
  const fallbackBackPath = String(location.state?.from ?? '/coffeeshop/penilaian/daftar')
  const isTeacherRole = role === 'guru_pendamping' || role === 'guru_koordinator'

  useEffect(() => {
    let isCancelled = false

    async function loadReferences() {
      setIsLoadingReferences(true)

      try {
        const nextReferences = await getPendampingAssessmentReferences()

        if (!isCancelled) {
          setReferences(nextReferences)
        }
      } catch (error) {
        if (!isCancelled) {
          alert.error(error?.message || 'Gagal memuat referensi penilaian.')
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingReferences(false)
        }
      }
    }

    void loadReferences()

    return () => {
      isCancelled = true
    }
  }, [alert])

  useEffect(() => {
    let isCancelled = false

    async function loadRow() {
      setIsLoading(true)

      try {
        if (nilaiId > 0) {
          const payload = await getNilaiKinerjaByIdRequest(nilaiId)

          if (!isCancelled) {
            setRow(normalizeNilaiRow(unwrapData(payload)))
          }

          return
        }

        const stateRow = location.state?.row ?? null

        if (!stateRow) {
          throw new Error('Data penilaian tidak ditemukan.')
        }

        if (!isCancelled) {
          setRow({
            ...stateRow,
            tanggalLabel: stateRow?.tanggalLabel || formatDisplayDate(stateRow?.tanggal),
          })
        }
      } catch (error) {
        if (!isCancelled) {
          setRow(null)
          alert.error(error?.message || 'Gagal memuat detail penilaian.')
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    void loadRow()

    return () => {
      isCancelled = true
    }
  }, [alert, location.state, nilaiId])

  const assessmentRoleKey = useMemo(
    () => row?.roleKey || row?.roleId || row?.role || '',
    [row],
  )

  const assessmentSections = useMemo(
    () => getCompetencySectionsForRole(references, assessmentRoleKey),
    [assessmentRoleKey, references],
  )

  const editorStateKey = useMemo(() => {
    if (!row || assessmentSections.length === 0) {
      return ''
    }

    return [
      row.nilaiId || 0,
      row.jadwalId || 0,
      row.studentId || 0,
      assessmentRoleKey,
      assessmentSections.length,
    ].join(':')
  }, [assessmentRoleKey, assessmentSections.length, row])

  const initialEditorState = useMemo(() => {
    if (!row || assessmentSections.length === 0) {
      return null
    }

    return {
      key: editorStateKey,
      scores: row?.scores && Object.keys(row.scores).length > 0
        ? cloneScores(row.scores, assessmentSections)
        : createScoresFromDetail(row.detailPenilaian, assessmentSections),
      catatan: row.catatan || '',
      activeSection: 1,
    }
  }, [assessmentSections, editorStateKey, row])

  const resolvedEditorState = editorState?.key === editorStateKey
    ? editorState
    : initialEditorState

  const scores = useMemo(() => resolvedEditorState?.scores ?? {}, [resolvedEditorState])
  const catatan = resolvedEditorState?.catatan ?? ''
  const activeSection = resolvedEditorState?.activeSection ?? 1

  const currentSection =
    assessmentSections.find((section) => section.id === activeSection)
    || assessmentSections[0]
    || null

  const nilaiAkhir = useMemo(
    () => calculateFinalScore(scores, assessmentSections),
    [assessmentSections, scores],
  )

  const isEditable = role === 'guru_pendamping' && pageMode === 'edit' && row?.status === 'Draft'
  const canVerify = role === 'guru_koordinator' && Boolean(row?.nilaiId) && !row?.isVerified

  function handleScoreChange(sectionId, itemId, value) {
    if (!isEditable) {
      return
    }

    const digitsOnly = value.replace(/[^\d]/g, '')
    const normalizedDigits = digitsOnly.replace(/^0+(?=\d)/, '')
    const cappedValue =
      normalizedDigits === '' ? '' : String(Math.min(100, Number(normalizedDigits)))

    setEditorState((previousState) => {
      const baseState = previousState?.key === editorStateKey
        ? previousState
        : initialEditorState

      if (!baseState) {
        return previousState
      }

      return {
        ...baseState,
        scores: {
          ...baseState.scores,
          [sectionId]: {
            ...(baseState.scores[sectionId] ?? {}),
            [itemId]: cappedValue,
          },
        },
      }
    })
  }

  async function handleSaveDraft() {
    if (!row || !isEditable) {
      return
    }

    const draftEntry = savePendampingDraft({
      existingEntry: row,
      student: {
        jadwalId: row.jadwalId,
        studentId: row.studentId,
        name: row.namaSiswa,
        kelas: row.kelas,
        role: row.role,
        roleId: row.roleId,
        roleKey: row.roleKey,
        attendance: row.attendance,
      },
      tanggal: row.tanggal,
      scores,
      catatan,
    })

    setRow((previousRow) => ({
      ...previousRow,
      ...draftEntry,
      catatan: draftEntry.catatan,
      nilaiAkhir: Number(draftEntry.nilaiAkhir ?? 0),
      detailPenilaian: buildDetailPenilaianFromScores(scores, assessmentSections),
      scores: cloneScores(scores, assessmentSections),
    }))
    alert.success('Draft penilaian berhasil disimpan.')
  }

  async function handleSubmit() {
    if (!row || !isEditable) {
      return
    }

    setIsSaving(true)

    try {
      const submittedEntry = await submitPendampingAssessment({
        existingEntry: row,
        student: {
          jadwalId: row.jadwalId,
          studentId: row.studentId,
          name: row.namaSiswa,
          kelas: row.kelas,
          role: row.role,
          roleId: row.roleId,
          roleKey: row.roleKey,
          attendance: row.attendance,
        },
        tanggal: row.tanggal,
        scores,
        catatan,
      })

      setRow(submittedEntry)
      alert.success('Nilai siswa berhasil disubmit.')

      if (submittedEntry?.nilaiId) {
        navigate(`/coffeeshop/penilaian/detail/${submittedEntry.nilaiId}`, {
          replace: true,
          state: {
            from: fallbackBackPath,
            row: submittedEntry,
          },
        })
      }
    } catch (error) {
      alert.error(error?.message || 'Gagal menyimpan penilaian siswa.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleSaveExistingSubmission() {
    if (!row?.nilaiId || !isEditable) {
      return
    }

    setIsSaving(true)

    try {
      await updateNilaiKinerjaRequest(row.nilaiId, {
        id_jadwal_coffeeshop: row.jadwalId,
        nilai_kinerja: Number(nilaiAkhir),
        ket_kinerja: String(catatan ?? '').trim() || null,
        detail_penilaian: buildDetailPenilaianFromScores(scores, assessmentSections).map((detail) => ({
          kategori: detail.kategori,
          elemen_kompetensi: detail.elemenKompetensi,
          nilai: detail.nilai,
          capaian: null,
          keterangan: null,
        })),
      })
      alert.success('Perubahan penilaian berhasil disimpan.')
    } catch (error) {
      alert.error(error?.message || 'Gagal memperbarui penilaian.')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleVerify() {
    if (!row?.nilaiId || !canVerify) {
      return
    }

    setIsSaving(true)

    try {
      await verifyNilaiKinerjaRequest(row.nilaiId, buildVerifyPayload(row))
      const payload = await getNilaiKinerjaByIdRequest(row.nilaiId)
      setRow(normalizeNilaiRow(unwrapData(payload)))
      alert.success('Penilaian berhasil diverifikasi.')
    } catch (error) {
      alert.error(error?.message || 'Gagal memverifikasi penilaian.')
    } finally {
      setIsSaving(false)
    }
  }

  if (!isTeacherRole) {
    return <Navigate to="/coffeeshop/dashboard" replace />
  }

  if (isLoading || isLoadingReferences) {
    return (
      <>
        <style>{`
          .app-content-header {
            display: none !important;
          }
        `}</style>
        <div className="card border-0 shadow-sm">
          <div className="card-body py-5 text-center text-muted">
            Memuat detail penilaian...
          </div>
        </div>
      </>
    )
  }

  if (!row) {
    return (
      <>
        <style>{`
          .app-content-header {
            display: none !important;
          }
        `}</style>
        <div className="card border-0 shadow-sm">
          <div className="card-body py-5 text-center text-muted">
            Data penilaian tidak ditemukan.
          </div>
        </div>
      </>
    )
  }

  return (
    <div className="card border-0 shadow-sm">
      <style>{`
        .app-content-header {
          display: none !important;
        }
      `}</style>
      <div className="card-header bg-white px-3 py-3">
        <div className="d-flex flex-wrap align-items-start justify-content-between gap-3">
          <div>
            <button
              type="button"
              className="btn btn-link px-0 pb-2 text-decoration-none text-primary fw-semibold"
              onClick={() => navigate(fallbackBackPath)}
            >
              <i className="bi bi-arrow-left me-2"></i>
              Kembali ke daftar penilaian
            </button>
            <h3 className="mb-1 fw-bold">
              {isEditable ? 'Edit Penilaian' : 'Detail Penilaian'}
            </h3>
            <p className="mb-0 text-muted small">
              Ringkasan siswa, elemen kompetensi, dan tindak lanjut penilaian Coffee Shop.
            </p>
          </div>

          <div className="text-md-end">
            <div className="small text-muted mb-1">Tanggal Jadwal</div>
            <div className="fw-semibold">{row.tanggalLabel || formatDisplayDate(row.tanggal) || '-'}</div>
          </div>
        </div>
      </div>

      <div className="card-body p-3 p-lg-4">
        <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 border-bottom pb-3 mb-3">
          <div className="d-flex align-items-start gap-3">
            <div
              className="d-inline-flex align-items-center justify-content-center rounded-circle bg-light text-secondary flex-shrink-0"
              style={{ width: '52px', height: '52px' }}
            >
              <UserIcon className="fs-4" />
            </div>

            <div>
              <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                <h4 className="mb-0 fw-bold">{row.namaSiswa}</h4>
                <AttendanceBadge status={row.attendance} />
                <SubmissionBadge status={row.status} />
                {row.isVerified ? <PenilaianStatusBadge isVerified={row.isVerified} /> : null}
              </div>
              <div className="text-muted small">{row.kelas}</div>
              {row.validatorNama ? (
                <div className="text-muted small mt-1">Validator: {row.validatorNama}</div>
              ) : null}
            </div>
          </div>

          <span className="badge rounded-pill text-bg-light px-3 py-2 fw-semibold">
            {row.role}
          </span>
        </div>

        {currentSection ? (
          <>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
              <div>
                <h5 className="mb-1 fw-semibold text-primary">{currentSection.title}</h5>
                <p className="text-muted small mb-0">
                  {isEditable
                    ? 'Ubah nilai untuk tiap elemen kompetensi siswa.'
                    : 'Panel detail penilaian untuk siswa yang dipilih.'}
                </p>
              </div>

              <div className="btn-group" role="group" aria-label="Navigasi section penilaian">
                {assessmentSections.map((section) => (
                  <button
                    key={section.id}
                    type="button"
                    className={`btn btn-sm ${activeSection === section.id ? 'btn-primary' : 'btn-outline-secondary'
                      }`.trim()}
                    onClick={() => {
                      setEditorState((previousState) => {
                        const baseState = previousState?.key === editorStateKey
                          ? previousState
                          : initialEditorState

                        if (!baseState) {
                          return previousState
                        }

                        return {
                          ...baseState,
                          activeSection: section.id,
                        }
                      })
                    }}
                  >
                    Bagian {section.id}
                  </button>
                ))}
              </div>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-3 p-3 mb-3 bg-light border rounded small shadow-none">
              <span className="fw-bold text-secondary"><i className="bi bi-info-circle me-1"></i>Kriteria Capaian:</span>
              <div className="d-flex flex-wrap align-items-center gap-3">
                <span className="d-flex align-items-center gap-2">
                  <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1">Sangat Kompeten</span>
                  <span className="text-muted fw-semibold">91 - 100</span>
                </span>
                <span className="d-flex align-items-center gap-2">
                  <span className="badge bg-primary-subtle text-primary border border-primary-subtle px-2 py-1">Kompeten</span>
                  <span className="text-muted fw-semibold">75 - 90</span>
                </span>
                <span className="d-flex align-items-center gap-2">
                  <span className="badge bg-warning-subtle text-warning border border-warning-subtle px-2 py-1">Cukup Kompeten</span>
                  <span className="text-muted fw-semibold">61 - 74</span>
                </span>
                <span className="d-flex align-items-center gap-2">
                  <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-2 py-1">Belum Kompeten</span>
                  <span className="text-muted fw-semibold">&lt; 61</span>
                </span>
              </div>
            </div>

            <div className="table-responsive border rounded">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="text-center" style={{ width: '60px' }}>No</th>
                    <th>Elemen Kompetensi</th>
                    <th className="text-center" style={{ width: '120px' }}>Isi Nilai</th>
                    <th className="text-center" style={{ width: '150px' }}>Capaian</th>
                  </tr>
                </thead>
                <tbody>
                  {currentSection.items.map((item) => (
                    <tr key={item.id}>
                      <td className="text-center">{item.id}</td>
                      <td>{item.text}</td>
                      <td>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={scores[currentSection.id]?.[item.id] ?? ''}
                          disabled={!isEditable}
                          onChange={(event) => handleScoreChange(currentSection.id, item.id, event.target.value)}
                          className="form-control form-control-sm text-center"
                        />
                      </td>
                      <td className="text-center">
                        {renderCapaianBadge(scores[currentSection.id]?.[item.id])}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="row g-3 align-items-end mt-1">
              <div className="col-12 col-lg-8">
                <label className="form-label small fw-semibold">Catatan</label>
                <textarea
                  value={catatan}
                  disabled={!isEditable}
                  onChange={(event) => {
                    const nextValue = event.target.value

                    setEditorState((previousState) => {
                      const baseState = previousState?.key === editorStateKey
                        ? previousState
                        : initialEditorState

                      if (!baseState) {
                        return previousState
                      }

                      return {
                        ...baseState,
                        catatan: nextValue,
                      }
                    })
                  }}
                  placeholder="Catatan guru pendamping"
                  className="form-control"
                  rows={4}
                />
              </div>
              <div className="col-12 col-lg-4">
                <label className="form-label small fw-semibold">Nilai Akhir</label>
                <input
                  value={nilaiAkhir}
                  readOnly
                  className="form-control text-center fw-semibold"
                />
              </div>
            </div>

            <div className="mt-4 d-flex justify-content-end">
              <PenilaianActionButtons className="justify-content-end">
                <PenilaianButton
                  variant="outline"
                  onClick={() => navigate(fallbackBackPath)}
                  disabled={isSaving}
                >
                  Kembali
                </PenilaianButton>

                {isEditable ? (
                  <>
                    <PenilaianButton
                      variant="outline"
                      onClick={row.nilaiId ? handleSaveExistingSubmission : handleSaveDraft}
                      disabled={isSaving}
                    >
                      Simpan Draft
                    </PenilaianButton>
                    <PenilaianButton onClick={handleSubmit} disabled={isSaving}>
                      {isSaving ? 'Menyimpan...' : 'Submit Nilai'}
                    </PenilaianButton>
                  </>
                ) : (
                  <>
                    <PenilaianButton variant="outline" disabled>
                      Simpan Draft
                    </PenilaianButton>
                    <PenilaianButton disabled>
                      Submit Nilai
                    </PenilaianButton>
                  </>
                )}

                {canVerify ? (
                  <PenilaianButton onClick={handleVerify} disabled={isSaving}>
                    {isSaving ? 'Menyimpan...' : 'Verifikasi'}
                  </PenilaianButton>
                ) : null}
              </PenilaianActionButtons>
            </div>
          </>
        ) : (
          <div className="text-muted text-center py-5">
            Referensi elemen kompetensi belum tersedia.
          </div>
        )}
      </div>
    </div>
  )
}

export default PenilaianDetailPage
