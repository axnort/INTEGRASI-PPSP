import Button from '../../../../components/ui/Button.jsx'
import FormInput from '../../../../components/ui/FormInput.jsx'

const toInputDateValue = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return ''
  }

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function PresensiFilters({
  selectedCalendarDate,
  onDateChange,
  onSelectToday,
}) {
  return (
    <div className="rounded-3 border bg-light-subtle p-3 p-lg-4">
      <div className="row g-3 align-items-end">
        <div className="col-12 col-lg-6">
          <div className="fw-semibold mb-3">
            Tanggal
          </div>
          <div className="d-flex flex-wrap gap-2 align-items-end">
            <div className="flex-grow-1" style={{ minWidth: '12rem', maxWidth: '18rem' }}>
              <FormInput
                type="date"
                value={toInputDateValue(selectedCalendarDate)}
                onChange={(event) => onDateChange?.(new Date(event.target.value))}
                wrapperClassName="mb-0"
              />
            </div>
            <Button type="button" variant="outline" onClick={onSelectToday}>
              Hari Ini
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PresensiFilters
