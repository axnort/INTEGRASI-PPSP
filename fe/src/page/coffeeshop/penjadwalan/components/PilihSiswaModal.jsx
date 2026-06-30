import { useEffect, useMemo, useRef, useState } from 'react'
import FormSelect from '../../../../components/ui/FormSelect.jsx'
import Modal from '../../../../components/ui/Modal.jsx'
function PilihSiswaModal({
  isOpen,
  onClose,
  onSelect,
  positionType = 'siswa',
  staffList = [],
  isLoading = false,
  isSubmittingSelection = false,
  pendingStaffId = '',
  errorMessage = '',
  title: customTitle,
  subtitle: customSubtitle,
}) {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedClass, setSelectedClass] = useState('all')
  const listContainerRef = useRef(null)

  const staffType = positionType === 'guru' ? 'guru' : 'siswa'
  const shouldShowClassFilter = staffType === 'siswa'
  const staffLabel = staffType === 'guru' ? 'Guru' : 'Siswa'
  const title = customTitle || (staffType === 'guru' ? 'Pilih Guru Bertugas' : 'Pilih Siswa Bertugas')
  const subtitle = customSubtitle || (
    staffType === 'guru'
      ? 'Pilih guru yang akan ditambahkan ke jadwal operasional Coffee Shop.'
      : 'Pilih siswa yang akan ditambahkan ke jadwal operasional Coffee Shop.'
  )

  const classOptions = useMemo(() => {
    if (!shouldShowClassFilter) {
      return []
    }

    const uniqueClassOptions = Array.from(
      new Map(
        staffList
          .map((item) => {
            const classId = String(item?.classId ?? '').trim()
            const className = String(item?.className ?? '').trim()

            if (!className) {
              return null
            }

            return [
              classId || className,
              {
                value: classId || className,
                label: className,
              },
            ]
          })
          .filter(Boolean),
      ).values(),
    ).sort((firstOption, secondOption) =>
      String(firstOption?.label ?? '').localeCompare(String(secondOption?.label ?? ''), 'id-ID'),
    )

    return [
      { value: 'all', label: 'Semua kelas' },
      ...uniqueClassOptions,
    ]
  }, [shouldShowClassFilter, staffList])

  const resolvedSelectedClass = classOptions.some((option) => option.value === selectedClass)
    ? selectedClass
    : 'all'

  useEffect(() => {
    listContainerRef.current?.scrollTo({
      top: 0,
      behavior: 'auto',
    })
  }, [searchTerm, resolvedSelectedClass])

  const handleClose = () => {
    setSearchTerm('')
    setSelectedClass('all')
    onClose?.()
  }

  const filteredList = staffList.filter((item) => {
    const keyword = searchTerm.trim().toLowerCase()
    const itemName = String(item?.name ?? '').toLowerCase()
    const itemMajor = String(item?.major ?? '').toLowerCase()
    const itemSubtitle = String(item?.subtitle ?? '').toLowerCase()
    const itemClassName = String(item?.className ?? '').toLowerCase()
    const itemNisn = String(item?.nisn ?? '').toLowerCase()
    const itemClassValue = String(item?.classId ?? item?.className ?? '').trim()
    const matchesClassFilter =
      !shouldShowClassFilter || resolvedSelectedClass === 'all' || itemClassValue === resolvedSelectedClass
    const matchesKeyword =
      !keyword
      || itemName.includes(keyword)
      || itemMajor.includes(keyword)
      || itemSubtitle.includes(keyword)
      || itemClassName.includes(keyword)
      || itemNisn.includes(keyword)

    return matchesClassFilter && matchesKeyword
  })

  function renderMeta(item, isPendingItem) {
    const className = String(item?.className ?? '').trim()
    const major = String(item?.major ?? '').trim()
    const subtitle = String(item?.subtitle ?? '').trim()
    const roleLabel = major && major !== className ? major : ''
    const secondaryText = subtitle && subtitle !== className && subtitle !== major ? subtitle : ''
    const classToneClassName = isPendingItem
      ? 'bg-white text-primary'
      : 'bg-primary-subtle text-primary'
    const roleToneClassName = isPendingItem
      ? 'bg-info-subtle text-primary'
      : 'bg-light text-secondary'

    if (staffType === 'siswa') {
      return (
        <div className="mt-2 d-flex flex-wrap align-items-center gap-2">
          {className ? (
            <span className={`rounded-pill px-3 py-1 small fw-semibold ${classToneClassName}`}>
              {className}
            </span>
          ) : null}
          {roleLabel ? (
            <span className={`rounded-pill px-3 py-1 small fw-medium ${roleToneClassName}`}>
              {roleLabel}
            </span>
          ) : null}
          {secondaryText ? (
            <span className={`small ${isPendingItem ? 'text-primary' : 'text-muted'}`}>
              {secondaryText}
            </span>
          ) : null}
        </div>
      )
    }

    return (
      <div className="mt-2 d-flex flex-wrap align-items-center gap-2">
        {major ? (
          <span className={`rounded-pill px-3 py-1 small fw-medium ${roleToneClassName}`}>
            {major}
          </span>
        ) : null}
        {secondaryText || subtitle ? (
          <span className={`small ${isPendingItem ? 'text-primary' : 'text-muted'}`}>
            {secondaryText || subtitle}
          </span>
        ) : null}
      </div>
    )
  }

  const footer = (
    <>
      <button
        type="button"
        className="btn btn-outline-secondary"
        onClick={handleClose}
        disabled={isSubmittingSelection}
      >
        Tutup
      </button>
    </>
  )

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={title}
      subtitle={subtitle}
      size="lg"
      maxWidth="760px"
      footer={footer}
    >
      <div className="d-flex flex-column gap-3">
        <div className={`row g-3 align-items-end ${shouldShowClassFilter ? '' : 'justify-content-start'}`}>
          <div className={shouldShowClassFilter ? 'col-md-7' : 'col-12'}>
            <label className="form-label fw-medium">Cari {staffLabel}</label>
            <div className="input-group">
              <span className="input-group-text bg-white">
                <i className="bi bi-search text-muted"></i>
              </span>
              <input
                type="search"
                placeholder={`Cari ${staffLabel.toLowerCase()}...`}
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                disabled={isSubmittingSelection}
                className="form-control"
              />
            </div>
          </div>

          {shouldShowClassFilter ? (
            <div className="col-md-5">
              <FormSelect
                label="Filter Kelas"
                value={resolvedSelectedClass}
                onChange={(event) => setSelectedClass(event.target.value)}
                options={classOptions}
                placeholder={null}
                disabled={isSubmittingSelection}
                wrapperClassName="mb-0"
              />
            </div>
          ) : null}
        </div>

        {isLoading ? (
          <div className="d-flex align-items-center justify-content-center py-5 text-muted">
            <div className="spinner-border spinner-border-sm text-primary me-2" role="status" />
            <span>Memuat daftar {staffLabel.toLowerCase()}...</span>
          </div>
        ) : null}

        {!isLoading && isSubmittingSelection ? (
          <div className="alert alert-primary d-flex align-items-center gap-2 mb-0">
            <div className="spinner-border spinner-border-sm" role="status" />
            <span>Menambahkan {staffLabel.toLowerCase()} ke jadwal...</span>
          </div>
        ) : null}

        {!isLoading && errorMessage ? (
          <div className="alert alert-danger mb-0">{errorMessage}</div>
        ) : null}

        {!isLoading && !errorMessage ? (
          <div
            ref={listContainerRef}
            className="d-flex flex-column gap-2 pe-1"
            style={{ maxHeight: '420px', overflowY: 'auto' }}
          >
            {filteredList.length > 0 ? (
              filteredList.map((item) => {
                const isPendingItem = String(pendingStaffId) === String(item.id)

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSearchTerm('')
                      setSelectedClass('all')
                      onSelect(item)
                    }}
                    disabled={isSubmittingSelection}
                    className={`btn text-start border rounded-4 p-3 ${
                      isPendingItem
                        ? 'border-primary bg-primary-subtle'
                        : 'border-light-subtle bg-white hover-shadow'
                    }`}
                    style={{
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <div className="d-flex align-items-start gap-3">
                      <div
                        className="d-flex align-items-center justify-content-center rounded-circle bg-primary text-white fw-bold flex-shrink-0"
                        style={{ width: 42, height: 42 }}
                      >
                        {String(item?.name ?? '?').charAt(0)}
                      </div>
                      <div className="flex-grow-1 min-w-0">
                        <div className="fw-semibold text-dark text-truncate">
                          {item?.name ?? '-'}
                        </div>
                        {isPendingItem ? (
                          <div className="mt-2 small text-primary">
                            Sedang ditambahkan ke jadwal...
                          </div>
                        ) : renderMeta(item, isPendingItem)}
                      </div>
                    </div>
                  </button>
                )
              })
            ) : (
              <div className="py-5 text-center text-muted">
                {staffType === 'guru'
                  ? 'Guru tidak ditemukan'
                  : resolvedSelectedClass !== 'all'
                    ? 'Tidak ada siswa pada kelas yang dipilih'
                    : 'Siswa tidak ditemukan'}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </Modal>
  )
}

export default PilihSiswaModal
