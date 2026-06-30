import { useMemo, useState } from 'react'
import FormInput from '../../../../components/ui/FormInput.jsx'
import FormSelect from '../../../../components/ui/FormSelect.jsx'
import Modal from '../../../../components/ui/Modal.jsx'

function createEmptyDetail() {
  return {
    id: '',
    kategori: '',
    elemenKompetensi: '',
    nilai: '',
    capaian: '',
    keterangan: '',
  }
}

function getFormState(initialData) {
  return {
    idJadwalCoffeeshop: String(initialData?.jadwalId ?? ''),
    nilaiKinerja: String(initialData?.nilaiAkhir ?? ''),
    ketKinerja: initialData?.catatan ?? '',
    detailPenilaian: Array.isArray(initialData?.detailPenilaian) && initialData.detailPenilaian.length > 0
      ? initialData.detailPenilaian.map((detail) => ({
        id: detail?.id ?? '',
        kategori: detail?.kategori ?? '',
        elemenKompetensi: detail?.elemenKompetensi ?? '',
        nilai: String(detail?.nilai ?? ''),
        capaian: detail?.capaian ?? '',
        keterangan: detail?.keterangan ?? '',
      }))
      : [createEmptyDetail()],
  }
}

function PenilaianFormModal({
  isOpen,
  title,
  submitLabel,
  initialData,
  scheduleOptions = [],
  errorMessage = '',
  isLoadingSchedules = false,
  isSubmitting = false,
  onClose,
  onSubmit,
}) {
  const [formData, setFormData] = useState(() => getFormState(initialData))

  const selectedSchedule = useMemo(
    () => scheduleOptions.find((item) => String(item.value) === String(formData.idJadwalCoffeeshop)) ?? null,
    [formData.idJadwalCoffeeshop, scheduleOptions],
  )

  const handleHeaderChange = (event) => {
    const { name, value } = event.target

    setFormData((current) => ({
      ...current,
      [name]: value,
    }))
  }

  const handleDetailChange = (index, key, value) => {
    setFormData((current) => ({
      ...current,
      detailPenilaian: current.detailPenilaian.map((detail, detailIndex) => (
        detailIndex === index
          ? { ...detail, [key]: value }
          : detail
      )),
    }))
  }

  const handleAddDetail = () => {
    setFormData((current) => ({
      ...current,
      detailPenilaian: [...current.detailPenilaian, createEmptyDetail()],
    }))
  }

  const handleRemoveDetail = (index) => {
    setFormData((current) => ({
      ...current,
      detailPenilaian: current.detailPenilaian.filter((_, detailIndex) => detailIndex !== index),
    }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    onSubmit?.(formData)
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle="Isi penilaian kinerja siswa Coffee Shop."
      size="lg"
      maxWidth="980px"
      scrollBody
      contentMaxHeight="calc(100vh - 3rem)"
      footer={(
        <div className="w-100 d-flex justify-content-end gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Batal
          </button>
          <button
            type="submit"
            form="penilaian-form"
            className="btn btn-primary"
            disabled={isSubmitting || isLoadingSchedules}
          >
            {isSubmitting ? 'Menyimpan...' : submitLabel}
          </button>
        </div>
      )}
    >
      <form id="penilaian-form" onSubmit={handleSubmit}>
        <div style={{ maxHeight: 'calc(100vh - 12rem)', overflowY: 'auto', paddingRight: '4px', overflowX: 'hidden' }}>
          {errorMessage ? (
            <div className="alert alert-danger py-2 mb-3" role="alert">
              {errorMessage}
            </div>
          ) : null}

          <div className="row g-3">
            <div className="col-12 col-md-8">
              <FormSelect
                label="Jadwal Siswa"
                name="idJadwalCoffeeshop"
                value={formData.idJadwalCoffeeshop}
                onChange={handleHeaderChange}
                options={scheduleOptions}
                helperText={isLoadingSchedules ? 'Memuat jadwal siswa...' : 'Pilih jadwal siswa yang akan dinilai.'}
                required
                disabled={isSubmitting || isLoadingSchedules}
                wrapperClassName="mb-0"
              />
            </div>
            <div className="col-12 col-md-4">
              <FormInput
                label="Nilai Akhir"
                name="nilaiKinerja"
                value={formData.nilaiKinerja}
                onChange={handleHeaderChange}
                inputMode="decimal"
                min={0}
                max={100}
                required
                disabled={isSubmitting}
                wrapperClassName="mb-0"
              />
            </div>
            <div className="col-12">
              <div className="rounded border bg-light-subtle px-3 py-3">
                <div className="small text-muted mb-1">Info Siswa</div>
                <div className="fw-semibold text-dark">{selectedSchedule?.studentName || '-'}</div>
                <div className="small text-muted">
                  {selectedSchedule?.className || '-'}
                  {selectedSchedule?.roleLabel ? ` - ${selectedSchedule.roleLabel}` : ''}
                </div>
              </div>
            </div>
            <div className="col-12">
              <FormInput
                label="Catatan Penilaian"
                name="ketKinerja"
                value={formData.ketKinerja}
                onChange={handleHeaderChange}
                placeholder="Catatan singkat penilaian"
                disabled={isSubmitting}
                wrapperClassName="mb-0"
              />
            </div>
          </div>

          <div className="d-flex justify-content-between align-items-center mt-4 mb-3">
            <div>
              <h6 className="mb-1">Detail Penilaian</h6>
              <div className="small text-muted">
                Tambahkan elemen kompetensi yang dinilai.
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-outline-primary"
              onClick={handleAddDetail}
              disabled={isSubmitting}
            >
              <i className="bi bi-plus-lg me-1"></i>
              Tambah Detail
            </button>
          </div>

          <div className="d-flex flex-column gap-3">
            {formData.detailPenilaian.map((detail, index) => (
              <div key={detail.id || `detail-${index}`} className="rounded border bg-light-subtle px-3 py-3">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <div className="fw-semibold text-dark">Detail #{index + 1}</div>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    onClick={() => handleRemoveDetail(index)}
                    disabled={isSubmitting || formData.detailPenilaian.length === 1}
                  >
                    Hapus
                  </button>
                </div>

                <div className="row g-3">
                  <div className="col-12 col-md-4">
                    <FormInput
                      label="Kategori"
                      value={detail.kategori}
                      onChange={(event) => handleDetailChange(index, 'kategori', event.target.value)}
                      required
                      disabled={isSubmitting}
                      wrapperClassName="mb-0"
                    />
                  </div>
                  <div className="col-12 col-md-8">
                    <FormInput
                      label="Elemen Kompetensi"
                      value={detail.elemenKompetensi}
                      onChange={(event) => handleDetailChange(index, 'elemenKompetensi', event.target.value)}
                      required
                      disabled={isSubmitting}
                      wrapperClassName="mb-0"
                    />
                  </div>
                  <div className="col-12 col-md-3">
                    <FormInput
                      label="Nilai"
                      value={detail.nilai}
                      onChange={(event) => handleDetailChange(index, 'nilai', event.target.value)}
                      inputMode="decimal"
                      min={0}
                      max={100}
                      required
                      disabled={isSubmitting}
                      wrapperClassName="mb-0"
                    />
                  </div>
                  <div className="col-12 col-md-4">
                    <FormInput
                      label="Capaian"
                      value={detail.capaian}
                      onChange={(event) => handleDetailChange(index, 'capaian', event.target.value)}
                      disabled={isSubmitting}
                      wrapperClassName="mb-0"
                    />
                  </div>
                  <div className="col-12 col-md-5">
                    <FormInput
                      label="Keterangan"
                      value={detail.keterangan}
                      onChange={(event) => handleDetailChange(index, 'keterangan', event.target.value)}
                      disabled={isSubmitting}
                      wrapperClassName="mb-0"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </form>
    </Modal>
  )
}

export default PenilaianFormModal
