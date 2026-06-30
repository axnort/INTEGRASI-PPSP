function normalizeDate(date) {
  const nextDate = new Date(date)
  nextDate.setHours(0, 0, 0, 0)
  return nextDate
}

function getStartOfWeek(date, weekStartsOn = 1) {
  const normalizedDate = normalizeDate(date)
  const day = normalizedDate.getDay()
  const diff = (day - weekStartsOn + 7) % 7
  normalizedDate.setDate(normalizedDate.getDate() - diff)
  return normalizedDate
}

function addDays(date, amount) {
  const nextDate = normalizeDate(date)
  nextDate.setDate(nextDate.getDate() + amount)
  return nextDate
}

function toInputDateValue(date) {
  const normalizedDate = normalizeDate(date)
  const year = normalizedDate.getFullYear()
  const month = String(normalizedDate.getMonth() + 1).padStart(2, '0')
  const day = String(normalizedDate.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatWeekLabel(date, locale, weekStartsOn) {
  const start = getStartOfWeek(date, weekStartsOn)
  const end = addDays(start, 4)

  const formatter = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })

  return `${formatter.format(start)} - ${formatter.format(end)}`
}

function CalendarFilter({
  date,
  onDateChange,
  locale = 'id-ID',
  selectionMode = 'day',
  weekStartsOn = 1,
}) {
  const selectedDate = normalizeDate(date ?? new Date())
  const inputValue = toInputDateValue(selectedDate)
  const isWeekMode = selectionMode === 'week'
  const helperLabel = isWeekMode
    ? `Periode minggu: ${formatWeekLabel(selectedDate, locale, weekStartsOn)}`
    : selectedDate.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })

  const commitDate = (nextDate) => {
    const normalized = normalizeDate(nextDate)
    onDateChange?.(isWeekMode ? getStartOfWeek(normalized, weekStartsOn) : normalized)
  }

  return (
    <div className="d-flex flex-column gap-2">
      <label className="form-label mb-0 small fw-semibold">
        {isWeekMode ? 'Tanggal Acuan Minggu' : 'Tanggal'}
      </label>

      <div className="d-flex flex-wrap align-items-center gap-2">
        <button
          type="button"
          className="btn btn-sm btn-outline-secondary"
          onClick={() => commitDate(addDays(selectedDate, isWeekMode ? -7 : -1))}
          aria-label={isWeekMode ? 'Minggu sebelumnya' : 'Tanggal sebelumnya'}
        >
          <i className="bi bi-chevron-left"></i>
        </button>

        <div style={{ minWidth: '220px', flex: '1 1 220px', maxWidth: '340px' }}>
          <input
            type="date"
            className="form-control form-control-sm"
            value={inputValue}
            onChange={(event) => commitDate(event.target.value)}
          />
        </div>

        <button
          type="button"
          className="btn btn-sm btn-outline-secondary"
          onClick={() => commitDate(addDays(selectedDate, isWeekMode ? 7 : 1))}
          aria-label={isWeekMode ? 'Minggu berikutnya' : 'Tanggal berikutnya'}
        >
          <i className="bi bi-chevron-right"></i>
        </button>

        <button
          type="button"
          className="btn btn-sm btn-outline-primary"
          onClick={() => commitDate(new Date())}
        >
          {isWeekMode ? 'Minggu Ini' : 'Hari Ini'}
        </button>
      </div>

      <div className="form-text small text-warning mt-0">
        {helperLabel}
      </div>
    </div>
  )
}

export default CalendarFilter
