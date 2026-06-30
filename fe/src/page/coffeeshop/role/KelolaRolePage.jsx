import { useCallback, useEffect, useMemo, useState } from 'react'
import ActionMenu from '../../../components/ActionMenu.jsx'
import DataTable from '../../../components/ui/DataTable.jsx'
import FormInput from '../../../components/ui/FormInput.jsx'
import FormSelect from '../../../components/ui/FormSelect.jsx'
import Modal from '../../../components/ui/Modal.jsx'
import SearchInput from '../../../components/ui/SearchInput.jsx'
import {
  createRoleRequest,
  deleteRoleRequest,
  getRoleListRequest,
  updateRoleRequest,
} from '../../../api/coffeeshop/role-api.js'
import { useAlert } from '../../../hooks/useAlert.js'

const ROLE_TYPE_OPTIONS = [
  { value: 'all', label: 'Semua Tipe' },
  { value: 'protected', label: 'Role Bawaan' },
  { value: 'custom', label: 'Role Kustom' },
]

function unwrapData(payload) {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return unwrapData(payload.data)
  }

  return payload
}

function normalizeRoleRow(item) {
  return {
    id: Number(item?.id_role_coffeeshop ?? 0),
    nama: String(item?.nama_role_coffeeshop ?? '-').trim() || '-',
    jumlahJadwal: Number(item?.jumlah_jadwal ?? 0),
    isProtected: Boolean(item?.is_protected),
  }
}

function sortRows(rows, sortConfig) {
  if (!Array.isArray(rows) || rows.length === 0 || !sortConfig?.key) {
    return Array.isArray(rows) ? rows : []
  }

  const directionMultiplier = sortConfig.direction === 'desc' ? -1 : 1

  return [...rows].sort((firstRow, secondRow) => {
    let firstValue = firstRow?.[sortConfig.key]
    let secondValue = secondRow?.[sortConfig.key]

    if (firstValue === null || firstValue === undefined) firstValue = ''
    if (secondValue === null || secondValue === undefined) secondValue = ''

    if (typeof firstValue === 'string') firstValue = firstValue.toLowerCase()
    if (typeof secondValue === 'string') secondValue = secondValue.toLowerCase()

    if (firstValue < secondValue) return -1 * directionMultiplier
    if (firstValue > secondValue) return 1 * directionMultiplier
    return 0
  })
}

function RoleFormModal({
  isOpen,
  title,
  submitLabel,
  initialValue = '',
  isSubmitting = false,
  onClose,
  onSubmit,
}) {
  const [namaRole, setNamaRole] = useState(initialValue)
  const [error, setError] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()

    const trimmedName = String(namaRole).trim()

    if (!trimmedName) {
      setError('Nama role wajib diisi.')
      return
    }

    onSubmit?.({
      nama_role_coffeeshop: trimmedName,
    })
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle="Lengkapi data role operasional Coffee Shop."
      size="md"
      maxWidth="560px"
      footer={(
        <>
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
            form="coffeeshop-role-form"
            className="btn btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Menyimpan...' : submitLabel}
          </button>
        </>
      )}
    >
      <form id="coffeeshop-role-form" onSubmit={handleSubmit}>
        <FormInput
          label="Nama Role"
          value={namaRole}
          onChange={(event) => {
            setNamaRole(event.target.value)
            if (error) {
              setError('')
            }
          }}
          placeholder="Masukkan nama role coffeeshop"
          error={error}
          required
          disabled={isSubmitting}
          wrapperClassName="mb-0"
          maxLength={100}
        />
      </form>
    </Modal>
  )
}

