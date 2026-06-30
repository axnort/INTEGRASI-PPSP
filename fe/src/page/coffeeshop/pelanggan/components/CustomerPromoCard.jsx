import { useState } from 'react'
import Button from '../../../../components/ui/Button.jsx'
import { FiGift, FiPlus, FiCheck } from './CustomerIcons.jsx'

const formatCurrency = (value) => `Rp${Number(value || 0).toLocaleString('id-ID')}`

function CustomerPromoCard({
  promo,
  isSelected = false,
  onSelect,
  disabled = false,
  actionLabel = 'Pilih promo',
  hideVisual = false,
}) {
  const [imageError, setImageError] = useState(false)
  const hasImage = promo?.image && !imageError

  return (
    <div
      className={`group w-full overflow-hidden rounded-2xl border transition-all duration-300 sm:rounded-[20px] shadow-[0_6px_20px_rgba(27,36,52,0.05)] hover:shadow-[0_12px_32px_rgba(38,95,156,0.12)] hover:-translate-y-0.5 ${
        isSelected
          ? 'border-[#265F9C] bg-[#f2f7fc] shadow-[0_10px_24px_rgba(38,95,156,0.15)]'
          : 'border-[#eef1f5] bg-white'
      }`}
    >
      {/* Image / Visual Header */}
      {!hideVisual ? (
        <div className="relative aspect-[12/5] w-full overflow-hidden border-b border-[#eef1f5] bg-[linear-gradient(145deg,#f8fafc_0%,#fff_55%,#e8f1fc_100%)]">
          {hasImage ? (
            <img
              src={promo.image}
              alt={promo?.title || 'Promo'}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[#265F9C]/70">
              <div className="grid h-8 w-8 place-items-center rounded-lg bg-white shadow-[0_4px_12px_rgba(38,95,156,0.08)]">
                <FiGift className="h-4.5 w-4.5 text-[#265F9C]" />
              </div>
            </div>
          )}

          {/* Glassmorphic Type Badge Overlay (Top Left) */}
          <div className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.12em] shadow-sm backdrop-blur-md sm:left-2.5 sm:top-2.5 sm:text-[9px] ${
            promo?.jenis === 'diskon'
              ? 'bg-[#265F9C] text-white'
              : 'bg-[#162031] text-white'
          }`}>
            <FiGift className="h-2.5 w-2.5 shrink-0" />
            {promo?.jenis === 'diskon' ? 'Diskon' : 'Bundling'}
          </div>

          {/* Translucent Status Badge (Top Right) */}
          <span
            className={`absolute right-2 top-2 shrink-0 rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.08em] shadow-sm backdrop-blur-md sm:right-2.5 sm:top-2.5 sm:text-[9px] ${
              promo?.eligible
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-[#5f6b7b] text-white'
            }`}
          >
            {promo?.eligible ? 'Aktif' : 'Belum Pas'}
          </span>
        </div>
      ) : null}

      {/* Card Content Area */}
      <div className="p-3 sm:p-4 flex flex-col gap-2">
        <div>
          {/* Subtitle / Category text */}
          <p className={`text-[9px] font-bold uppercase tracking-[0.14em] sm:text-[10px] sm:tracking-[0.16em] ${
            promo?.jenis === 'diskon' ? 'text-[#265F9C]' : 'text-slate-400'
          }`}>
            {promo?.jenis === 'diskon' ? 'PROMO DISKON' : 'PROMO BUNDLING'}
          </p>
          {/* Main Title */}
          <p className="mt-0.5 text-[14px] font-bold leading-snug text-[#162031] sm:text-[16px] group-hover:text-[#265F9C] transition-colors line-clamp-1">
            {promo?.title || promo?.namaPromo || 'Promo Spesial'}
          </p>
          {/* Promo Description */}
          <p className="mt-0.5 text-[11px] leading-relaxed text-[#6f7787] sm:text-xs line-clamp-2">
            {promo?.description || 'Promo pelanggan aktif.'}
          </p>
        </div>

        {/* Pricing / Savings Display */}
        <div className="flex flex-wrap items-center justify-between gap-1 mt-0.5">
          <div className="flex items-baseline gap-1.5">
            {promo?.jenis === 'bundling' && promo?.hargaPromo ? (
              <>
                <span className="text-[14px] font-extrabold text-[#265F9C] sm:text-[16px]">
                  {formatCurrency(promo.hargaPromo)}
                </span>
                {promo?.hargaNormal ? (
                  <span className="text-[10px] text-[#8d95a3] line-through sm:text-[11px]">
                    {formatCurrency(promo.hargaNormal)}
                  </span>
                ) : null}
              </>
            ) : promo?.discountAmount ? (
              <span className="text-[13px] font-bold text-[#265F9C] sm:text-[14px]">
                {promo?.jenis === 'diskon' ? 'Potongan Diskon' : 'Hemat'}
              </span>
            ) : null}
          </div>

          {promo?.discountAmount > 0 ? (
            <span className="rounded bg-emerald-50 text-emerald-600 border border-emerald-100 px-1.5 py-0.5 text-[9px] font-extrabold sm:text-[10px]">
              Hemat {formatCurrency(promo.discountAmount)}
            </span>
          ) : promo?.discountPerBundle > 0 ? (
            <span className="rounded bg-[#e8f1fc] text-[#265F9C] border border-[#cbdcf2] px-1.5 py-0.5 text-[9px] font-extrabold sm:text-[10px]">
              Potensi Hemat {formatCurrency(promo.discountPerBundle)}
            </span>
          ) : null}
        </div>

        {/* Missing items inline warning */}
        {promo?.missingMenuNames?.length ? (
          <p className="text-[10px] font-semibold text-rose-600 flex items-center gap-1 mt-0.5 bg-rose-50/50 border border-rose-100/50 rounded-lg px-2 py-1">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 shrink-0 mt-0.5"></span>
            <span className="line-clamp-1">Kurang: {promo.missingMenuNames.join(', ')}</span>
          </p>
        ) : null}

        {/* Action Button */}
        <Button
          type="button"
          onClick={onSelect}
          disabled={disabled}
          variant={isSelected ? 'solid' : 'outline'}
          className={`mt-1 min-h-[34px] w-full justify-center rounded-xl !py-1.5 text-[11px] font-bold transition-all sm:min-h-[38px] sm:rounded-xl sm:py-2 sm:text-[12px] flex items-center gap-1.5 ${
            isSelected
              ? '!bg-[#265F9C] !text-white hover:!bg-[#1d4b7c] shadow-[0_4px_12px_rgba(38,95,156,0.15)]'
              : '!border-[#265F9C] !text-[#265F9C] hover:!bg-[#e8f1fc]'
          }`}
        >
          {isSelected ? (
            <FiCheck className="h-3.5 w-3.5" />
          ) : !promo?.eligible ? (
            <FiPlus className="h-3 w-3" />
          ) : null}
          {actionLabel}
        </Button>
      </div>
    </div>
  )
}

export default CustomerPromoCard
