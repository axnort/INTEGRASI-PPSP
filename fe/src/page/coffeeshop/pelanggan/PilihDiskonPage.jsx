import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Button from '../../../components/ui/Button.jsx'
import { useAlert } from '../../../hooks/useAlert.js'
import { FiArrowLeft, FiTag } from './components/CustomerIcons.jsx'
import TopBarPelanggan from './components/TopBarPelanggan'
import CustomerPromoCard from './components/CustomerPromoCard'
import { getCustomerPromos, startOrder } from './services/orderService'
import {
  getStoredCustomerOrderSession,
  persistCustomerOrderSession,
} from './services/customerOrderSession'
import {
  getCustomerOrderKey,
  normalizeCustomerOrderKey,
} from './utils/customerOrderHelpers'

const normalizeOrderKey = (value) => normalizeCustomerOrderKey(value)
const formatCurrency = (value) => `Rp${Number(value || 0).toLocaleString('id-ID')}`
const buildPromoKey = (promo) =>
  `${String(promo?.jenis || 'bundling').trim()}:${String(promo?.id || '').trim()}`
const resolvePromoLabel = (promo) => promo?.title || promo?.namaPromo || ''

const fallbackState = {
  orderKey: '',
  accessCode: '',
  tableNumber: 0,
  customerName: '',
  items: [],
  subtotal: 0,
  discountAmount: 0,
  totalPrice: 0,
  totalQuantity: 0,
  selectedBundlingPromoKey: '',
  selectedDiskonPromoKey: '',
  selectedPromoKey: '',
  selectedPromoJenis: '',
  selectedPromoLabel: '',
  appliedPromo: null,
  promoOptions: [],
  sessionToken: '',
}

function PilihDiskonPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const alert = useAlert()
  const orderState = location.state ?? fallbackState
  const resolvedOrderKey = getCustomerOrderKey(orderState)
  const [customerSessionToken, setCustomerSessionToken] = useState(() => {
    if (orderState.sessionToken) {
      return orderState.sessionToken
    }

    const storedSession = getStoredCustomerOrderSession()

    if (
      resolvedOrderKey &&
      normalizeOrderKey(storedSession?.orderKey || storedSession?.tableNumber) === resolvedOrderKey
    ) {
      return storedSession?.sessionToken || ''
    }

    return ''
  })
  const [promoOptions, setPromoOptions] = useState(() =>
    Array.isArray(orderState.promoOptions) ? orderState.promoOptions : [],
  )
  const [isLoading, setIsLoading] = useState(false)
  const [pageError, setPageError] = useState('')

  const diskonPromoOptions = useMemo(
    () => promoOptions.filter((promo) => promo?.jenis === 'diskon'),
    [promoOptions],
  )

  const selectedBundlingPromo = useMemo(
    () =>
      promoOptions.find((promo) => buildPromoKey(promo) === orderState.selectedBundlingPromoKey) || null,
    [orderState.selectedBundlingPromoKey, promoOptions],
  )

  const buildReturnState = (overrides = {}) => ({
    ...orderState,
    promoOptions,
    sessionToken: customerSessionToken || orderState.sessionToken,
    ...overrides,
  })

  useEffect(() => {
    let isCancelled = false

    const loadPromos = async () => {
      setIsLoading(true)
      setPageError('')

      try {
        let activeSessionToken = customerSessionToken

        if (!activeSessionToken) {
          const orderData = await startOrder(resolvedOrderKey)

          if (isCancelled) {
            return
          }

          activeSessionToken = orderData.sessionToken || ''

          if (activeSessionToken) {
            persistCustomerOrderSession({
              sessionToken: activeSessionToken,
              orderKey: resolvedOrderKey,
            })
            setCustomerSessionToken(activeSessionToken)
          }
        }

        if (!activeSessionToken) {
          throw new Error('Session pelanggan tidak ditemukan.')
        }

        const promoData = await getCustomerPromos(activeSessionToken)

        if (isCancelled) {
          return
        }

        if (promoData.sessionToken) {
          persistCustomerOrderSession({
            sessionToken: promoData.sessionToken,
            orderKey: resolvedOrderKey,
          })
          setCustomerSessionToken(promoData.sessionToken)
        }

        setPromoOptions(Array.isArray(promoData.promos) ? promoData.promos : [])
      } catch (error) {
        if (isCancelled) {
          return
        }

        setPageError(error?.message || 'Daftar diskon belum bisa dimuat.')
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    loadPromos()

    return () => {
      isCancelled = true
    }
  }, [customerSessionToken, resolvedOrderKey])

  const handleBack = () => {
    navigate('/pelanggan/pesanan', {
      state: buildReturnState(),
    })
  }

  const handleClearDiscount = () => {
    const fallbackPromo = selectedBundlingPromo

    navigate('/pelanggan/pesanan', {
      state: buildReturnState({
        selectedDiskonPromoKey: '',
        selectedPromoKey: fallbackPromo ? buildPromoKey(fallbackPromo) : '',
        selectedPromoJenis: fallbackPromo?.jenis || '',
        selectedPromoLabel: resolvePromoLabel(fallbackPromo),
        appliedPromo: fallbackPromo,
        discountAmount: Number(fallbackPromo?.discountAmount || 0),
        totalPrice: Math.max(
          0,
          Number(orderState.subtotal || 0) - Number(fallbackPromo?.discountAmount || 0),
        ),
      }),
    })
  }

  const handleSelectDiscount = (promo) => {
    const nextDiscountAmount = Number(promo?.discountAmount || 0)

    navigate('/pelanggan/pesanan', {
      state: buildReturnState({
        selectedDiskonPromoKey: buildPromoKey(promo),
        selectedPromoKey: buildPromoKey(promo),
        selectedPromoJenis: 'diskon',
        selectedPromoLabel: resolvePromoLabel(promo),
        appliedPromo: promo,
        discountAmount: nextDiscountAmount,
        totalPrice: Math.max(0, Number(orderState.subtotal || 0) - nextDiscountAmount),
      }),
    })
  }

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#162031]">
      <div className="w-full overflow-hidden border-b border-[#eef1f5] bg-white shadow-[0_14px_34px_rgba(27,36,52,0.06)]">
        <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <TopBarPelanggan
            title="Pilih Diskon"
            subtitle=""
            badge="D"
            action={
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-2 rounded-[16px] border border-[#d7e0ee] bg-white px-4 py-2.5 text-sm font-semibold text-[#265F9C] transition hover:border-[#afc2e1] hover:bg-[#e8f1fc]"
              >
                <FiArrowLeft className="h-4 w-4" />
                <span>Kembali</span>
              </button>
            }
            className="border-b-0 px-0 md:px-0"
          />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-4 pb-10 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
        <div className="mx-auto flex w-full max-w-[920px] flex-1 flex-col">
          <section className="rounded-[30px] border border-[#eef1f5] bg-white p-5 shadow-[0_24px_60px_rgba(27,36,52,0.08)] sm:p-6 lg:p-8">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[22px] font-bold text-[#162031]">Semua Diskon</p>
                <p className="mt-1 text-sm text-[#7f8795]">
                  Pilih satu diskon untuk checkout ini. Tekan kembali kalau tidak jadi.
                </p>
              </div>
              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#e8f1fc] text-[#265F9C]">
                <FiTag className="h-5 w-5" />
              </div>
            </div>

            {orderState.selectedDiskonPromoKey ? (
              <div className="mt-5 flex flex-col gap-3 rounded-[22px] border border-[#dbe6f6] bg-[#f6faff] px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#162031]">Diskon sedang dipakai</p>
                  <p className="mt-1 text-sm leading-6 text-[#5f6b7b]">
                    {orderState.selectedPromoLabel || 'Diskon pelanggan'}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClearDiscount}
                  className="justify-center rounded-[16px] px-4 py-2.5 text-sm"
                >
                  Hapus Diskon
                </Button>
              </div>
            ) : null}

            {isLoading ? (
              <div className="mt-5 rounded-[22px] border border-[#dbe6f6] bg-[#e8f1fc] px-4 py-4 text-sm font-medium text-[#265F9C]">
                Memuat daftar diskon...
              </div>
            ) : pageError ? (
              <div className="mt-5 rounded-[22px] border border-[#f3d4d4] bg-[#fff6f6] px-4 py-4 text-sm text-[#b44a4a]">
                {pageError}
              </div>
            ) : diskonPromoOptions.length ? (
              <div className="mt-5 max-h-[70vh] space-y-3 overflow-y-auto pr-1">
                {diskonPromoOptions.map((promo) => (
                  <CustomerPromoCard
                    key={buildPromoKey(promo)}
                    promo={promo}
                    isSelected={buildPromoKey(promo) === orderState.selectedDiskonPromoKey}
                    hideVisual
                    onSelect={() => {
                      if (!promo?.eligible) {
                        alert.error('Diskon ini belum memenuhi syarat.')
                        return
                      }

                      handleSelectDiscount(promo)
                    }}
                    disabled={!promo?.eligible}
                    actionLabel={
                      buildPromoKey(promo) === orderState.selectedDiskonPromoKey
                        ? 'Diskon dipilih'
                        : 'Pakai diskon'
                    }
                  />
                ))}
              </div>
            ) : (
              <div className="mt-5 rounded-[22px] border border-dashed border-[#d8dde6] bg-[#fbfcfe] px-4 py-10 text-center">
                <p className="text-sm font-semibold text-[#162031]">Belum ada diskon aktif</p>
                <p className="mt-2 text-sm leading-6 text-[#7f8795]">
                  Checkout tetap bisa dilanjutkan tanpa diskon.
                </p>
              </div>
            )}

            <div className="mt-6 rounded-[20px] border border-[#eef1f5] bg-[#fbfcfe] px-4 py-4">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium text-[#6f7787]">Subtotal saat ini</span>
                <span className="font-semibold text-[#162031]">
                  {formatCurrency(orderState.subtotal || 0)}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

export default PilihDiskonPage
