function formatDisplayDate(date, locale = 'id-ID') {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return ''
  }

  return date.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function toInputValue(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return ''
  }

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function parseInputValue(value) {
  if (!value) {
    return null
  }

  const [year, month, day] = String(value).split('-').map(Number)
  return new Date(year, month - 1, day, 12, 0, 0, 0)
}

function shiftDate(date, delta) {
  const nextDate = new Date(date)
  nextDate.setDate(nextDate.getDate() + delta)
  return nextDate
}

function clampDate(date, minDate, maxDate) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return null
  }

  if (minDate instanceof Date && date < minDate) {
    return minDate
  }

  if (maxDate instanceof Date && date > maxDate) {
    return maxDate
  }

  return date
}

function CustomerCalendarFilter({
  date,
  onDateChange,
  minDate,
  maxDate,
  locale = 'id-ID',
  placeholder = 'Pilih tanggal',
}) {
  const selectedDate = date instanceof Date && !Number.isNaN(date.getTime()) ? date : null
  const helperLabel = selectedDate ? formatDisplayDate(selectedDate, locale) : placeholder

  const handleCommit = (nextDate) => {
    const clampedDate = clampDate(nextDate, minDate, maxDate)
    onDateChange?.(clampedDate)
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] border border-[#d7e0ee] bg-white text-[#265F9C] transition hover:border-[#afc2e1] hover:bg-[#e8f1fc]"
          onClick={() => handleCommit(shiftDate(selectedDate || minDate || new Date(), -1))}
        >
          <i className="bi bi-chevron-left"></i>
        </button>

        <input
          type="date"
          className="h-11 min-w-0 flex-1 rounded-[14px] border border-[#dbe3ef] bg-[#f7f9fc] px-4 text-sm font-semibold text-[#162031] outline-none focus:border-[#265F9C]"
          value={toInputValue(selectedDate)}
          min={toInputValue(minDate)}
          max={toInputValue(maxDate)}
          onChange={(event) => handleCommit(parseInputValue(event.target.value))}
        />

        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] border border-[#d7e0ee] bg-white text-[#265F9C] transition hover:border-[#afc2e1] hover:bg-[#e8f1fc]"
          onClick={() => handleCommit(shiftDate(selectedDate || minDate || new Date(), 1))}
        >
          <i className="bi bi-chevron-right"></i>
        </button>
      </div>

      <p className="text-sm text-[#d79a36]">{helperLabel}</p>
    </div>
  )
}

export default CustomerCalendarFilter
