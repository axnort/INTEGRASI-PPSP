import Modal from '../../../../components/ui/Modal.jsx'

function LogInventarisDetailModal({
  isOpen,
  title = 'Detail Log Inventaris',
  subtitle = 'Ringkasan data log inventaris Coffee Shop.',
  fields = [],
  onClose,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      size="md"
      maxWidth="560px"
      footer={(
        <div className="w-100 d-flex justify-content-end">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Tutup
          </button>
        </div>
      )}
    >
      <div className="w-100">
        <div className="row g-3">
          {fields.map((field) => (
            <div key={field.label} className="col-12">
              <div className="rounded border bg-light-subtle px-3 py-3">
                <div className="small text-muted mb-1">{field.label}</div>
                <div className="fw-semibold text-dark">{field.value}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  )
}

export default LogInventarisDetailModal
