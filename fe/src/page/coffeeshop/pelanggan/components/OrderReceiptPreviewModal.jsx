import Button from '../../../../components/ui/Button.jsx'

const formatCurrency = (value) => `Rp${Number(value || 0).toLocaleString('id-ID')}`

const formatDateTime = (dateStr) => {
  if (!dateStr) return '-'
  try {
    const date = new Date(dateStr)
    if (isNaN(date.getTime())) return dateStr
    const day = String(date.getDate()).padStart(2, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const year = date.getFullYear()
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${day}/${month}/${year} ${hours}:${minutes}`
  } catch {
    return dateStr
  }
}

function OrderReceiptPreviewModal({
  open,
  order,
  onClose,
  onPrint,
  isPrinting = false,
  errorMessage = '',
}) {
  if (!open) {
    return null
  }

  const subtotal = (order?.items || []).reduce(
    (sum, item) => sum + Number(item.lineTotal || 0),
    0,
  )

  const renderBarcode = (code) => {
    const cleanCode = String(code || 'BOP-00000').toUpperCase()
    const bars = []
    
    // Generate stable pseudorandom bar sequence based on character codes
    for (let i = 0; i < cleanCode.length; i++) {
      const charCode = cleanCode.charCodeAt(i)
      const w1 = (charCode % 3) + 1
      const w2 = ((charCode >> 1) % 2) + 1
      const w3 = ((charCode >> 2) % 3) + 1
      const w4 = ((charCode >> 3) % 2) + 1
      
      bars.push(<div key={`b-${i}-1`} style={{ width: `${w1}px` }} className="h-8 bg-slate-900 shrink-0" />)
      bars.push(<div key={`b-${i}-2`} style={{ width: `${w2}px` }} className="h-8 bg-white shrink-0" />)
      bars.push(<div key={`b-${i}-3`} style={{ width: `${w3}px` }} className="h-8 bg-slate-900 shrink-0" />)
      bars.push(<div key={`b-${i}-4`} style={{ width: `${w4}px` }} className="h-8 bg-white shrink-0" />)
    }

    return (
      <div className="flex flex-col items-center justify-center pt-5 pb-2">
        <div className="flex items-stretch bg-white px-2 py-0.5 select-none overflow-hidden max-w-[280px]">
          {/* Start guard */}
          <div className="w-[1.5px] h-8 bg-slate-900 shrink-0" />
          <div className="w-[1px] h-8 bg-white shrink-0" />
          <div className="w-[1px] h-8 bg-slate-900 shrink-0" />
          <div className="w-[1px] h-8 bg-white shrink-0" />
          {bars}
          {/* Stop guard */}
          <div className="w-[1px] h-8 bg-slate-900 shrink-0" />
          <div className="w-[1px] h-8 bg-white shrink-0" />
          <div className="w-[1.5px] h-8 bg-slate-900 shrink-0" />
        </div>
        <span className="text-[9px] tracking-[0.25em] text-slate-500 font-mono mt-1.5 font-bold">
          {cleanCode}
        </span>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#162031]/45 p-4">
      {/* Scope styles directly inside component to prevent leak and guarantee loading */}
      <style dangerouslySetInnerHTML={{ __html: `
        .receipt-paper {
          position: relative;
          background: #ffffff;
          box-shadow: 0 15px 35px -5px rgba(27, 36, 52, 0.1), 0 10px 15px -8px rgba(27, 36, 52, 0.08);
        }
        .receipt-paper::before {
          content: '';
          position: absolute;
          top: -6px;
          left: 0;
          width: 100%;
          height: 6px;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Cpolygon points='0,6 5,0 10,6' fill='%23ffffff'/%3E%3C/svg%3E");
          background-repeat: repeat-x;
          background-size: 10px 6px;
          z-index: 10;
        }
        .receipt-paper::after {
          content: '';
          position: absolute;
          bottom: -6px;
          left: 0;
          width: 100%;
          height: 6px;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 6'%3E%3Cpolygon points='0,0 5,6 10,0' fill='%23ffffff'/%3E%3C/svg%3E");
          background-repeat: repeat-x;
          background-size: 10px 6px;
          z-index: 10;
        }
      `}} />

      <div className="flex max-h-[90vh] w-full max-w-[640px] flex-col overflow-hidden rounded-[28px] border border-[#dbe3ef] bg-white shadow-[0_30px_80px_rgba(27,36,52,0.18)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#eef1f5] px-5 py-4">
          <div>
            <p className="text-xl font-bold text-[#162031]">Preview Nota</p>
            <p className="text-sm text-[#7f8795]">
              {order?.orderNumber || '-'} • {order?.customerName || 'Pelanggan'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#d7e0ee] bg-white text-[#35537a] hover:bg-slate-50 transition-colors"
          >
            <i className="bi bi-x-lg"></i>
          </button>
        </div>

        {/* Receipt Container */}
        <div className="flex-1 overflow-y-auto bg-slate-100 px-5 py-8">
          <div className="receipt-paper mx-auto my-2 w-full max-w-[380px] p-6 font-mono text-[11px] text-slate-800 uppercase leading-relaxed select-none">
            {/* Store Header */}
            <div className="text-center space-y-0.5">
              <h3 className="text-sm font-bold tracking-wider text-slate-900">BOP'S COFFEE & EATERY</h3>
              <p className="text-[10px] text-slate-500 font-medium">SMK BOPKRI 2 YOGYAKARTA</p>
              <p className="text-[9px] text-slate-400">JL. WARDHANI NO.2, KOTABARU, YOGYAKARTA</p>
              <p className="text-[9px] text-slate-400">TELP: (0274) 513075</p>
            </div>

            <div className="my-3 text-center tracking-tighter text-slate-300">
              =======================================
            </div>

            {/* Metadata Info */}
            <div className="space-y-0.5 text-slate-700">
              <div className="flex justify-between">
                <span>NO. NOTA : {order?.orderNumber || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span>TANGGAL  : {formatDateTime(order?.submittedAt)}</span>
              </div>
              <div className="flex justify-between">
                <span>KASIR    : SISWA SMK BOPKRI 2</span>
              </div>
              <div className="flex justify-between">
                <span>PELANGGAN: {order?.customerName || 'PELANGGAN'}</span>
              </div>
              <div className="flex justify-between">
                <span>TIPE     : {order?.typeLabel || order?.type || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span>STATUS   : {order?.statusLabel || '-'}</span>
              </div>
              {order?.paymentMethod && (
                <div className="flex justify-between">
                  <span>BAYAR    : {order.paymentMethod}</span>
                </div>
              )}
            </div>

            <div className="my-3 text-center tracking-tighter text-slate-300">
              =======================================
            </div>

            {/* Items Section */}
            <div className="space-y-2">
              {(order?.items || []).map((item) => (
                <div key={item.id} className="space-y-0.5">
                  <div className="font-bold text-slate-900">{item.name}</div>
                  <div className="flex justify-between text-slate-600">
                    <span>  {item.qty} X {formatCurrency(item.unitPrice)}</span>
                    <span>{formatCurrency(item.lineTotal)}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="my-3 text-center tracking-tighter text-slate-300">
              ---------------------------------------
            </div>

            {/* Totals Summary */}
            <div className="space-y-1 text-slate-700">
              <div className="flex justify-between">
                <span>SUBTOTAL</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              {Number(order?.discountAmount || 0) > 0 ? (
                <div className="flex justify-between text-red-600 font-bold">
                  <span>DISKON</span>
                  <span>-{formatCurrency(order?.discountAmount)}</span>
                </div>
              ) : null}
              {order?.type === 'pre_order' ? (
                <>
                  <div className="flex justify-between">
                    <span>DP (UANG MUKA)</span>
                    <span>{formatCurrency(order?.downPayment || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>SISA PELUNASAN</span>
                    <span>{formatCurrency(Math.max(0, (order?.totalPrice || 0) - (order?.downPayment || 0)))}</span>
                  </div>
                </>
              ) : null}
              <div className="my-2 text-center tracking-tighter text-slate-300">
                ---------------------------------------
              </div>
              <div className="flex justify-between font-bold text-slate-900 text-xs">
                <span>TOTAL BAYAR</span>
                <span>{formatCurrency(order?.totalPrice || 0)}</span>
              </div>
            </div>

            <div className="my-3 text-center tracking-tighter text-slate-300">
              =======================================
            </div>

            {/* Footer */}
            <div className="text-center space-y-0.5 text-[9px] text-slate-500 font-medium">
              <p className="font-bold text-slate-700">TERIMA KASIH</p>
              <p>ATAS KUNJUNGAN & PEMESANAN ANDA</p>
              <p>BOP'S COFFEE & EATERY - SMK BOPKRI 2</p>
            </div>

            {/* Barcode */}
            {renderBarcode(order?.orderNumber)}
          </div>

          {errorMessage ? (
            <div className="mx-auto mt-6 max-w-[380px] rounded-[14px] border border-[#f3d1d1] bg-[#fff6f6] px-4 py-3 text-sm text-[#c24343]">
              {errorMessage}
            </div>
          ) : null}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap justify-end gap-3 border-t border-[#eef1f5] px-5 py-4">
          <Button type="button" variant="outline" onClick={onClose} className="rounded-[16px] px-5 py-2.5">
            Tutup
          </Button>
          <Button type="button" onClick={onPrint} disabled={isPrinting} className="rounded-[16px] px-5 py-2.5">
            {isPrinting ? 'Mencetak...' : 'Cetak Nota'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export default OrderReceiptPreviewModal
