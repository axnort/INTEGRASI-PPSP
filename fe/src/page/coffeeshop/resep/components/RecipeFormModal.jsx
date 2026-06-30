import { useMemo, useState } from 'react'
import FormInput from '../../../../components/ui/FormInput.jsx'
import FormSelect from '../../../../components/ui/FormSelect.jsx'
import Modal from '../../../../components/ui/Modal.jsx'

function getFormState(initialData, defaultMenuId, ingredientOptions) {
  const ingredientOption = ingredientOptions.find(
    (option) => String(option.value) === String(initialData?.bahanBakuId ?? ''),
  )

  return {
    menuId: String(initialData?.menuId ?? defaultMenuId ?? ''),
    bahanBakuId: String(initialData?.bahanBakuId ?? ''),
    kuantiti: String(initialData?.kuantiti ?? ''),
    satuan: initialData?.satuan ?? ingredientOption?.satuan ?? '',
  }
}

function RecipeFormModal({
  isOpen,
  title,
  submitLabel,
  initialData,
  defaultMenuId,
  ingredientOptions = [],
  errorMessage = '',
  isSubmitting = false,
  isIngredientLoading = false,
  onClose,
  onSubmit,
}) {
  const initialFormState = useMemo(
    () => getFormState(initialData, defaultMenuId, ingredientOptions),
    [defaultMenuId, initialData, ingredientOptions],
  )
  const [formData, setFormData] = useState(initialFormState)

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((current) => {
      if (name === 'bahanBakuId') {
        const selectedIngredient = ingredientOptions.find(
          (option) => String(option.value) === String(value),
        )

        return {
          ...current,
          bahanBakuId: value,
          satuan: selectedIngredient?.satuan ?? current.satuan,
        }
      }

      return {
        ...current,
        [name]: value,
      }
    })
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    onSubmit?.(formData)
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle="Lengkapi bahan baku, kuantiti, dan satuan resep."
      size="md"
      maxWidth="620px"
      footer={(
        <div className="w-100 d-flex justify-content-end gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Batal
          </button>
          <button
            type="submit"
            form="resep-form"
            className="btn btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Menyimpan...' : submitLabel}
          </button>
        </div>
      )}
    >
      <form id="resep-form" onSubmit={handleSubmit}>
        {errorMessage ? (
          <div className="alert alert-danger py-2 mb-3" role="alert">
            {errorMessage}
          </div>
        ) : null}

        <div className="row g-3">
          <div className="col-12">
            <FormSelect
              label="Bahan Baku"
              name="bahanBakuId"
              value={formData.bahanBakuId}
              onChange={handleChange}
              options={ingredientOptions}
              placeholder={
                isIngredientLoading
                  ? 'Memuat bahan baku...'
                  : 'Pilih bahan baku'
              }
              required
              disabled={isSubmitting || isIngredientLoading}
              helperText="Daftar mengikuti master bahan baku aktif."
              wrapperClassName="mb-0"
            />
          </div>
          <div className="col-12">
            <div className="d-flex flex-column flex-sm-row align-items-start gap-3">
              <div className="flex-fill w-100">
                <FormInput
                  label="Kuantiti"
                  name="kuantiti"
                  value={formData.kuantiti}
                  onChange={handleChange}
                  placeholder="Contoh: 12.5"
                  inputMode="decimal"
                  min={0}
                  required
                  disabled={isSubmitting}
                  wrapperClassName="mb-0"
                />
              </div>
              <div className="flex-fill w-100">
                <FormInput
                  label="Satuan"
                  name="satuan"
                  value={formData.satuan}
                  placeholder="Satuan mengikuti bahan baku"
                  required
                  disabled
                  readOnly
                  helperText="Satuan mengikuti stok bahan baku dan tidak dapat diubah."
                  wrapperClassName="mb-0"
                />
              </div>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  )
}

export default RecipeFormModal
