import { useMemo, useState } from 'react'
import FormInput from '../../../../components/ui/FormInput.jsx'
import FormSelect from '../../../../components/ui/FormSelect.jsx'
import Modal from '../../../../components/ui/Modal.jsx'
import SearchInput from '../../../../components/ui/SearchInput.jsx'

function toNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  const normalizedValue = String(value ?? '').replace(/[^\d.,-]/g, '').replace(',', '.')
  return normalizedValue ? Number(normalizedValue) : Number.NaN
}

function formatCurrency(value) {
  const amount = toNumber(value)

  if (!Number.isFinite(amount)) {
    return 'Rp0'
  }

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatDateInput(value) {
  if (!value) {
    return ''
  }

  return String(value).slice(0, 10)
}

function buildInitialFormState(initialData, promoType) {
  const normalizedPromoType = promoType === 'diskon' ? 'diskon' : 'bundling'

  return {
    namaPromo: String(initialData?.namaPromo ?? '').trim(),
    tanggalMulai: formatDateInput(initialData?.tanggalMulai),
    tanggalSelesai: formatDateInput(initialData?.tanggalSelesai),
    status: normalizedPromoType === 'bundling'
      ? String(initialData?.status ?? 'Aktif').trim() || 'Aktif'
      : 'Aktif',
    hargaPromo: normalizedPromoType === 'bundling' ? String(initialData?.hargaPromo ?? '') : '',
    foto: normalizedPromoType === 'bundling' ? String(initialData?.foto ?? '').trim() : '',
    persenDiskon: normalizedPromoType === 'diskon' ? String(initialData?.persenDiskon ?? '') : '',
    menuIds: Array.isArray(initialData?.menuIds)
      ? initialData.menuIds.map((menuId) => String(menuId))
      : [],
  }
}

function groupMenusByCategory(menuOptions = []) {
  const groups = menuOptions.reduce((result, menu) => {
    const category = String(menu?.kategoriMenu ?? '').trim() || 'Tanpa Kategori'

    if (!result[category]) {
      result[category] = []
    }

    result[category].push(menu)
    return result
  }, {})

  return Object.entries(groups)
    .sort(([firstCategory], [secondCategory]) =>
      firstCategory.localeCompare(secondCategory, 'id-ID'),
    )
    .map(([category, menus]) => ({
      category,
      menus: [...menus].sort((firstMenu, secondMenu) =>
        String(firstMenu?.namaMenu ?? '').localeCompare(String(secondMenu?.namaMenu ?? ''), 'id-ID'),
      ),
    }))
}

function isValidUrl(value) {
  if (!value) {
    return false
  }

  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function isValidImageUrl(value) {
  if (!isValidUrl(value)) {
    return false
  }

  try {
    const url = new URL(value)
    return /\.(jpg|jpeg|png|webp|gif|bmp|svg|avif)$/i.test(url.pathname)
  } catch {
    return false
  }
}

function PromoFormModal({
  isOpen,
  mode = 'create',
  promoType = 'bundling',
  initialData = null,
  menuOptions = [],
  errorMessage = '',
  isSubmitting = false,
  onClose,
  onSubmit,
}) {
  const isReadOnly = mode === 'view'
  const initialFormState = useMemo(
    () => buildInitialFormState(initialData, promoType),
    [initialData, promoType],
  )
  const [formData, setFormData] = useState(initialFormState)
  const [localError, setLocalError] = useState('')
  const [menuCategoryFilter, setMenuCategoryFilter] = useState('Semua')
  const [menuSearchInput, setMenuSearchInput] = useState('')

  const isBundling = promoType === 'bundling'
  const title =
    mode === 'create'
      ? isBundling
        ? 'Tambah Promo Bundling'
        : 'Tambah Promo Diskon'
      : mode === 'edit'
        ? isBundling
          ? 'Edit Promo Bundling'
          : 'Edit Promo Diskon'
        : isBundling
          ? 'Detail Promo Bundling'
          : 'Detail Promo Diskon'

  const menuCategoryOptions = useMemo(() => {
    const categories = Array.from(
      new Set(
        menuOptions
          .map((menu) => String(menu?.kategoriMenu ?? '').trim())
          .filter(Boolean),
      ),
    ).sort((firstCategory, secondCategory) =>
      firstCategory.localeCompare(secondCategory, 'id-ID'),
    )

    return ['Semua', ...categories]
  }, [menuOptions])

  const filteredMenuOptions = useMemo(() => {
    const normalizedSearch = String(menuSearchInput ?? '').trim().toLowerCase()

    return menuOptions.filter((menu) => {
      if (menuCategoryFilter !== 'Semua' && menu.kategoriMenu !== menuCategoryFilter) {
        return false
      }

      if (!normalizedSearch) {
        return true
      }

      return [
        menu?.menuId,
        menu?.namaMenu,
        menu?.kategoriMenu,
      ].some((value) => String(value ?? '').toLowerCase().includes(normalizedSearch))
    })
  }, [menuCategoryFilter, menuOptions, menuSearchInput])

  const groupedMenuOptions = useMemo(
    () => groupMenusByCategory(filteredMenuOptions),
    [filteredMenuOptions],
  )

  const selectedMenus = useMemo(
    () => menuOptions.filter((menu) => formData.menuIds.includes(String(menu.menuId))),
    [formData.menuIds, menuOptions],
  )

  const hargaNormal = useMemo(
    () =>
      selectedMenus.reduce(
        (total, menu) => total + Number(menu?.hargaJualMenu ?? 0),
        0,
      ),
    [selectedMenus],
  )

  const selectedMenuSummary = selectedMenus.length
    ? selectedMenus.map((menu) => menu.namaMenu).join(', ')
    : 'Belum ada menu dipilih.'

  const displayError = localError || errorMessage

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((current) => ({
      ...current,
      [name]: value,
    }))

    if (localError) {
      setLocalError('')
    }
  }

  const handleToggleMenu = (menuId) => {
    const normalizedMenuId = String(menuId)

    setFormData((current) => ({
      ...current,
      menuIds: current.menuIds.includes(normalizedMenuId)
        ? current.menuIds.filter((value) => value !== normalizedMenuId)
        : [...current.menuIds, normalizedMenuId],
    }))

    if (localError) {
      setLocalError('')
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    if (isReadOnly) {
      return
    }

    const namaPromo = String(formData.namaPromo ?? '').trim()
    const tanggalMulai = String(formData.tanggalMulai ?? '').trim()
    const tanggalSelesai = String(formData.tanggalSelesai ?? '').trim()
    const status = isBundling ? String(formData.status ?? '').trim() : 'Aktif'
    const foto = String(formData.foto ?? '').trim()

    if (!namaPromo) {
      setLocalError('Nama promo wajib diisi.')
      return
    }

    if (!tanggalMulai || !tanggalSelesai) {
      setLocalError('Tanggal mulai dan selesai wajib diisi.')
      return
    }

    if (tanggalSelesai < tanggalMulai) {
      setLocalError('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.')
      return
    }

    if (isBundling && !status) {
      setLocalError('Status promo wajib dipilih.')
      return
    }

    if (isBundling) {
      const hargaPromo = toNumber(formData.hargaPromo)

      if (formData.menuIds.length === 0) {
        setLocalError('Pilih minimal satu menu untuk promo bundling.')
        return
      }

      if (!Number.isFinite(hargaPromo) || hargaPromo <= 0) {
        setLocalError('Harga promo bundling harus berupa angka lebih dari 0.')
        return
      }

      if (!foto) {
        setLocalError('Link foto promo wajib diisi.')
        return
      }

      if (!isValidImageUrl(foto)) {
        setLocalError('Link foto promo harus berupa URL gambar yang valid.')
        return
      }

      setLocalError('')
      onSubmit?.({
        namaPromo,
        tanggalMulai,
        tanggalSelesai,
        status,
        hargaPromo,
        foto,
        menuIds: formData.menuIds.map((menuId) => Number(menuId)),
      })
      return
    }

    const persenDiskon = toNumber(formData.persenDiskon)

    if (!Number.isFinite(persenDiskon) || persenDiskon <= 0 || persenDiskon > 100) {
      setLocalError('Persen diskon harus di antara 1 sampai 100.')
      return
    }

    setLocalError('')
    onSubmit?.({
      namaPromo,
      tanggalMulai,
      tanggalSelesai,
      status,
      persenDiskon,
    })
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={
        isBundling
          ? 'Atur periode promo, harga bundling, dan menu yang termasuk paket promo.'
          : 'Atur periode promo dan persentase diskon untuk kampanye penjualan.'
      }
      size="lg"
      maxWidth={isBundling ? '980px' : '720px'}
      scrollBody={isBundling}
      contentMaxHeight={isBundling ? 'calc(100vh - 3rem)' : undefined}
      footer={(
        <div className="w-100 d-flex justify-content-end gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            {isReadOnly ? 'Tutup' : 'Batal'}
          </button>
          {!isReadOnly ? (
            <button
              type="submit"
              form="promo-form"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Menyimpan...' : mode === 'edit' ? 'Simpan Perubahan' : 'Simpan'}
            </button>
          ) : null}
        </div>
      )}
    >
      <form id="promo-form" onSubmit={handleSubmit}>
        {displayError ? (
          <div className="alert alert-danger py-2 mb-3" role="alert">
            {displayError}
          </div>
        ) : null}

        <div style={isBundling ? { maxHeight: 'calc(100vh - 12rem)', overflowY: 'auto', paddingRight: '4px', overflowX: 'hidden' } : undefined}>
          <div className="row g-3">
            <div className="col-12">
              <FormInput
                label="Nama Promo"
                name="namaPromo"
                value={formData.namaPromo}
                onChange={handleChange}
                placeholder={isBundling ? 'Contoh: Paket Hemat Pagi' : 'Contoh: Diskon Akhir Pekan'}
                required
                disabled={isSubmitting || isReadOnly}
                readOnly={isReadOnly}
                wrapperClassName="mb-0"
              />
            </div>

            {isBundling ? (
              <>
                <div className="col-12">
                  <div
                    className="d-grid gap-3"
                    style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}
                  >
                    <div>
                      <FormInput
                        label="Tanggal Mulai"
                        type="date"
                        name="tanggalMulai"
                        value={formData.tanggalMulai}
                        onChange={handleChange}
                        required
                        disabled={isSubmitting || isReadOnly}
                        wrapperClassName="mb-0"
                      />
                    </div>
                    <div>
                      <FormInput
                        label="Tanggal Selesai"
                        type="date"
                        name="tanggalSelesai"
                        value={formData.tanggalSelesai}
                        onChange={handleChange}
                        required
                        disabled={isSubmitting || isReadOnly}
                        wrapperClassName="mb-0"
                      />
                    </div>
                  </div>
                </div>

                <div className="col-12">
                  <div
                    className="d-grid gap-3 align-items-start"
                    style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}
                  >
                    <div>
                      <FormInput
                        label="Harga Promo"
                        name="hargaPromo"
                        type="number"
                        min={0}
                        value={formData.hargaPromo}
                        onChange={handleChange}
                        placeholder="Masukkan harga promo"
                        required
                        disabled={isSubmitting || isReadOnly}
                        readOnly={isReadOnly}
                        wrapperClassName="mb-0"
                        prefix="Rp"
                      />
                    </div>
                    <div>
                      <FormInput
                        label="Harga Normal"
                        value={formatCurrency(hargaNormal)}
                        readOnly
                        disabled
                        helperText="Terhitung otomatis dari total harga jual menu yang dipilih."
                        wrapperClassName="mb-0"
                      />
                    </div>
                  </div>
                </div>

                <div className="col-12">
                  <FormInput
                    label="Link Foto Promo"
                    name="foto"
                    type="url"
                    value={formData.foto}
                    onChange={handleChange}
                    placeholder="https://contoh.com/foto-promo.jpg"
                    required
                    disabled={isSubmitting || isReadOnly}
                    readOnly={isReadOnly}
                    helperText="Masukkan URL gambar langsung, misalnya .jpg, .jpeg, .png, atau .webp."
                    wrapperClassName="mb-0"
                  />
                </div>

                <div className="col-12">
                  <div className="border rounded-3 p-3 bg-light">
                    <div className="d-flex flex-column gap-3">
                      <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
                        <div>
                          <div className="fw-semibold text-dark">Pilih Menu Bundling</div>
                          <div className="small text-muted">
                            Pilih satu atau lebih menu yang masuk ke promo bundling.
                          </div>
                        </div>
                        <span className="badge text-bg-primary">
                          {formData.menuIds.length} menu dipilih
                        </span>
                      </div>

                      <div className="d-flex flex-column flex-md-row align-items-stretch gap-2">
                        <div style={{ width: '100%', maxWidth: '320px' }}>
                          <label className="form-label small text-muted mb-1">Kategori</label>
                          <select
                            className="form-select form-select-sm"
                            value={menuCategoryFilter}
                            onChange={(event) => setMenuCategoryFilter(event.target.value)}
                            disabled={isSubmitting || isReadOnly}
                          >
                            {menuCategoryOptions.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex-grow-1">
                          <label className="form-label small text-muted mb-1">Cari Menu</label>
                          <SearchInput
                            value={menuSearchInput}
                            onChange={setMenuSearchInput}
                            onSearch={setMenuSearchInput}
                            placeholder="Cari nama menu atau kategori..."
                            className={`w-100 ${(isSubmitting || isReadOnly) ? 'pe-none opacity-50' : ''}`}
                          />
                        </div>
                      </div>

                      <div className="small text-muted">
                        {selectedMenuSummary}
                      </div>

                      <div
                        className="d-flex flex-column gap-3"
                        style={{ maxHeight: '360px', overflowY: 'auto' }}
                      >
                        {groupedMenuOptions.length === 0 ? (
                          <div className="border rounded-3 bg-white p-3 text-center text-muted small">
                            Tidak ada menu yang sesuai dengan filter.
                          </div>
                        ) : groupedMenuOptions.map((group) => (
                          <div key={group.category} className="border rounded-3 bg-white p-2.5">
                            <div className="d-flex justify-content-between align-items-center gap-2 border-bottom pb-1.5 mb-2">
                              <div className="fw-semibold text-dark" style={{ fontSize: '13px' }}>{group.category}</div>
                              <span className="badge text-bg-light" style={{ fontSize: '10px' }}>
                                {group.menus.length} menu
                              </span>
                            </div>
                            <div className="d-flex flex-column gap-1.5">
                              {group.menus.map((menu) => {
                                const checked = formData.menuIds.includes(String(menu.menuId))
   
                                return (
                                  <label
                                    key={menu.menuId}
                                    className={`d-flex justify-content-between align-items-center gap-2 rounded-2 border px-2.5 py-1.5 ${
                                      checked ? 'border-primary bg-primary-subtle' : 'border-light-subtle'
                                    } ${isReadOnly ? 'opacity-100' : 'cursor-pointer'}`}
                                  >
                                    <div className="d-flex align-items-center gap-2">
                                      <input
                                        type="checkbox"
                                        className="form-check-input mt-0"
                                        checked={checked}
                                        disabled={isSubmitting || isReadOnly}
                                        onChange={() => handleToggleMenu(menu.menuId)}
                                      />
                                      <div>
                                        <div className="fw-medium text-dark" style={{ fontSize: '12.5px', lineHeight: '1.2' }}>{menu.namaMenu}</div>
                                        <div className="text-muted" style={{ fontSize: '10px', marginTop: '1px' }}>{menu.kategoriMenu}</div>
                                      </div>
                                    </div>
                                    <span className="fw-semibold text-nowrap text-primary" style={{ fontSize: '12px' }}>
                                      {formatCurrency(menu.hargaJualMenu)}
                                    </span>
                                  </label>
                                )
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="col-12">
                  <div
                    className="d-grid gap-3"
                    style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}
                  >
                    <div>
                      <FormInput
                        label="Tanggal Mulai"
                        type="date"
                        name="tanggalMulai"
                        value={formData.tanggalMulai}
                        onChange={handleChange}
                        required
                        disabled={isSubmitting || isReadOnly}
                        wrapperClassName="mb-0"
                      />
                    </div>
                    <div>
                      <FormInput
                        label="Tanggal Selesai"
                        type="date"
                        name="tanggalSelesai"
                        value={formData.tanggalSelesai}
                        onChange={handleChange}
                        required
                        disabled={isSubmitting || isReadOnly}
                        wrapperClassName="mb-0"
                      />
                    </div>
                  </div>
                </div>
                <div className="col-12">
                  <FormInput
                    label="Persen Diskon"
                    name="persenDiskon"
                    type="number"
                    min={1}
                    max={100}
                    value={formData.persenDiskon}
                    onChange={handleChange}
                    placeholder="Masukkan persentase diskon"
                    required
                    disabled={isSubmitting || isReadOnly}
                    readOnly={isReadOnly}
                    helperText="Nilai diskon harus di antara 1 sampai 100 persen."
                    wrapperClassName="mb-0"
                    prefix="%"
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </form>
    </Modal>
  )
}

export default PromoFormModal
