import { useEffect, useMemo, useState, useCallback } from "react";
import { useAlert } from "../../../hooks/useAlert.js";
import { useAuth } from "../../../context/AuthContext.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import Button from "../../../components/ui/Button.jsx";
import { ButtonAdd } from "../../../components/ui/Buttons.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import { 
  fetchMitra, 
  searchMitra, 
  createMitra, 
  fetchDataById, 
  updateMitra, 
  deleteMitra 
} from "../../../api/kurikulum/apiMitraPKL.js";

const initialCreateForm = {
  NAMA_MITRA_PKL: "",
  ALAMAT_MITRA_PKL: "",
  NO_TELP_MITRA_PKL: "",
  KUOTA_PKL: "",
  NO_MOU_PKL: "",
  STATUS_MITRA_PKL: "Aktif",
};

const initialEditForm = {
  NAMA_MITRA_PKL: "",
  ALAMAT_MITRA_PKL: "",
  NO_TELP_MITRA_PKL: "",
  KUOTA_PKL: "",
  NO_MOU_PKL: "",
  STATUS_MITRA_PKL: "Aktif",
};

const colClass = {
  half: "col-12 col-md-6",
  full: "col-12",
};

function renderField(field, values, onFieldChange, errors) {
  const commonProps = {
    label: field.label,
    value: values?.[field.name] ?? "",
    placeholder: field.placeholder,
    required: field.required,
    disabled: field.disabled,
    error: errors?.[field.name],
    name: field.name,
  };

  if (field.type === "select") {
    return (
      <FormSelect
        {...commonProps}
        options={field.options || []}
        onChange={(event) => onFieldChange(field.name, event.target.value)}
      />
    );
  }

  return (
    <FormInput
      {...commonProps}
      type={field.type || "text"}
      onChange={(event) => onFieldChange(field.name, event.target.value)}
    />
  );
}

