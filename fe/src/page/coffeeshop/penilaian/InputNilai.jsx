import { useEffect, useMemo, useState } from 'react'
import { Navigate, useLocation } from 'react-router'
import CalendarFilter from '../../../components/CalendarFilter'
import SearchBar from '../../../components/ui/SearchBar.jsx'
import { useCoffeeshopAuth } from '../../../context/CoffeeshopAuthContext.jsx'
import { useAlert } from '../../../hooks/useAlert.js'
import PenilaianInputPageSkeleton from './components/PenilaianInputPageSkeleton.jsx'
import { PenilaianActionButtons, PenilaianButton } from './components/PenilaianActionButtons.jsx'
import {
  calculateFinalScore,
  cloneScores,
  createEmptyAssessment,
  formatDateKey,
  getCompetencySectionsForRole,
  getPendampingAssessmentReferences,
  getPendampingHistoryRows,
  getPendampingScheduleStudents,
  getReferenceDate,
  savePendampingDraft,
  submitPendampingAssessment,
  getCapaianLabel,
} from './services/nilaiKinerjaService'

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
        : 'bg-danger-subtle text-danger'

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

function buildAssessmentStateKey(student, selectedDateKey) {
  if (!student || !selectedDateKey) {
    return ''
  }

  return `${selectedDateKey}-${String(student.jadwalId || student.id)}`
}

function buildEntryIdentity(entry) {
  return [
    String(entry?.jadwalId ?? '').trim(),
    String(entry?.studentId ?? '').trim(),
    String(entry?.tanggal ?? '').trim(),
  ].join('::')
}

function replaceHistoryEntry(previousRows, nextEntry) {
  const nextIdentity = buildEntryIdentity(nextEntry)

  return [
    nextEntry,
    ...previousRows.filter((row) => buildEntryIdentity(row) !== nextIdentity),
  ].sort((firstRow, secondRow) => {
    const firstDate = String(firstRow?.tanggal ?? '')
    const secondDate = String(secondRow?.tanggal ?? '')

    if (firstDate !== secondDate) {
      return secondDate.localeCompare(firstDate)
    }

    return String(firstRow?.namaSiswa ?? '').localeCompare(String(secondRow?.namaSiswa ?? ''), 'id-ID')
  })
}

function findHistoryEntry(historyRows, student, selectedDateKey) {
  if (!student || !selectedDateKey) {
    return null
  }

  return historyRows.find((row) => {
    const sameDate = row.tanggal === selectedDateKey
    const sameSchedule = String(row.jadwalId || '') === String(student.jadwalId || '')
    const sameStudent = String(row.studentId || '') === String(student.id || '')

    return sameDate && (sameSchedule || sameStudent)
  }) || null
}

function toDateValue(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const nextDate = new Date(value)
    nextDate.setHours(0, 0, 0, 0)
    return nextDate
  }

  if (typeof value === 'string' && value.trim()) {
    const parsedDate = new Date(`${value.slice(0, 10)}T00:00:00`)

    if (!Number.isNaN(parsedDate.getTime())) {
      return parsedDate
    }
  }

  return getReferenceDate()
}

function normalizePrefillState(state) {
  if (!state || typeof state !== 'object') {
    return null
  }

  const tanggal = String(state?.tanggal ?? '').slice(0, 10)
  const jadwalId = Number(state?.jadwalId ?? 0)
  const studentId = String(state?.studentId ?? '').trim()

  if (!tanggal && !jadwalId && !studentId) {
    return null
  }

  return {
    tanggal,
    jadwalId,
    studentId,
  }
}

function filterStudentsByQuery(students = [], query = '') {
  const normalizedQuery = String(query ?? '').trim().toLowerCase()

  if (!normalizedQuery) {
    return students
  }

  return students.filter((student) =>
    [
      student?.name,
      student?.kelas,
      student?.role,
      student?.attendance,
    ].some((value) => String(value ?? '').toLowerCase().includes(normalizedQuery)),
  )
}

