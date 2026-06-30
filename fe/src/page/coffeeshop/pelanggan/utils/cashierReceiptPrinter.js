const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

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

const openReceiptPrintWindow = (orderNumber = 'pesanan') =>
  window.open('', `print-receipt-${String(orderNumber).replace(/\W+/g, '-')}`, 'width=900,height=700')

const printOrderReceipt = (printWindow, order = {}) => {
  if (!printWindow) {
    throw new Error('Jendela cetak tidak tersedia.')
  }

  const subtotal = (order.items || []).reduce(
    (sum, item) => sum + Number(item.lineTotal || 0),
    0,
  )

  const itemsHtml = Array.isArray(order.items)
    ? order.items.map((item) => `
      <div style="margin-bottom: 8px;">
        <div style="font-weight: bold; color: #000;">${escapeHtml(item.name.toUpperCase())}</div>
        <div style="display: flex; justify-content: space-between; color: #333;">
          <span>  ${escapeHtml(item.qty)} X ${escapeHtml(formatCurrency(item.unitPrice))}</span>
          <span>${escapeHtml(formatCurrency(item.lineTotal))}</span>
        </div>
      </div>
    `).join('')
    : ''

  const cleanCode = String(order.orderNumber || 'BOP-00000').toUpperCase()
  let barcodeHtml = `
    <div style="display: flex; justify-content: center; align-items: center; flex-direction: column; margin-top: 20px; font-family: monospace;">
      <div style="display: flex; height: 28px; background: white; padding: 2px 4px; overflow: hidden; align-items: stretch; max-width: 280px; margin: 0 auto;">
        <div style="width: 1.5px; background: #000; flex-shrink: 0;"></div>
        <div style="width: 1px; background: #fff; flex-shrink: 0;"></div>
        <div style="width: 1px; background: #000; flex-shrink: 0;"></div>
        <div style="width: 1px; background: #fff; flex-shrink: 0;"></div>
  `
  for (let i = 0; i < cleanCode.length; i++) {
    const charCode = cleanCode.charCodeAt(i)
    const w1 = (charCode % 3) + 1
    const w2 = ((charCode >> 1) % 2) + 1
    const w3 = ((charCode >> 2) % 3) + 1
    const w4 = ((charCode >> 3) % 2) + 1
    barcodeHtml += `
      <div style="width: ${w1}px; background: #000; flex-shrink: 0;"></div>
      <div style="width: ${w2}px; background: #fff; flex-shrink: 0;"></div>
      <div style="width: ${w3}px; background: #000; flex-shrink: 0;"></div>
      <div style="width: ${w4}px; background: #fff; flex-shrink: 0;"></div>
    `
  }
  barcodeHtml += `
        <div style="width: 1px; background: #000; flex-shrink: 0;"></div>
        <div style="width: 1px; background: #fff; flex-shrink: 0;"></div>
        <div style="width: 1.5px; background: #000; flex-shrink: 0;"></div>
      </div>
      <div style="font-size: 9px; letter-spacing: 0.25em; color: #555; margin-top: 6px; font-weight: bold;">${escapeHtml(cleanCode)}</div>
    </div>
  `

  printWindow.document.open()
  printWindow.document.write(`
    <!doctype html>
    <html lang="id">
      <head>
        <meta charset="utf-8" />
        <title>Nota ${escapeHtml(order.orderNumber || '-')}</title>
        <style>
          * { box-sizing: border-box; }
          body {
            margin: 0;
            padding: 0;
            font-family: 'Courier New', Courier, monospace;
            font-size: 11px;
            color: #1a1a1a;
            background-color: #f1f5f9;
            text-transform: uppercase;
            line-height: 1.5;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          /* Screen Preview Centered Layout */
          .preview-container {
            display: flex;
            justify-content: center;
            padding: 40px 10px;
            width: 100%;
          }

          /* The thermal paper sheet */
          .receipt-paper {
            position: relative;
            background: #ffffff;
            width: 80mm;
            padding: 24px 20px 32px 20px;
            box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05);
          }

          /* Serration styling on screen */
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
          }

          .header { text-align: center; margin-bottom: 12px; }
          .header h3 { margin: 0 0 4px 0; font-size: 13px; font-weight: bold; letter-spacing: 1px; color: #000; }
          .header p { margin: 2px 0; font-size: 9px; color: #555; font-weight: 500; }

          .divider { text-align: center; letter-spacing: -1px; color: #ccc; margin: 8px 0; font-weight: bold; }

          .metadata { margin-bottom: 12px; color: #333; }
          .metadata-row { display: flex; justify-content: space-between; margin-bottom: 2px; }

          .items-container { margin-bottom: 12px; }

          .summary { margin-bottom: 12px; color: #333; }
          .summary-row { display: flex; justify-content: space-between; margin-bottom: 4px; }
          .total-row { display: flex; justify-content: space-between; font-weight: bold; font-size: 12px; color: #000; margin-top: 8px; }

          .footer { text-align: center; font-size: 9px; color: #555; margin-top: 16px; line-height: 1.4; font-weight: 500; }
          .footer p { margin: 2px 0; }
          .footer-thanks { font-weight: bold; color: #000; margin-bottom: 4px; }

          /* Print Overrides */
          @media print {
            @page {
              margin: 0;
              size: auto;
            }
            body {
              background-color: #ffffff;
            }
            .preview-container {
              padding: 0;
            }
            .receipt-paper {
              box-shadow: none;
              padding: 10px 8px;
              width: 80mm;
            }
            .receipt-paper::before, .receipt-paper::after {
              display: none;
            }
          }
        </style>
      </head>
      <body>
        <div class="preview-container">
          <div class="receipt-paper">
            <!-- Store Header -->
            <div class="header">
              <h3>BOP'S COFFEE & EATERY</h3>
              <p>SMK BOPKRI 2 YOGYAKARTA</p>
              <p>JL. WARDHANI NO.2, KOTABARU, YOGYAKARTA</p>
              <p>TELP: (0274) 513075</p>
            </div>

            <div class="divider">=======================================</div>

            <!-- Metadata Info -->
            <div class="metadata">
              <div class="metadata-row"><span>NO. NOTA : ${escapeHtml(order.orderNumber || '-')}</span></div>
              <div class="metadata-row"><span>TANGGAL  : ${escapeHtml(formatDateTime(order.submittedAt))}</span></div>
              <div class="metadata-row"><span>KASIR    : SISWA SMK BOPKRI 2</span></div>
              <div class="metadata-row"><span>PELANGGAN: ${escapeHtml(order.customerName || 'PELANGGAN')}</span></div>
              <div class="metadata-row"><span>TIPE     : ${escapeHtml(order.typeLabel || order.type || '-')}</span></div>
              <div class="metadata-row"><span>STATUS   : ${escapeHtml(order.statusLabel || '-')}</span></div>
              ${order.paymentMethod ? `<div class="metadata-row"><span>BAYAR    : ${escapeHtml(order.paymentMethod)}</span></div>` : ''}
            </div>

            <div class="divider">=======================================</div>

            <!-- Items Section -->
            <div class="items-container">
              ${itemsHtml}
            </div>

            <div class="divider">---------------------------------------</div>

            <!-- Totals Summary -->
            <div class="summary">
              <div class="summary-row">
                <span>SUBTOTAL</span>
                <span>${escapeHtml(formatCurrency(subtotal))}</span>
              </div>
              ${Number(order.discountAmount || 0) > 0 ? `
                <div class="summary-row" style="color: #ef4444; font-weight: bold;">
                  <span>DISKON</span>
                  <span>-${escapeHtml(formatCurrency(order.discountAmount))}</span>
                </div>
              ` : ''}
              ${order.type === 'pre_order' ? `
                <div class="summary-row">
                  <span>DP (UANG MUKA)</span>
                  <span>${escapeHtml(formatCurrency(order.downPayment || 0))}</span>
                </div>
                <div class="summary-row">
                  <span>SISA PELUNASAN</span>
                  <span>${escapeHtml(formatCurrency(Math.max(0, (order.totalPrice || 0) - (order.downPayment || 0))))}</span>
                </div>
              ` : ''}
              
              <div class="divider">---------------------------------------</div>
              
              <div class="total-row">
                <span>TOTAL BAYAR</span>
                <span>${escapeHtml(formatCurrency(order.totalPrice || 0))}</span>
              </div>
            </div>

            <div class="divider">=======================================</div>

            <!-- Footer -->
            <div class="footer">
              <p class="footer-thanks">TERIMA KASIH</p>
              <p>ATAS KUNJUNGAN & PEMESANAN ANDA</p>
              <p>BOP'S COFFEE & EATERY - SMK BOPKRI 2</p>
            </div>

            <!-- Barcode -->
            ${barcodeHtml}
          </div>
        </div>
      </body>
    </html>
  `)
  printWindow.document.close()
  printWindow.focus()
  printWindow.print()
}

export { openReceiptPrintWindow, printOrderReceipt }