export default function Aktif({ onTotalChange, title }) {
  const alert = useAlert();
  const { user } = useAuth();

  const userMenus = useMemo(
    () => (user && Array.isArray(user.menus) ? user.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []),
    [user],
  );

  const canView = userMenus.includes("mitra_pkl_read");
  const canCreate = userMenus.includes("mitra_pkl_create");
  const canEdit = userMenus.includes("mitra_pkl_update");
  const canDelete = userMenus.includes("mitra_pkl_delete");

  const [filterInput, setFilterInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmType, setConfirmType] = useState("");
  const [selectedRow, setSelectedRow] = useState(null);
  const [createForm, setCreateForm] = useState(initialCreateForm);
  const [editForm, setEditForm] = useState(initialEditForm);
  const [createErrors, setCreateErrors] = useState({});
  const [editErrors, setEditErrors] = useState({});
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [data, setData] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = useCallback(async () => {
    if (!canView) {
      alert.error("Akses ditolak untuk memuat data mitra PKL.");
      return;
    }

    setLoading(true);
    try {
      const params = {
        page,
        per_page: perPage,
        STATUS_MITRA_PKL: "Aktif",
      };

      const response = searchQuery.trim()
        ? await searchMitra(searchQuery.trim(), params)
        : await fetchMitra(params);
      
      setData(response || { data: [], meta: null });
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal mengambil data mitra.");
    } finally {
      setLoading(false);
    }
  }, [canView, page, perPage, searchQuery, alert]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadData();
    });
  }, [loadData]);

  const rows = useMemo(() => (Array.isArray(data?.data) ? data.data : []), [data]);
  const meta = data?.meta || null;

  useEffect(() => {
    if (onTotalChange) {
      onTotalChange(meta?.total ?? rows.length);
    }
  }, [rows.length, meta?.total, onTotalChange]);

  const createPopupFields = useMemo(
    () => [
      {
        name: "NO_MOU_PKL", 
        label: "No MOU PKL", 
        type: "text", 
        required: true, 
      },{
        name: "NAMA_MITRA_PKL", 
        label: "Nama Mitra PKL", 
        type: "text", 
        required: true, 
      },{
        name: "ALAMAT_MITRA_PKL", 
        label: "Alamat Mitra PKL", 
        type: "text", 
        required: true, 
      },{
        name: "NO_TELP_MITRA_PKL", 
        label: "Nomor Telepon Mitra PKL", 
        type: "text", 
        required: true, 
      },{
        name: "KUOTA_PKL",
        label: "Kuota PKL",
        type: "number",
        required: true,
      },{
        name: "STATUS_MITRA_PKL", 
        label: "Status Mitra PKL", 
        type: "select", 
        options: [
          { value: "Aktif", label: "Aktif" },
        ],
        placeholder: "Pilih Status", 
        required: true, 
      },  
    ],
    [],
  );

  const editPopupFields = useMemo(
    () => [
      {
        name: "NO_MOU_PKL", 
        label: "No MOU PKL", 
        type: "text", 
        required: true, 
      },{
        name: "NAMA_MITRA_PKL", 
        label: "Nama Mitra PKL", 
        type: "text", 
        required: true, 
      },{
        name: "ALAMAT_MITRA_PKL", 
        label: "Alamat Mitra PKL", 
        type: "text", 
        required: true, 
      },{
        name: "NO_TELP_MITRA_PKL", 
        label: "Nomor Telepon Mitra PKL", 
        type: "text", 
        required: true, 
      },{
        name: "KUOTA_PKL",
        label: "Kuota PKL",
        type: "number",
        required: true,
      },{
        name: "STATUS_MITRA_PKL", 
        label: "Status Mitra PKL", 
        type: "select", 
        options: [
          { value: "Aktif", label: "Aktif" },
          { value: "Tidak Relevan", label: "Tidak Relevan" },
        ],
        placeholder: "Pilih Status", 
        required: true, 
      },  
    ],
    [],
  );

  const updateCreateField = (field, value) => {
    setCreateForm((prev) => ({ ...prev, [field]: value }));
    if (createErrors[field]) {
      setCreateErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const updateEditField = (field, value) => {
    setEditForm((prev) => ({ ...prev, [field]: value}));
    if (editErrors[field]) {
      setEditErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const isLockedMitra = (row) => {
    const status = String(row?.STATUS_MITRA_PKL || "").trim().toLowerCase();
    return status === "tidak relevan";
  };

  const openDetail = async (row) => {
    setActionLoading(true);
    try {
      const resp = await fetchDataById(row.ID_MITRA_PKL);
      setSelectedRow(resp?.data || row);
      setShowDetail(true);
    } catch (e) {
      alert.error(e?.response?.data?.message || "Gagal mengambil detail.");
    } finally {
      setActionLoading(false);
    }
  };
  
  const openEdit = (row) => {
    if (isLockedMitra(row)) {
      alert.error("Data mitra dengan status Aktif atau Tidak Relevan tidak dapat diubah.");
      return;
    }

    setSelectedRow(row); 
    setEditForm({
      NAMA_MITRA_PKL: row.NAMA_MITRA_PKL || "",
      ALAMAT_MITRA_PKL: row.ALAMAT_MITRA_PKL || "",
      NO_TELP_MITRA_PKL: row.NO_TELP_MITRA_PKL || "",
      KUOTA_PKL: row.KUOTA_PKL ?? "",
      NO_MOU_PKL: row.NO_MOU_PKL || "",
      STATUS_MITRA_PKL: row.STATUS_MITRA_PKL || "",
    }); 
    setShowEdit(true); 
  }; 

  const openDelete = (row) => {
    setSelectedRow(row.raw || row);
    setShowDelete(true);
  };

  const validateForm = (form) => {
    const errors = {};
    if (!form.NO_MOU_PKL || !String(form.NO_MOU_PKL).trim()) {
      errors.NO_MOU_PKL = "No MOU PKL tidak boleh kosong";
    }
    if (!form.NAMA_MITRA_PKL || !String(form.NAMA_MITRA_PKL).trim()) {
      errors.NAMA_MITRA_PKL = "Nama Mitra PKL tidak boleh kosong";
    }
    if (!form.ALAMAT_MITRA_PKL || !String(form.ALAMAT_MITRA_PKL).trim()) {
      errors.ALAMAT_MITRA_PKL = "Alamat Mitra PKL tidak boleh kosong";
    }
    if (!form.NO_TELP_MITRA_PKL || !String(form.NO_TELP_MITRA_PKL).trim()) {
      errors.NO_TELP_MITRA_PKL = "Nomor Telepon Mitra PKL tidak boleh kosong";
    } else if (isNaN(form.NO_TELP_MITRA_PKL)) {
      errors.NO_TELP_MITRA_PKL = "Nomor Telepon Mitra PKL harus berupa angka";
    }
    if (form.KUOTA_PKL === "" || form.KUOTA_PKL === undefined || form.KUOTA_PKL === null) {
      errors.KUOTA_PKL = "Kuota PKL tidak boleh kosong";
    } else if (isNaN(form.KUOTA_PKL)) {
      errors.KUOTA_PKL = "Kuota PKL harus berupa angka";
    }
    if (!form.STATUS_MITRA_PKL) {
      errors.STATUS_MITRA_PKL = "Status Mitra PKL tidak boleh kosong";
    }
    return errors;
  };

  const handleCreate = (event) => {
      event.preventDefault();
      const errors = validateForm(createForm);
      if (Object.keys(errors).length > 0) {
          setCreateErrors(errors);
          return;
      }

      setConfirmType("create");
      setShowConfirm(true);
  };

  const executeCreate = async () => {
      const payload = {
          NAMA_MITRA_PKL: createForm.NAMA_MITRA_PKL,
          ALAMAT_MITRA_PKL: createForm.ALAMAT_MITRA_PKL,
          NO_TELP_MITRA_PKL: createForm.NO_TELP_MITRA_PKL,
          KUOTA_PKL: Number(createForm.KUOTA_PKL),
          NO_MOU_PKL: createForm.NO_MOU_PKL,
          STATUS_MITRA_PKL: createForm.STATUS_MITRA_PKL,
      };

      setActionLoading(true);
      try {
        await createMitra(payload);
        setCreateForm(initialCreateForm);
        setCreateErrors({});
        setShowCreate(false);
        alert.success("Data mitra PKL berhasil ditambahkan.");
        loadData();
      } catch (err) {
        alert.error(err?.response?.data?.message || "Gagal menambah data mitra PKL.");
      } finally {
        setActionLoading(false);
      }
  };

  const handleUpdate = (event) => {
      event.preventDefault();
      if (!selectedRow?.ID_MITRA_PKL) return;

      const errors = validateForm(editForm);
      if (Object.keys(errors).length > 0) {
          setEditErrors(errors);
          return;
      }

      setConfirmType("update");
      setShowConfirm(true);
  };

  const executeUpdate = async () => {
      if (!selectedRow?.ID_MITRA_PKL) return;

      const payload = {
          NAMA_MITRA_PKL: editForm.NAMA_MITRA_PKL,
          ALAMAT_MITRA_PKL: editForm.ALAMAT_MITRA_PKL,
          NO_TELP_MITRA_PKL: editForm.NO_TELP_MITRA_PKL,
          KUOTA_PKL: Number(editForm.KUOTA_PKL),
          NO_MOU_PKL: editForm.NO_MOU_PKL,
          STATUS_MITRA_PKL: editForm.STATUS_MITRA_PKL,
      };

      setActionLoading(true);
      try {
        await updateMitra(selectedRow.ID_MITRA_PKL, payload);
        setEditErrors({});
        setShowEdit(false);
        alert.success("Data mitra PKL berhasil diupdate.");
        loadData();
      } catch (err) {
        alert.error(err?.response?.data?.message || "Gagal mengupdate data mitra.");
      } finally {
        setActionLoading(false);
      }
  };

  const executeConfirmedAction = () => {
      if (confirmType === "create") {
          executeCreate();
      } else if (confirmType === "update") {
          executeUpdate();
      }

      setShowConfirm(false);
      setConfirmType("");
  };

  const handleDelete = async () => {
      if (!selectedRow?.ID_MITRA_PKL) return;
      
      setActionLoading(true);
      try {
        await deleteMitra(selectedRow.ID_MITRA_PKL);
        setShowDelete(false);
        setSelectedRow(null);
        alert.success("Data mitra PKL berhasil dihapus.");
        loadData();
      } catch (err) {
        alert.error(err?.response?.data?.message || "Gagal menghapus data mitra PKL.");
      } finally {
        setActionLoading(false);
      }
  };

  const handleSort = (key, direction) => {
    setSortConfig({ key, direction });
  };

  const getSortValue = useCallback((item, key) => {
    const valueMap = {
      namaMitra: item.namaMitra,
      alamatMitra: item.alamatMitra,
      telpMitra: item.telpMitra,
      kuotaMitra: isNaN(item.kuotaMitra) ? 0 : Number(item.kuotaMitra),
      statusMitra: item.statusMitra,
    };
    return valueMap[key] ?? "";
  }, []);

  const tableRows = useMemo(() => {
    return rows.map((row, index) => ({
      row_number: (page - 1) * perPage + index + 1,
      id: row.ID_MITRA_PKL,
      namaMitra: row.NAMA_MITRA_PKL || "-",
      alamatMitra: row.ALAMAT_MITRA_PKL || "-",
      telpMitra: row.NO_TELP_MITRA_PKL || "-",
      kuotaMitra: row.KUOTA_PKL ?? "-",
      noMOUPKL: row.NO_MOU_PKL || "-",
      statusMitra: row.STATUS_MITRA_PKL || "Aktif",
      pklSiswaCount: row.pkl_siswa_count || 0,
      raw: row,
    })); 
  }, [rows, page, perPage]);

  const sortedTableRows = useMemo(() => {
    if (!sortConfig.key) return tableRows;

    return [...tableRows].sort((a, b) => {
      let aValue = getSortValue(a, sortConfig.key);
      let bValue = getSortValue(b, sortConfig.key);

      if (aValue === null || aValue === undefined) aValue = "";
      if (bValue === null || bValue === undefined) bValue = "";

      if (typeof aValue === "string") aValue = aValue.toLowerCase();
      if (typeof bValue === "string") bValue = bValue.toLowerCase();

      if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [tableRows, sortConfig, getSortValue]);

  const tableColumns = [
    { key: "row_number", label: "#", align: "center", sortable: true },
    { key: "namaMitra", label: "Nama Mitra", sortable: true },
    { key: "alamatMitra", label: "Alamat", sortable: true },
    { key: "telpMitra", label: "Nomor Telepon", sortable: true },
    { key: "kuotaMitra", label: "Kuota", sortable: true },
    { 
      key: "statusMitra", 
      label: "Status Mitra", 
      align: "center", 
      sortable: true,
      render: (val) => {
        let badgeClass = "bg-secondary";
        if (val === "Aktif") badgeClass = "bg-success";
        else if (val === "Pengajuan") badgeClass = "bg-warning text-dark";
        return <span className={`badge ${badgeClass}`}>{val}</span>;
      }
    },
    {
      key: "aksi",
      label: "Aksi",
      align: "center",
      render: (_, row) => {
        const isLocked = isLockedMitra(row.raw);
        const hasStudents = row.pklSiswaCount > 0;
        return (
          <div onClick={(e) => e.stopPropagation()}>
            <ActionMenu actions={[
              { label: "Detail", onClick: () => openDetail(row.raw), color: "var(--brand-primary-500)" },
              ...(canEdit && !isLocked ? [{ label: "Ubah", onClick: () => openEdit(row.raw), color: "var(--brand-secondary-500)" }] : []),
              ...(canDelete && !hasStudents ? [{ label: "Hapus", onClick: () => openDelete(row), color: "var(--error)" }] : [])
            ]} />
          </div>
        );
      }
    },
  ];

  return (
    <div className="p-0">
      <DataTable
        title={title || "Kelola Mitra Aktif"}
        columns={tableColumns}
        data={sortedTableRows}
        loading={loading}
        emptyText="Data mitra tidak tersedia."
        searchActions={
          <SearchInput
            placeholder="Cari Mitra..."
            value={filterInput}
            onChange={(val) => {
              setFilterInput(val);
              if (val === "") {
                setPage(1);
                setSearchQuery("");
              }
            }}
            onSearch={() => {
              setPage(1);
              setSearchQuery(filterInput);
            }}
            className="w-auto"
          />
        }
        headerActions={
          canCreate && (
            <ButtonAdd
              label="Tambah Mitra"
              onClick={() => {
                setCreateForm(initialCreateForm);
                setCreateErrors({});
                setShowCreate(true);
              }}
            />
          )
        }
        meta={meta}
        onPageChange={(nextPage) => setPage(nextPage)}
        onPageSizeChange={(nextPerPage) => {
          setPerPage(nextPerPage);
          setPage(1);
        }}
        onSort={handleSort}
        sort={{ key: sortConfig.key, dir: sortConfig.direction }}
      />

      {/* Create Modal */}
      {showCreate && (
        <Modal
          isOpen={showCreate}
          onClose={() => {
            setShowCreate(false);
            setCreateErrors({});
          }}
          title="Tambah Mitra PKL"
          size="lg"
          footer={
            <>
              <Button
                variant="outline"
                onClick={() => {
                  setShowCreate(false);
                  setCreateErrors({});
                }}
                disabled={actionLoading}
              >
                Batal
              </Button>
              <Button type="button" onClick={handleCreate} disabled={actionLoading}>
                {actionLoading ? "Menyimpan..." : "Simpan"}
              </Button>
            </>
          }
        >
          <form onSubmit={handleCreate}>
            <div className="row">
              {createPopupFields.map((field) => (
                <div key={field.name} className={colClass[field.colSpan] || "col-12"}>
                  {renderField(field, createForm, updateCreateField, createErrors)}
                </div>
              ))}
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Modal */}
      {showEdit && (
        <Modal
          isOpen={showEdit}
          onClose={() => {
            setShowEdit(false);
            setEditErrors({});
          }}
          title="Edit Mitra PKL"
          size="lg"
          footer={
            <>
              <Button
                variant="outline"
                onClick={() => {
                  setShowEdit(false);
                  setEditErrors({});
                }}
                disabled={actionLoading}
              >
                Batal
              </Button>
              <Button type="button" onClick={handleUpdate} disabled={actionLoading}>
                {actionLoading ? "Menyimpan..." : "Simpan"}
              </Button>
            </>
          }
        >
          <form onSubmit={handleUpdate}>
            <div className="row">
              {editPopupFields.map((field) => (
                <div key={field.name} className={colClass[field.colSpan] || "col-12"}>
                  {renderField(field, editForm, updateEditField, editErrors)}
                </div>
              ))}
            </div>
          </form>
        </Modal>
      )}

      {/* Detail Modal */}
      {showDetail && selectedRow && (
        <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title="Detail Mitra">
          <div className="table-responsive">
            <table className="table table-striped table-sm">
              <tbody>
                <tr>
                  <th style={{ width: "35%" }} className="text-start">No MOU PKL</th>
                  <td className="text-start">{selectedRow.NO_MOU_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Nama Mitra</th>
                  <td className="text-start">{selectedRow.NAMA_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Alamat Mitra</th>
                  <td className="text-start">{selectedRow.ALAMAT_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">No. Telp Mitra</th>
                  <td className="text-start">{selectedRow.NO_TELP_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Kuota PKL</th>
                  <td className="text-start">{selectedRow.KUOTA_PKL ?? "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Status Mitra</th>
                  <td className="text-start">
                    <span className={`badge ${selectedRow.STATUS_MITRA_PKL === 'Aktif' ? 'bg-success' : selectedRow.STATUS_MITRA_PKL === 'Pengajuan' ? 'bg-warning text-dark' : 'bg-secondary'}`}>
                      {selectedRow.STATUS_MITRA_PKL || "-"}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-3">
            <Button variant="secondary" onClick={() => setShowDetail(false)}>
              Tutup
            </Button>
          </div>
        </Modal>
      )}

      {/* Delete Popup */}
      {showDelete && selectedRow && (
        <Modal isOpen={showDelete} onClose={() => setShowDelete(false)} title="Konfirmasi Hapus">
          <p className="mb-4 text-start">Apakah Anda yakin ingin menghapus perusahaan {selectedRow.namaMitra}?</p>
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setShowDelete(false)} disabled={actionLoading}>
              Batal
            </Button>
            <Button variant="danger" onClick={handleDelete} disabled={actionLoading}>
              {actionLoading ? "Menghapus..." : "Hapus"}
            </Button>
          </div>
        </Modal>
      )}

      {/* Confirm Popup */}
      {showConfirm && (
        <Modal
          isOpen={showConfirm}
          onClose={() => {
            if (actionLoading) return;
            setShowConfirm(false);
            setConfirmType("");
          }}
          title={confirmType === "create" ? "Konfirmasi Tambah" : "Konfirmasi Simpan"}
        >
          <p className="mb-4 text-start">
            {confirmType === "create"
              ? "Apakah Anda yakin ingin menambahkan data mitra PKL ini?"
              : "Apakah Anda yakin ingin menyimpan perubahan data mitra PKL ini?"}
          </p>
          <div className="d-flex justify-content-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setShowConfirm(false);
                setConfirmType("");
              }}
              disabled={actionLoading}
            >
              Batal
            </Button>
            <Button variant="primary" onClick={executeConfirmedAction} disabled={actionLoading}>
              {actionLoading ? "Memproses..." : "Ya"}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
