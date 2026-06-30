import { useState } from 'react'
import Button from '../../../../components/ui/Button.jsx'

const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

const formatKasirCurrency = (value) => currencyFormatter.format(Number(value || 0))

function ShoppingBagIcon({ className = 'h-6 w-6' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.8}
        d="M6 7h12l-1 11a2 2 0 01-2 2H9a2 2 0 01-2-2L6 7zm3 0V6a3 3 0 016 0v1"
      />
    </svg>
  )
}

function MinusIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14" />
    </svg>
  )
}

function PlusIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v14m-7-7h14" />
    </svg>
  )
}

function MenuImage({
  src,
  alt,
  className,
  fallbackClassName,
  iconClassName = 'h-6 w-6',
}) {
  const [failedSrc, setFailedSrc] = useState('')

  if (!src || failedSrc === src) {
    return (
      <div className={fallbackClassName}>
        <ShoppingBagIcon className={iconClassName} />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setFailedSrc(src)}
    />
  )
}

function KasirMenuCard({
  menu,
  onAdd = undefined,
  isDisabled = false,
}) {
  const hasDiscount = Number(menu?.discountAmount || 0) > 0

  return (
    <article className="flex h-full flex-col rounded-[22px] border border-[#dfe6f0] bg-white p-3.5 shadow-[0_10px_24px_rgba(27,36,52,0.05)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(27,36,52,0.08)]">
      <div className="flex gap-3">
        <MenuImage
          src={menu?.image}
          alt={menu?.name}
          className="h-[72px] w-[72px] shrink-0 rounded-[18px] object-cover"
          fallbackClassName="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-[18px] bg-[linear-gradient(145deg,#fff1db_0%,#ffd9a7_100%)] text-[#b56c16] shadow-[inset_0_0_0_1px_rgba(181,108,22,0.08)]"
          iconClassName="h-5 w-5"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="line-clamp-2 text-[17px] font-semibold leading-snug text-[#17202f]">
                {menu.name}
              </p>
              <p className="mt-1 text-xs text-[#6f7787]">{menu.category}</p>
            </div>
            <span className="rounded-full bg-[#edf4ff] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2f4f84]">
              {menu.stockLabel}
            </span>
          </div>

          <div className="mt-3 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[17px] font-semibold text-[#17202f]">
                {formatKasirCurrency(menu.finalPrice)}
              </p>
              {hasDiscount ? (
                <p className="mt-1 text-[11px] text-[#7c8798]">
                  Hemat {formatKasirCurrency(menu.discountAmount)} per item
                </p>
              ) : menu.isOrderable ? (
                <p className="mt-1 text-[11px] text-[#6f7787]">
                  Siap ditambahkan ke pesanan
                </p>
              ) : (
                <p className="mt-1 text-[11px] font-medium text-[#c24343]">
                  Stok habis sementara
                </p>
              )}
            </div>

            <Button
              variant="primary"
              size="sm"
              className="min-h-9 rounded-[12px] px-3 text-xs font-semibold shadow-[0_10px_18px_rgba(47,103,166,0.18)]"
              onClick={() => onAdd?.(menu)}
              disabled={isDisabled || !menu.isOrderable}
            >
              Tambah
            </Button>
          </div>
        </div>
      </div>
    </article>
  )
}

function CartItemRow({
  item,
  onIncrease = undefined,
  onDecrease = undefined,
  disabled = false,
}) {
  return (
    <div className="flex items-center gap-3 border-b border-[#edf1f6] px-4 py-3.5 last:border-b-0">
      <MenuImage
        src={item?.image}
        alt={item?.name}
        className="h-14 w-14 shrink-0 rounded-[16px] object-cover"
        fallbackClassName="grid h-14 w-14 shrink-0 place-items-center rounded-[16px] bg-[linear-gradient(145deg,#fff1db_0%,#ffd9a7_100%)] text-[#b56c16]"
        iconClassName="h-4 w-4"
      />

      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-semibold text-[#17202f]">{item.name}</p>
        <p className="mt-1 text-xs text-[#6f7787]">{formatKasirCurrency(item.unitPrice)}</p>
        {item.discountAmount > 0 ? (
          <p className="mt-1 text-[11px] text-[#7c8798]">
            Promo {formatKasirCurrency(item.discountAmount)}
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onDecrease?.(item.menuId)}
          disabled={disabled}
          className="grid h-8 w-8 place-items-center rounded-[10px] !border-[#d8e0eb] !bg-white !px-0 !py-0 !text-[#2f4f84] shadow-none hover:!bg-[#eef4ff] disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={`Kurangi ${item.name}`}
        >
          <MinusIcon className="h-3.5 w-3.5" />
        </Button>
        <span className="min-w-5 text-center text-sm font-semibold text-[#17202f]">
          {item.qty}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onIncrease?.(item.menuId)}
          disabled={disabled || item.qty >= item.stockAvailable}
          className="grid h-8 w-8 place-items-center rounded-[10px] !border-[#d8e0eb] !bg-white !px-0 !py-0 !text-[#2f4f84] shadow-none hover:!bg-[#eef4ff] disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={`Tambah ${item.name}`}
        >
          <PlusIcon className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  )
}

export {
  CartItemRow,
  KasirMenuCard,
  ShoppingBagIcon,
}
