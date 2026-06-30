function getBarHeight(value, maxValue) {
  if (value <= 0 || maxValue <= 0) {
    return '12%'
  }

  return `${Math.max(18, Math.round((value / maxValue) * 100))}%`
}

function HppComparisonChart({ bars = [] }) {
  const maxValue = Math.max(...bars.map((bar) => Number(bar.numericValue ?? 0)), 0)

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="d-flex align-items-center justify-content-between gap-3">
        <div>
          <div className="small text-muted fw-semibold text-uppercase">Visual Perbandingan</div>
          <div className="fw-bold text-dark">HPP vs Harga Jual</div>
        </div>
      </div>

      <div className="mt-3 d-flex align-items-end justify-content-center flex-wrap gap-3 rounded-4 bg-slate-50 px-2 py-3">
        {bars.map((bar) => (
          <div key={bar.key} className="d-flex flex-column align-items-center gap-2">
            <div className="d-flex align-items-end" style={{ height: '110px' }}>
              <div
                className={`rounded-top-4 ${bar.colorClassName}`}
                style={{
                  width: '40px',
                  height: getBarHeight(bar.numericValue, maxValue),
                  minHeight: '20px',
                }}
              />
            </div>
            <div className="text-center">
              <div className="small fw-semibold text-dark">{bar.label}</div>
              <div className="small text-muted" style={{ fontSize: '0.85rem' }}>{bar.formattedValue}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default HppComparisonChart
