import { useState } from 'react'
import Button from '../../../../components/ui/Button.jsx'
import { Card, CardBody } from '../../../../components/ui/Card.jsx'
import Modal from '../../../../components/ui/Modal.jsx'

function PresensiQrPanel({
  isLoading = false,
  isViewingToday = false,
  isGeneratingQr = false,
  dailyScheduleRows = [],
  sharedQr = null,
  qrError = '',
  selectedDate = '',
  onActivateQr,
}) {
  const [isQrModalOpen, setIsQrModalOpen] = useState(false)

  const handleOpenQr = async () => {
    if (sharedQr?.image) {
      setIsQrModalOpen(true)
      return
    }

    const nextQr = await onActivateQr?.()

    if (nextQr?.image) {
      setIsQrModalOpen(true)
    }
  }

  return (
    <>
      <Card className="border-0 shadow-sm h-100 overflow-hidden">
        <CardBody className="p-3 d-flex flex-column h-100">
          <div className="d-flex flex-column flex-lg-row align-items-lg-start justify-content-between gap-2 mb-3">
            <div>
              <h3 className="mb-0 fw-semibold" style={{ lineHeight: 1.1, fontSize: '0.95rem' }}>
                QR presensi harian
              </h3>
            </div>

            <Button
              variant="primary"
              onClick={() => {
                void handleOpenQr()
              }}
              disabled={isLoading || isGeneratingQr || !dailyScheduleRows.length || !isViewingToday}
              className="btn-sm rounded-pill px-2 py-1 align-self-lg-start"
            >
              {isGeneratingQr ? 'Menyiapkan QR...' : 'Tampilkan QR'}
            </Button>
          </div>

          <div className="border-top pt-3 mb-3"></div>

          {isViewingToday && sharedQr?.image ? (
            <div className="d-flex flex-column gap-3 flex-grow-1">
              <div
                className="rounded-3 border bg-light-subtle p-3"
              >
                <div className="fw-semibold mb-2" style={{ fontSize: '0.92rem' }}>
                  QR presensi harian coffeeshop
                </div>
                <div className="text-muted" style={{ fontSize: '0.82rem' }}>
                  Berlaku untuk petugas terjadwal pada {sharedQr.tanggal || selectedDate}.
                </div>
                {sharedQr.expiresAt ? (
                  <div className="text-muted mt-2 small">
                    Berlaku sampai {new Date(sharedQr.expiresAt).toLocaleString('id-ID')}
                  </div>
                ) : null}
                <div className="text-muted small mt-2">
                  Tekan tombol <span className="fw-semibold">Tampilkan QR</span> untuk membuka QR di modal.
                </div>
              </div>
            </div>
          ) : (
            <div
              className="rounded-3 border border-dashed bg-light-subtle p-3 text-center flex-grow-1 d-flex align-items-center justify-content-center"
            >
              <div>
                <div className="fw-semibold fs-5 mb-2">
                  {isViewingToday ? 'QR belum aktif' : 'QR tidak tersedia'}
                </div>
                <div className="text-muted">
                  {qrError || 'Aktifkan QR harian supaya petugas bisa scan dari halaman mereka.'}
                </div>
                <div className="text-muted small mt-3">
                  Petugas hari ini: {dailyScheduleRows.length} | Tanggal: {selectedDate || '-'}
                </div>
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      <Modal
        show={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        title="QR presensi harian"
        subtitle={sharedQr?.tanggal || selectedDate}
        size="lg"
        maxWidth="42rem"
      >
        <div className="d-flex flex-column gap-3">
          <div
            className="rounded-3 border bg-light-subtle p-3 text-center"
          >
            {sharedQr?.image ? (
              <img
                src={sharedQr.image}
                alt="QR presensi harian"
                className="img-fluid"
                style={{ width: '100%', maxWidth: '420px' }}
              />
            ) : null}
          </div>

          <div
            className="rounded-3 border bg-light-subtle p-3"
          >
            <div className="fw-semibold mb-2" style={{ fontSize: '1rem' }}>
              QR presensi harian coffeeshop
            </div>
            <div className="text-muted" style={{ fontSize: '0.95rem' }}>
              Berlaku untuk petugas terjadwal pada {sharedQr?.tanggal || selectedDate}.
            </div>
            {sharedQr?.expiresAt ? (
              <div className="text-muted mt-2 small">
                Berlaku sampai {new Date(sharedQr.expiresAt).toLocaleString('id-ID')}
              </div>
            ) : null}
          </div>
        </div>
      </Modal>
    </>
  )
}

export default PresensiQrPanel

