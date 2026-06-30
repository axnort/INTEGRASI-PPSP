import { useState } from 'react'
import Button from '../../../../components/ui/Button.jsx'
import { FiMinus, FiPlus, FiShoppingBag } from './CustomerIcons.jsx'

const formatCurrency = (value) => `Rp${Number(value || 0).toLocaleString('id-ID')}`

function MenuCardPelanggan({ item, quantity = 0, onIncrement, onDecrement }) {
  const [imageError, setImageError] = useState(false)

  return (
    <div className="customer-menu-card flex overflow-hidden rounded-2xl border border-[#eef1f5] bg-white shadow-[0_6px_20px_rgba(27,36,52,0.05)] transition-all duration-300 hover:shadow-[0_12px_32px_rgba(38,95,156,0.12)] hover:-translate-y-0.5 sm:block sm:rounded-[20px]">
      {/* Image */}
      <div className="customer-menu-card__media aspect-square w-[38%] min-w-[110px] max-w-[140px] shrink-0 overflow-hidden bg-[linear-gradient(145deg,#e8f1fc_0%,#fff_58%,#fffcf2_100%)] sm:aspect-[4/3] sm:w-full sm:max-w-none sm:border-b lg:aspect-[16/11]">
        {item?.image && !imageError ? (
          <img
            src={item.image}
            alt={item.name || 'Menu'}
            className="h-full w-full object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-[#265F9C]">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white shadow-[0_8px_18px_rgba(38,95,156,0.12)] sm:h-14 sm:w-14">
              <FiShoppingBag className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="customer-menu-card__body flex min-w-0 flex-1 flex-col gap-1 p-3 sm:gap-1.5 sm:p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="line-clamp-2 text-[15px] font-semibold leading-snug text-[#162031] sm:text-[17px]">
              {item?.name || 'Menu'}
            </p>
            <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8a92a0] sm:mt-1 sm:text-xs sm:tracking-[0.16em]">
              {item?.sectionLabel || 'Menu'}
            </p>
          </div>
          <p className="shrink-0 whitespace-nowrap text-[14px] font-bold text-[#265F9C] sm:text-[15px]">
            {formatCurrency(item?.price || 0)}
          </p>
        </div>

        {item?.caption ? (
          <p className="line-clamp-2 text-xs leading-5 text-[#6f7787] sm:text-sm sm:leading-6">
            {item.caption}
          </p>
        ) : null}

        <div className="mt-auto flex items-center justify-end pt-2 sm:mt-2.5 sm:pt-2.5">
          {quantity === 0 ? (
            <Button
              type="button"
              variant="outline"
              onClick={onIncrement}
              className="min-h-[28px] sm:min-h-[32px] w-[90px] sm:w-[110px] justify-center rounded-lg !px-2 !py-0.5 text-[11px] font-bold sm:rounded-xl sm:px-3 sm:text-xs !border-[#265F9C] !text-[#265F9C] hover:!bg-[#e8f1fc] shrink-0"
            >
              Tambah
            </Button>
          ) : (
            <div className="inline-flex w-[105px] sm:w-[125px] items-center justify-between gap-1 rounded-full border border-[#cbdcf2] bg-[#f7f9fc] p-0.5 shrink-0">
              <div
                role="button"
                onClick={onDecrement}
                aria-label="Kurangi jumlah"
                className="grid h-6 w-6 place-items-center rounded-full border border-[#cbdcf2] bg-white text-[#265F9C] cursor-pointer hover:bg-slate-50 transition-colors select-none shrink-0"
              >
                <FiMinus className="h-2.5 w-2.5" />
              </div>
              <span className="min-w-[16px] text-center text-[12px] font-bold text-[#162031] sm:min-w-[20px] sm:text-[13px]">
                {quantity}
              </span>
              <div
                role="button"
                onClick={onIncrement}
                aria-label="Tambah jumlah"
                className="grid h-6 w-6 place-items-center rounded-full border border-[#cbdcf2] bg-white text-[#265F9C] cursor-pointer hover:bg-slate-50 transition-colors select-none shrink-0"
              >
                <FiPlus className="h-2.5 w-2.5" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default MenuCardPelanggan
