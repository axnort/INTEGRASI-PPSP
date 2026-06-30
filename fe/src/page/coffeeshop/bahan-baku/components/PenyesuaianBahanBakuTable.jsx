import PenyesuaianBahanBakuStatusBadge from './PenyesuaianBahanBakuStatusBadge.jsx'

function PenyesuaianBahanBakuTable({
  rows = [],
  onDraftChange,
  isSubmitting = false,
  formatQuantity,
  formatDifference,
}) {
  if (!rows.length) {
    return (
      <div className="grid min-h-[320px] place-items-center rounded-[24px] border border-dashed border-[#dbe4f0] bg-[#f9fbfd] px-6 text-center">
        <div className="max-w-md">
          <h3 className="text-lg font-semibold text-[#1b2434]">
            Belum ada bahan baku
          </h3>
          <p className="mt-2 text-sm leading-6 text-[#6d7686]">
            Data bahan baku yang cocok dengan pencarian belum tersedia.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-[24px] border border-[#e6edf7] bg-white">
      <div className="overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-0">
          <thead>
            <tr className="bg-[#f6f9fd]">
              <th className="px-5 py-4 text-center text-xs font-semibold uppercase tracking-[0.14em] text-[#6f7d92]">
                #
              </th>
              <th className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-[0.14em] text-[#6f7d92]">
                Nama Bahan
              </th>
              <th className="px-5 py-4 text-center text-xs font-semibold uppercase tracking-[0.14em] text-[#6f7d92]">
                Stok Saat Ini
              </th>
              <th className="px-5 py-4 text-center text-xs font-semibold uppercase tracking-[0.14em] text-[#6f7d92]">
                Sisa Hari Ini
              </th>
              <th className="px-5 py-4 text-center text-xs font-semibold uppercase tracking-[0.14em] text-[#6f7d92]">
                Satuan
              </th>
              <th className="px-5 py-4 text-center text-xs font-semibold uppercase tracking-[0.14em] text-[#6f7d92]">
                Selisih
              </th>
              <th className="px-5 py-4 text-center text-xs font-semibold uppercase tracking-[0.14em] text-[#6f7d92]">
                Status
              </th>
            </tr>
          </thead>

          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id} className="border-t border-[#eef2f7]">
                <td className="border-t border-[#eef2f7] px-5 py-4 text-center text-sm font-semibold text-[#42556f]">
                  {index + 1}
                </td>
                <td className="border-t border-[#eef2f7] px-5 py-4 text-sm font-semibold text-[#1f2937]">
                  {row.namaBahan}
                </td>
                <td className="border-t border-[#eef2f7] px-5 py-4 text-center text-sm font-medium text-[#42556f]">
                  {formatQuantity(row.currentStock)}
                </td>
                <td className="border-t border-[#eef2f7] px-5 py-4">
                  <div className="flex flex-col items-center gap-1.5">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.draftValue}
                      disabled={isSubmitting}
                      onChange={(event) => onDraftChange?.(row.id, event.target.value)}
                      className={`h-12 w-full min-w-[160px] max-w-[180px] rounded-[16px] border px-4 text-center text-sm font-semibold outline-none transition ${
                        row.status === 'invalid'
                          ? 'border-[#f0c2c5] bg-[#fff8f8] text-[#b64555] focus:border-[#d36a76]'
                          : 'border-[#dbe4f0] bg-white text-[#1b2434] focus:border-[#2f5d96]'
                      }`.trim()}
                      aria-label={`Sisa stok untuk ${row.namaBahan}`}
                    />
                    {row.status === 'invalid' ? (
                      <span className="text-[11px] font-medium text-[#c24343]">
                        Input tidak valid
                      </span>
                    ) : null}
                  </div>
                </td>
                <td className="border-t border-[#eef2f7] px-5 py-4 text-center text-sm font-medium text-[#42556f]">
                  {row.satuanBahanBaku}
                </td>
                <td className="border-t border-[#eef2f7] px-5 py-4 text-center">
                  <span
                    className={`text-sm font-semibold ${
                      row.difference === null
                        ? 'text-[#9aa2b1]'
                        : row.difference < 0
                          ? 'text-[#c24343]'
                          : row.difference > 0
                            ? 'text-[#237a4b]'
                            : 'text-[#4f5868]'
                    }`}
                  >
                    {formatDifference(row.difference)}
                  </span>
                </td>
                <td className="border-t border-[#eef2f7] px-5 py-4 text-center">
                  <PenyesuaianBahanBakuStatusBadge
                    status={row.status}
                    label={row.statusLabel}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default PenyesuaianBahanBakuTable