function PenilaianPage() {
  const alert = useAlert()
  const location = useLocation()
  const { role } = useCoffeeshopAuth()
  const [selectedDate, setSelectedDate] = useState(() => getReferenceDate())
  const [studentSearch, setStudentSearch] = useState('')
  const [studentSearchQuery, setStudentSearchQuery] = useState('')
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [activeSection, setActiveSection] = useState(1)
  const [assessmentDrafts, setAssessmentDrafts] = useState({})
  const [historyRows, setHistoryRows] = useState([])
  const [scheduledStudents, setScheduledStudents] = useState([])
  const [assessmentReferences, setAssessmentReferences] = useState(null)
  const [pendingPrefill, setPendingPrefill] = useState(() => normalizePrefillState(location.state))
  const [isLoadingHistory, setIsLoadingHistory] = useState(true)
  const [isLoadingStudents, setIsLoadingStudents] = useState(true)
  const [isLoadingReferences, setIsLoadingReferences] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const prefillState = normalizePrefillState(location.state)

    if (!prefillState) {
      return
    }

    const animationFrameId = window.requestAnimationFrame(() => {
      setPendingPrefill(prefillState)

      if (prefillState.tanggal) {
        setSelectedDate(toDateValue(prefillState.tanggal))
      }
    })

    return () => {
      window.cancelAnimationFrame(animationFrameId)
    }
  }, [location.key, location.state])

  const selectedDateKey = useMemo(() => formatDateKey(selectedDate), [selectedDate])

  useEffect(() => {
    let isCancelled = false

    async function loadAssessmentReferences() {
      setIsLoadingReferences(true)

      try {
        const references = await getPendampingAssessmentReferences()

        if (!isCancelled) {
          setAssessmentReferences(references)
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

    void loadAssessmentReferences()

    return () => {
      isCancelled = true
    }
  }, [alert])

  useEffect(() => {
    let isCancelled = false

    async function loadHistoryRows() {
      setIsLoadingHistory(true)

      try {
        const rows = await getPendampingHistoryRows()

        if (!isCancelled) {
          setHistoryRows(rows)
        }
      } catch (error) {
        if (!isCancelled) {
          alert.error(error?.message || 'Gagal memuat daftar penilaian.')
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingHistory(false)
        }
      }
    }

    void loadHistoryRows()

    return () => {
      isCancelled = true
    }
  }, [alert])

  useEffect(() => {
    let isCancelled = false

    async function loadStudentsForSelectedDate() {
      setIsLoadingStudents(true)

      try {
        const students = await getPendampingScheduleStudents({
          tanggal: selectedDateKey,
        })

        if (!isCancelled) {
          setScheduledStudents(students)
          setSelectedStudentId((previousStudentId) => {
            const matchedPrefillStudent = pendingPrefill
              ? students.find((student) => (
                (pendingPrefill.jadwalId > 0 && Number(student.jadwalId) === Number(pendingPrefill.jadwalId))
                || (pendingPrefill.studentId && String(student.id) === pendingPrefill.studentId)
              ))
              : null

            if (matchedPrefillStudent) {
              return matchedPrefillStudent.id
            }

            if (
              previousStudentId
              && students.some((student) => student.id === previousStudentId)
            ) {
              return previousStudentId
            }

            return students[0]?.id || ''
          })

          if (pendingPrefill) {
            setPendingPrefill(null)
          }

          setActiveSection(1)
        }
      } catch (error) {
        if (!isCancelled) {
          setScheduledStudents([])
          alert.error(error?.message || 'Gagal memuat jadwal siswa untuk penilaian.')
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingStudents(false)
        }
      }
    }

    void loadStudentsForSelectedDate()

    return () => {
      isCancelled = true
    }
  }, [alert, pendingPrefill, selectedDateKey])

  const visibleStudents = useMemo(
    () => filterStudentsByQuery(scheduledStudents, studentSearchQuery),
    [scheduledStudents, studentSearchQuery],
  )

  const selectedStudent = useMemo(
    () =>
      scheduledStudents.find((student) => student.id === selectedStudentId) || null,
    [scheduledStudents, selectedStudentId],
  )

  const existingHistoryEntry = useMemo(
    () => findHistoryEntry(historyRows, selectedStudent, selectedDateKey),
    [historyRows, selectedDateKey, selectedStudent],
  )

  const selectedAssessmentRole = useMemo(
    () =>
      selectedStudent?.roleKey
      || selectedStudent?.roleId
      || selectedStudent?.role
      || existingHistoryEntry?.roleKey
      || existingHistoryEntry?.roleId
      || existingHistoryEntry?.role
      || '',
    [existingHistoryEntry, selectedStudent],
  )

  const assessmentSections = useMemo(
    () => getCompetencySectionsForRole(assessmentReferences, selectedAssessmentRole),
    [assessmentReferences, selectedAssessmentRole],
  )

  const emptyAssessment = useMemo(
    () => createEmptyAssessment(assessmentSections),
    [assessmentSections],
  )

  const selectedAssessmentKey = useMemo(
    () => buildAssessmentStateKey(selectedStudent, selectedDateKey),
    [selectedDateKey, selectedStudent],
  )

  useEffect(() => {
    if (!selectedAssessmentKey) {
      return
    }

    const animationFrameId = window.requestAnimationFrame(() => {
      setAssessmentDrafts((previousDrafts) => {
        const existingDraft = previousDrafts[selectedAssessmentKey]

        if (existingDraft && !existingHistoryEntry) {
          return previousDrafts
        }

        const nextDraft = createEmptyAssessment(assessmentSections)

        if (existingHistoryEntry) {
          nextDraft.catatan = existingHistoryEntry.catatan
          nextDraft.status = existingHistoryEntry.status
          nextDraft.scores = cloneScores(existingHistoryEntry.scores, assessmentSections)
        }

        if (!existingDraft) {
          return {
            ...previousDrafts,
            [selectedAssessmentKey]: nextDraft,
          }
        }

        const canHydrateFromHistory =
          existingHistoryEntry
          && existingDraft.status === 'Belum Dinilai'
          && !existingDraft.catatan

        if (!canHydrateFromHistory) {
          return previousDrafts
        }

        return {
          ...previousDrafts,
          [selectedAssessmentKey]: nextDraft,
        }
      })
    })

    return () => {
      window.cancelAnimationFrame(animationFrameId)
    }
  }, [assessmentSections, existingHistoryEntry, selectedAssessmentKey])

  const selectedDraft = useMemo(() => {
    if (!selectedAssessmentKey) {
      return null
    }

    return assessmentDrafts[selectedAssessmentKey] || (
      existingHistoryEntry
        ? {
          status: existingHistoryEntry.status,
          catatan: existingHistoryEntry.catatan,
          scores: cloneScores(existingHistoryEntry.scores, assessmentSections),
        }
        : emptyAssessment
    )
  }, [assessmentDrafts, assessmentSections, emptyAssessment, existingHistoryEntry, selectedAssessmentKey])
  const isSubmittedAssessment = selectedDraft?.status === 'Tersubmit'
  const currentSection =
    assessmentSections.find((section) => section.id === activeSection)
    || assessmentSections[0]
    || null

  const nilaiAkhir = useMemo(
    () => (selectedDraft ? calculateFinalScore(selectedDraft.scores, assessmentSections) : '0'),
    [assessmentSections, selectedDraft],
  )

  const submittedCount = scheduledStudents.filter((student) => {
    const historyEntry = findHistoryEntry(historyRows, student, selectedDateKey)
    return historyEntry && historyEntry.status === 'Tersubmit'
  }).length
  const pendingCount = Math.max(scheduledStudents.length - submittedCount, 0)

  function handleScoreChange(sectionId, itemId, value) {
    if (!selectedAssessmentKey || isSubmittedAssessment) {
      return
    }

    const digitsOnly = value.replace(/[^\d]/g, '')
    const normalizedDigits = digitsOnly.replace(/^0+(?=\d)/, '')
    const cappedValue =
      normalizedDigits === '' ? '' : String(Math.min(100, Number(normalizedDigits)))

    setAssessmentDrafts((previousDrafts) => ({
      ...previousDrafts,
      [selectedAssessmentKey]: {
        ...(previousDrafts[selectedAssessmentKey] || emptyAssessment),
        scores: {
          ...(previousDrafts[selectedAssessmentKey]?.scores || emptyAssessment.scores),
          [sectionId]: {
            ...(previousDrafts[selectedAssessmentKey]?.scores?.[sectionId]
              || emptyAssessment.scores[sectionId]),
            [itemId]: cappedValue,
          },
        },
      },
    }))
  }

  function handleCatatanChange(value) {
    if (!selectedAssessmentKey || isSubmittedAssessment) {
      return
    }

    setAssessmentDrafts((previousDrafts) => ({
      ...previousDrafts,
      [selectedAssessmentKey]: {
        ...(previousDrafts[selectedAssessmentKey] || emptyAssessment),
        catatan: value,
      },
    }))
  }

  async function handleSaveDraft() {
    if (!selectedStudent || !selectedDraft || isSubmittedAssessment) {
      return
    }

    const draftEntry = savePendampingDraft({
      existingEntry: existingHistoryEntry,
      student: selectedStudent,
      tanggal: selectedDateKey,
      scores: selectedDraft.scores,
      catatan: selectedDraft.catatan,
    })

    setAssessmentDrafts((previousDrafts) => ({
      ...previousDrafts,
      [selectedAssessmentKey]: {
        ...(previousDrafts[selectedAssessmentKey] || emptyAssessment),
        status: 'Draft',
        catatan: draftEntry.catatan,
        scores: cloneScores(draftEntry.scores, assessmentSections),
      },
    }))
    setHistoryRows((previousRows) => replaceHistoryEntry(previousRows, draftEntry))
    alert.success('Draft penilaian berhasil disimpan.')
  }

  async function handleSubmitAssessment() {
    if (!selectedStudent || !selectedDraft || isSubmittedAssessment) {
      return
    }

    setIsSaving(true)

    try {
      const submittedEntry = await submitPendampingAssessment({
        existingEntry: existingHistoryEntry,
        student: selectedStudent,
        tanggal: selectedDateKey,
        scores: selectedDraft.scores,
        catatan: selectedDraft.catatan,
      })

      if (!submittedEntry) {
        throw new Error('Data penilaian yang disimpan tidak valid.')
      }

      setAssessmentDrafts((previousDrafts) => ({
        ...previousDrafts,
        [selectedAssessmentKey]: {
          ...(previousDrafts[selectedAssessmentKey] || emptyAssessment),
          status: submittedEntry.status,
          catatan: submittedEntry.catatan,
          scores: cloneScores(submittedEntry.scores, assessmentSections),
        },
      }))
      setHistoryRows((previousRows) => replaceHistoryEntry(previousRows, submittedEntry))
      alert.success('Nilai siswa berhasil disubmit.')
    } catch (error) {
      alert.error(error?.message || 'Gagal menyimpan penilaian siswa.')
    } finally {
      setIsSaving(false)
    }
  }

  if (role !== 'guru_pendamping') {
    return <Navigate to="/coffeeshop/penilaian/daftar" replace />
  }

  if ((isLoadingHistory && historyRows.length === 0) || isLoadingReferences) {
    return <PenilaianInputPageSkeleton />
  }

  return (
    <div className="card shadow-sm border-0">
      <div className="card-header bg-white d-flex flex-wrap align-items-center justify-content-between gap-3 px-3 py-3">
  
        <CalendarFilter
          date={selectedDate}
          onDateChange={(nextDate) => {
            setSelectedDate(nextDate)
            setActiveSection(1)
          }}
        />
      </div>

      <div className="card-body p-0">
        <div className="row g-0">
          <div className="col-12 col-xl-4 border-end">
            <div className="p-3 border-bottom bg-light">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <div>
                  <h5 className="mb-1 fw-bold">List Nama Siswa</h5>
                  <p className="mb-0 text-muted small">
                    {scheduledStudents.length} jadwal, {pendingCount} belum submit, {submittedCount} tersubmit
                  </p>
                </div>
              </div>

              <SearchBar
                value={studentSearch}
                onChange={(event) => {
                  setStudentSearch(event.target.value)
                  setStudentSearchQuery(event.target.value)
                }}
                onSubmit={(event) => {
                  event.preventDefault()
                  setStudentSearchQuery(studentSearch)
                }}
                placeholder="Cari nama siswa, kelas, atau role..."
                className="w-100 [&>div]:!w-full [&>div]:!min-w-0 [&>div>div]:!w-full sm:[&>div>div]:!w-full md:[&>div>div]:!w-full"
                inputClassName="bg-white min-w-0"
                showButton={false}
              />
            </div>

            <div style={{ maxHeight: 'calc(100vh - 24rem)', overflowY: 'auto' }}>
              {isLoadingStudents ? (
                <div className="p-4 text-muted small">
                  Memuat jadwal siswa...
                </div>
              ) : visibleStudents.length === 0 ? (
                <div className="p-4 text-muted small">
                  {scheduledStudents.length === 0
                    ? 'Tidak ada siswa yang bisa dinilai pada tanggal ini.'
                    : 'Tidak ada siswa yang cocok dengan pencarian.'}
                </div>
              ) : (
                <div className="list-group list-group-flush">
                  {visibleStudents.map((student) => {
                    const isActive = student.id === selectedStudentId
                    const historyEntry = findHistoryEntry(historyRows, student, selectedDateKey)
                    const studentSubmissionStatus = historyEntry?.status || 'Belum Dinilai'

                    return (
                      <button
                        key={`${student.jadwalId}-${student.id}`}
                        type="button"
                        className={`list-group-item list-group-item-action border-0 border-bottom text-start px-3 py-3 ${
                          isActive ? 'active' : ''
                        }`.trim()}
                        style={
                          isActive
                            ? {
                                backgroundColor: 'var(--brand-primary-500)',
                                borderColor: 'var(--brand-primary-500)',
                              }
                            : undefined
                        }
                        onClick={() => {
                          setSelectedStudentId(student.id)
                          setActiveSection(1)
                        }}
                      >
                        <div className="d-flex align-items-start gap-3">
                          <div
                            className={`d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0 ${
                              isActive ? 'bg-white text-primary' : 'bg-light text-secondary'
                            }`.trim()}
                            style={{ width: '44px', height: '44px' }}
                          >
                            <UserIcon className="fs-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                              <div className="fw-semibold">{student.name}</div>
                              <SubmissionBadge status={studentSubmissionStatus} />
                            </div>
                            <div className={`small ${isActive ? 'text-white-50' : 'text-muted'}`.trim()}>
                              {student.kelas}
                            </div>
                            <div className={`small fw-medium ${isActive ? 'text-white-50' : 'text-muted'}`.trim()}>
                              {student.role}
                            </div>
                            <div className="mt-2">
                              <AttendanceBadge status={student.attendance} />
                            </div>
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="col-12 col-xl-8">
            {selectedStudent && selectedDraft && currentSection ? (
              <div className="p-3 p-lg-4">
                <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 border-bottom pb-3 mb-3">
                  <div className="d-flex align-items-start gap-3">
                    <div
                      className="d-inline-flex align-items-center justify-content-center rounded-circle bg-light text-secondary flex-shrink-0"
                      style={{ width: '48px', height: '48px' }}
                    >
                      <UserIcon className="fs-5" />
                    </div>

                    <div>
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                        <h4 className="mb-0 fw-bold">{selectedStudent.name}</h4>
                        <AttendanceBadge status={selectedStudent.attendance} />
                        <SubmissionBadge status={selectedDraft.status} />
                      </div>
                      <div className="text-muted small">{selectedStudent.kelas}</div>
                    </div>
                  </div>

                  <span className="badge rounded-pill text-bg-light px-3 py-2 fw-semibold">
                    {selectedStudent.role}
                  </span>
                </div>

                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
                  <div>
                    <h5 className="mb-1 fw-semibold text-primary">{currentSection.title}</h5>
                    <p className="text-muted small mb-0">
                      Nilai maksimal per elemen adalah 100.
                    </p>
                  </div>

                  <div className="btn-group" role="group" aria-label="Navigasi section penilaian">
                    {assessmentSections.map((section) => (
                      <button
                        key={section.id}
                        type="button"
                        className={`btn btn-sm ${
                          activeSection === section.id ? 'btn-primary' : 'btn-outline-secondary'
                        }`.trim()}
                        onClick={() => setActiveSection(section.id)}
                      >
                        {section.id}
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
                              value={selectedDraft.scores[currentSection.id]?.[item.id] ?? ''}
                              readOnly={isSubmittedAssessment}
                              onChange={(event) => handleScoreChange(currentSection.id, item.id, event.target.value)}
                              className="form-control form-control-sm text-center"
                            />
                          </td>
                          <td className="text-center">
                            {renderCapaianBadge(selectedDraft.scores[currentSection.id]?.[item.id])}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {isSubmittedAssessment ? (
                  <div className="alert alert-secondary py-2 mt-3 mb-0">
                    Nilai ini sudah tersubmit dan tidak dapat diubah lagi oleh guru pendamping.
                  </div>
                ) : null}

                <div className="row g-3 align-items-end mt-1">
                  <div className="col-12 col-lg-8">
                    <label className="form-label small fw-semibold">Catatan</label>
                    <textarea
                      value={selectedDraft.catatan}
                      readOnly={isSubmittedAssessment}
                      onChange={(event) => handleCatatanChange(event.target.value)}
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
                      onClick={handleSaveDraft}
                      disabled={isSaving || isSubmittedAssessment}
                    >
                      Simpan Draft
                    </PenilaianButton>
                    <PenilaianButton
                      onClick={handleSubmitAssessment}
                      disabled={isSaving || isSubmittedAssessment}
                    >
                      {isSaving ? 'Menyimpan...' : 'Submit Nilai'}
                    </PenilaianButton>
                  </PenilaianActionButtons>
                </div>
              </div>
            ) : (
              <div className="d-flex align-items-center justify-content-center text-center text-muted px-4 py-5" style={{ minHeight: '420px' }}>
                {selectedStudent && !currentSection
                  ? 'Referensi elemen kompetensi belum tersedia. Lengkapi tabel referensi penilaian terlebih dahulu.'
                  : 'Pilih siswa dari panel kiri untuk mulai mengisi nilai.'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default PenilaianPage