function KelolaRolePage() {
  const alert = useAlert()
  const [rows, setRows] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [pageError, setPageError] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [perPage, setPerPage] = useState(10)
  const [sortConfig, setSortConfig] = useState({ key: 'id', direction: 'asc' })
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingRow, setEditingRow] = useState(null)

  const loadRoles = useCallback(async () => {
    setIsLoading(true)
    setPageError('')

    try {
      const payload = await getRoleListRequest({
        search: String(searchQuery).trim() || undefined,
      })
      const data = unwrapData(payload)
      const nextRows = Array.isArray(data) ? data.map(normalizeRoleRow) : []
      setRows(nextRows)
    } catch (error) {
      setRows([])
      setPageError(error?.message || 'Gagal memuat data role coffeeshop.')
    } finally {
      setIsLoading(false)
    }
  }, [searchQuery])

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      void loadRoles()
    }, 0)

    return () => {
      window.clearTimeout(timerId)
    }
  }, [loadRoles])

  const filteredRows = useMemo(() => {
    if (typeFilter === 'all') {
      return rows
    }

    return rows.filter((row) =>
      typeFilter === 'protected' ? row.isProtected : !row.isProtected,
    )
  }, [rows, typeFilter])

  const sortedRows = useMemo(
    () => sortRows(filteredRows, sortConfig),
    [filteredRows, sortConfig],
  )

  const totalRows = sortedRows.length
  const totalPages = Math.max(1, Math.ceil(totalRows / perPage))
  const safeCurrentPage = Math.min(currentPage, totalPages)

  const paginatedRows = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * perPage
    return sortedRows.slice(startIndex, startIndex + perPage)
  }, [perPage, safeCurrentPage, sortedRows])

  const meta = {
    current_page: safeCurrentPage,
    last_page: totalPages,
    per_page: perPage,
    total: totalRows,
  }

  const resetPagination = () => {
    setCurrentPage(1)
  }

  const handleSearch = (value) => {
    setSearchQuery(String(value ?? '').trim())
    setCurrentPage(1)
  }

  const handleCreateRole = async (payload) => {
    setIsSubmitting(true)

    try {
      const result = await createRoleRequest(payload)
      await loadRoles()
      setIsCreateModalOpen(false)
      resetPagination()
      alert.success(result?.message || 'Role coffeeshop berhasil ditambahkan.')
    } catch (error) {
      alert.error(error?.message || 'Gagal menambahkan role coffeeshop.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateRole = async (payload) => {
    if (!editingRow?.id) {
      return
    }

    setIsSubmitting(true)

    try {
      const result = await updateRoleRequest(editingRow.id, payload)
      await loadRoles()
      setEditingRow(null)
      alert.success(result?.message || 'Role coffeeshop berhasil diperbarui.')
    } catch (error) {
      alert.error(error?.message || 'Gagal memperbarui role coffeeshop.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteRole = async (row) => {
    if (!row?.id || row.isProtected) {
      return
    }

    const confirmed = await alert.confirm({
      title: 'Hapus role?',
      message: `Role "${row.nama}" akan dihapus dari modul Coffee Shop.`,
      confirmText: 'Ya, hapus',
      cancelText: 'Batal',
      confirmClassName: 'btn-danger',
    })

    if (!confirmed) {
      return
    }

    setIsSubmitting(true)

    try {
      const result = await deleteRoleRequest(row.id)
      await loadRoles()

      if (safeCurrentPage > 1 && (totalRows - 1) <= (safeCurrentPage - 1) * perPage) {
        setCurrentPage((previous) => Math.max(1, previous - 1))
      }

      alert.success(result?.message || 'Role coffeeshop berhasil dihapus.')
    } catch (error) {
      alert.error(error?.message || 'Gagal menghapus role coffeeshop.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const columns = [
    {
      key: 'row_number',
      label: '#',
      sortable: false,
      align: 'center',
      render: (_, row, rowIndex) => ((safeCurrentPage - 1) * perPage) + rowIndex + 1,
    },
    {
      key: 'nama',
      label: 'Nama Role',
    },
    {
      key: 'jumlahJadwal',
      label: 'Dipakai Jadwal',
      align: 'center',
      render: (_, row) => (
        <span className={`badge rounded-pill ${row.jumlahJadwal > 0 ? 'bg-primary' : 'bg-secondary'}`}>
          {row.jumlahJadwal}
        </span>
      ),
    },
    {
      key: 'tipe',
      label: 'Tipe',
      sortable: false,
      render: (_, row) => (
        <span className={`badge rounded-pill ${row.isProtected ? 'bg-success' : 'bg-warning text-dark'}`}>
          {row.isProtected ? 'Bawaan' : 'Kustom'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Aksi',
      sortable: false,
      align: 'center',
      render: (_, row) => {
        const actions = []

        if (!row.isProtected) {
          actions.push({
            label: 'Edit',
            onClick: () => setEditingRow(row),
            color: 'var(--brand-primary-500)',
          })

          actions.push({
            label: 'Hapus',
            onClick: () => handleDeleteRole(row),
            color: 'var(--error)',
          })
        }

        return <ActionMenu actions={actions} />
      },
    },
  ]

  return (
    <>
      <DataTable
        title="Data Role Coffee Shop"
        columns={columns}
        data={paginatedRows}
        loading={isLoading}
        emptyText={pageError || 'Belum ada data role coffeeshop.'}
        searchActions={(
          <SearchInput
            value={searchInput}
            onChange={setSearchInput}
            onSearch={handleSearch}
            placeholder="Cari ID atau nama role..."
            className="w-100"
          />
        )}
        headerActions={(
          <>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setIsCreateModalOpen(true)}
              disabled={isSubmitting}
            >
              <i className="bi bi-plus-lg me-2"></i>
              Tambah Role
            </button>
            <div style={{ minWidth: '220px' }}>
              <FormSelect
                value={typeFilter}
                onChange={(event) => {
                  setTypeFilter(event.target.value)
                  resetPagination()
                }}
                options={ROLE_TYPE_OPTIONS}
                placeholder={null}
                wrapperClassName="mb-0"
              />
            </div>
          </>
        )}
        meta={meta}
        onPageChange={setCurrentPage}
        onPageSizeChange={(nextPerPage) => {
          setPerPage(nextPerPage)
          setCurrentPage(1)
        }}
        onSort={(key, direction) => {
          if (key === 'actions' || key === 'row_number' || key === 'tipe') {
            return
          }

          setSortConfig({ key, direction })
        }}
        sort={{
          key: sortConfig.key,
          dir: sortConfig.direction,
        }}
      />

      <RoleFormModal
        key={isCreateModalOpen ? 'create-role-open' : 'create-role-closed'}
        isOpen={isCreateModalOpen}
        title="Tambah Role Coffee Shop"
        submitLabel="Simpan"
        initialValue=""
        isSubmitting={isSubmitting}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateRole}
      />

      <RoleFormModal
        key={editingRow?.id ?? 'edit-role-closed'}
        isOpen={Boolean(editingRow)}
        title="Edit Role Coffee Shop"
        submitLabel="Simpan Perubahan"
        initialValue={editingRow?.nama ?? ''}
        isSubmitting={isSubmitting}
        onClose={() => setEditingRow(null)}
        onSubmit={handleUpdateRole}
      />
    </>
  )
}

export default KelolaRolePage
