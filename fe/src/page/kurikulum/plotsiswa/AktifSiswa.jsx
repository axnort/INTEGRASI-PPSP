import { useEffect, useMemo, useState, useCallback } from "react";
import { useAlert } from "../../../hooks/useAlert.js";
import { useMenuAccess } from "../../../utils/hasMenuAccess.js";
import DataTable from "../../../components/ui/DataTable.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import Button from "../../../components/ui/Button.jsx";
import { ButtonAdd } from "../../../components/ui/Buttons.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import {
  fetchPKLSiswa,
  searchPKLSiswa,
  createPKLSiswa,
  fetchById,
  updatePKLSiswa,
  deletePKLSiswa,
  fetchPlotSiswaOptions,
  exportLaporanPenempatanPKL,
} from "../../../api/kurikulum/apiPlotSiswa.js";

const ACTIVE_PKL_SISWA_STATUS = "Aktif";

const initialCreateForm = {
  ID_SISWA_TETAP: "",
  ID_MITRA_PKL: "",
  NIP_KARYAWAN: "",
  STATUS_PKL_SISWA: ACTIVE_PKL_SISWA_STATUS,
  TGL_MULAI_PKL_SISWA: "",
  TGL_SELESAI_PKL_SISWA: "",
  NILAI_PKL: "0",
  JUDUL_LAPORAN_PKL: "-",
  LINK_LAPORAN_PKL: "-",
  LINK_GAMBAR_MAP: "",
  JARAK_KE_MITRA: "",
};

const initialEditForm = {
  NIP_KARYAWAN: "",
  STATUS_PKL_SISWA: ACTIVE_PKL_SISWA_STATUS,
  TGL_MULAI_PKL_SISWA: "",
  TGL_SELESAI_PKL_SISWA: "",
  JARAK_KE_MITRA: "",
  LINK_GAMBAR_MAP: "",
};

const getStatusPKL = (row) =>
  row?.STATUS_PKL_SISWA ||
  row?.statusPKL ||
  row?.raw?.STATUS_PKL_SISWA ||
  "-";

const normalizeDateInput = (value) => {
  if (!value) return "";
  const stringValue = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(stringValue)) {
    return stringValue.slice(0, 10);
  }
  return stringValue;
};

const formatDateDisplay = (value) => {
  if (!value) return "-";
  const stringValue = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(stringValue)) {
    return stringValue.slice(0, 10);
  }
  return stringValue;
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

export default function AktifSiswa({ onTotalChange, title }) {
  const alert = useAlert();
  const { userMenus } = useMenuAccess();

  const canView = userMenus.includes("pkl_siswa_read");
  const canCreate = userMenus.includes("pkl_siswa_create");
  const canEdit = userMenus.includes("pkl_siswa_update");
  const canDelete = userMenus.includes("pkl_siswa_delete");
  const canExport = userMenus.includes("pkl_siswa_export");

  const [filterInput, setFilterInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);
  const [createForm, setCreateForm] = useState(initialCreateForm);
  const [editForm, setEditForm] = useState(initialEditForm);
  const [createErrors, setCreateErrors] = useState({});
  const [editErrors, setEditErrors] = useState({});

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [data, setData] = useState({ data: [], meta: null });
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const [siswaOptions, setSiswaOptions] = useState([]);
  const [mitraOptions, setMitraOptions] = useState([]);
  const [karyawanOptions, setKaryawanOptions] = useState([]);
  const [rawMitras, setRawMitras] = useState([]);

  const loadFormOptions = useCallback(async () => {
    try {
      const resp = await fetchPlotSiswaOptions();
      const formOptionsData = resp?.data || {};

      const siswa = (Array.isArray(formOptionsData.siswa) ? formOptionsData.siswa : []).map((item) => ({
        value: String(item.ID_SISWA_TETAP),
        label: `${item.NAMA_SISWA_TETAP || "Tanpa Nama"}${item.NISN_SISWA ? ` - ${item.NISN_SISWA}` : ""}`,
      }));
      setSiswaOptions(siswa);

      const rawMitraList = Array.isArray(formOptionsData.mitra) ? formOptionsData.mitra : [];
      setRawMitras(rawMitraList);

      const mitra = rawMitraList
        .filter((item) => item.KUOTA_PKL !== undefined && item.KUOTA_PKL !== null ? Number(item.KUOTA_PKL) >= 1 : true)
        .map((item) => ({
          value: String(item.ID_MITRA_PKL),
          label: item.NAMA_MITRA_PKL || `Mitra #${item.ID_MITRA_PKL}`,
        }));
      setMitraOptions(mitra);

      const karyawan = (Array.isArray(formOptionsData.karyawan) ? formOptionsData.karyawan : []).map((item) => ({
        value: String(item.NIP_KARYAWAN || ""),
        label: `${item.NAMA_KARYAWAN || "Tanpa Nama"}${item.NIP_KARYAWAN ? ` - ${item.NIP_KARYAWAN}` : ""}`,
      }));
      setKaryawanOptions(karyawan);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal mengambil pilihan form.");
    }
  }, [alert]);

  const loadData = useCallback(async () => {
    if (!canView) {
      alert.error("Akses ditolak untuk memuat data PKL siswa.");
      return;
    }

    setLoading(true);
    try {
      const params = {
        page,
        per_page: perPage,
        STATUS_PKL_SISWA: ACTIVE_PKL_SISWA_STATUS,
      };

      const response = searchQuery.trim()
        ? await searchPKLSiswa(searchQuery.trim(), params)
        : await fetchPKLSiswa(params);

      setData(response || { data: [], meta: null });
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal mengambil data PKL siswa.");
    } finally {
      setLoading(false);
    }
  }, [canView, page, perPage, searchQuery, alert]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadData();
    });
  }, [loadData]);

  useEffect(() => {
    if (canView) {
      Promise.resolve().then(() => {
        loadFormOptions();
      });
    }
  }, [canView, loadFormOptions]);

  const rows = useMemo(() => (Array.isArray(data?.data) ? data.data : []), [data]);
  const meta = data?.meta || null;

  useEffect(() => {
    if (onTotalChange) {
      onTotalChange(meta?.total ?? rows.length);
    }
  }, [rows.length, meta?.total, onTotalChange]);

  const karyawanOptionsFiltered = useMemo(() => {
    const options = [...karyawanOptions];
    const selectedNip = selectedRow?.NIP_KARYAWAN || selectedRow?.karyawan?.NIP_KARYAWAN || "";
    if (selectedNip && !options.some((option) => option.value === String(selectedNip))) {
      options.push({
        value: String(selectedNip),
        label: `${selectedRow?.karyawan?.NAMA_KARYAWAN || "Guru Pembimbing"} - ${selectedNip}`,
      });
    }
    return options;
  }, [karyawanOptions, selectedRow]);

  const openDetail = async (row) => {
    setActionLoading(true);
    try {
      const resp = await fetchById(row.ID_PKL_SISWA);
      setSelectedRow(resp?.data || row);
      setShowDetail(true);
    } catch (e) {
      alert.error(e?.response?.data?.message || "Gagal mengambil detail.");
    } finally {
      setActionLoading(false);
    }
  };

  const openEdit = async (row) => {
    setActionLoading(true);
    try {
      const resp = await fetchById(row.ID_PKL_SISWA);
      const detail = resp?.data || row;
      setSelectedRow(detail);
      setEditForm({
        NIP_KARYAWAN: detail.NIP_KARYAWAN || "",
        STATUS_PKL_SISWA: detail.STATUS_PKL_SISWA || ACTIVE_PKL_SISWA_STATUS,
        TGL_MULAI_PKL_SISWA: normalizeDateInput(detail.TGL_MULAI_PKL_SISWA),
        TGL_SELESAI_PKL_SISWA: normalizeDateInput(detail.TGL_SELESAI_PKL_SISWA),
        JARAK_KE_MITRA: detail.JARAK_KE_MITRA ? String(detail.JARAK_KE_MITRA) : "",
        LINK_GAMBAR_MAP: detail.LINK_GAMBAR_MAP || "",
      });
      setShowEdit(true);
    } catch (e) {
      alert.error(e?.response?.data?.message || "Gagal mengambil detail edit.");
    } finally {
      setActionLoading(false);
    }
  };

  const openDelete = (row) => {
    setSelectedRow(row);
    setShowDelete(true);
  };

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
    setEditForm((prev) => ({ ...prev, [field]: value }));
    if (editErrors[field]) {
      setEditErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validateCreateForm = (form) => {
    const errors = {};
    if (!form.ID_SISWA_TETAP) {
      errors.ID_SISWA_TETAP = "Siswa tidak boleh kosong";
    }
    if (!form.ID_MITRA_PKL) {
      errors.ID_MITRA_PKL = "Mitra PKL tidak boleh kosong";
    } else {
      const selectedMitra = rawMitras.find(
        (item) => String(item.ID_MITRA_PKL) === String(form.ID_MITRA_PKL)
      );
      if (selectedMitra && (selectedMitra.KUOTA_PKL === undefined || selectedMitra.KUOTA_PKL === null || Number(selectedMitra.KUOTA_PKL) <= 0)) {
        errors.ID_MITRA_PKL = "Kuota PKL mitra ini sudah habis (0)";
      }
    }
    if (!form.NIP_KARYAWAN) {
      errors.NIP_KARYAWAN = "Guru Pembimbing tidak boleh kosong";
    }
    if (!form.STATUS_PKL_SISWA) {
      errors.STATUS_PKL_SISWA = "Status PKL tidak boleh kosong";
    }
    if (!form.TGL_MULAI_PKL_SISWA) {
      errors.TGL_MULAI_PKL_SISWA = "Tanggal mulai tidak boleh kosong";
    }
    if (!form.TGL_SELESAI_PKL_SISWA) {
      errors.TGL_SELESAI_PKL_SISWA = "Tanggal selesai tidak boleh kosong";
    } else if (form.TGL_MULAI_PKL_SISWA && new Date(form.TGL_SELESAI_PKL_SISWA) < new Date(form.TGL_MULAI_PKL_SISWA)) {
      errors.TGL_SELESAI_PKL_SISWA = "Tanggal selesai harus lebih dari atau sama dengan tanggal mulai";
    }
    if (form.JARAK_KE_MITRA === "" || form.JARAK_KE_MITRA === undefined || form.JARAK_KE_MITRA === null) {
      errors.JARAK_KE_MITRA = "Jarak ke mitra tidak boleh kosong";
    } else if (isNaN(form.JARAK_KE_MITRA)) {
      errors.JARAK_KE_MITRA = "Jarak ke mitra harus berupa angka";
    }
    if (!form.LINK_GAMBAR_MAP || !String(form.LINK_GAMBAR_MAP).trim()) {
      errors.LINK_GAMBAR_MAP = "Link Google Maps tidak boleh kosong";
    }
    if (form.NILAI_PKL === "" || form.NILAI_PKL === undefined || form.NILAI_PKL === null) {
      errors.NILAI_PKL = "Nilai PKL tidak boleh kosong";
    } else if (isNaN(form.NILAI_PKL)) {
      errors.NILAI_PKL = "Nilai PKL harus berupa angka";
    }
    if (!form.JUDUL_LAPORAN_PKL || !String(form.JUDUL_LAPORAN_PKL).trim()) {
      errors.JUDUL_LAPORAN_PKL = "Judul laporan tidak boleh kosong";
    }
    if (!form.LINK_LAPORAN_PKL || !String(form.LINK_LAPORAN_PKL).trim()) {
      errors.LINK_LAPORAN_PKL = "Link laporan tidak boleh kosong";
    }
    return errors;
  };

  const validateEditForm = (form) => {
    const errors = {};
    if (!form.NIP_KARYAWAN) {
      errors.NIP_KARYAWAN = "Guru Pembimbing tidak boleh kosong";
    }
    if (!form.STATUS_PKL_SISWA) {
      errors.STATUS_PKL_SISWA = "Status PKL tidak boleh kosong";
    }
    if (!form.TGL_MULAI_PKL_SISWA) {
      errors.TGL_MULAI_PKL_SISWA = "Tanggal mulai tidak boleh kosong";
    }
    if (!form.TGL_SELESAI_PKL_SISWA) {
      errors.TGL_SELESAI_PKL_SISWA = "Tanggal selesai tidak boleh kosong";
    } else if (form.TGL_MULAI_PKL_SISWA && new Date(form.TGL_SELESAI_PKL_SISWA) < new Date(form.TGL_MULAI_PKL_SISWA)) {
      errors.TGL_SELESAI_PKL_SISWA = "Tanggal selesai harus lebih dari atau sama dengan tanggal mulai";
    }
    if (!form.LINK_GAMBAR_MAP || !String(form.LINK_GAMBAR_MAP).trim()) {
      errors.LINK_GAMBAR_MAP = "Link Google Maps tidak boleh kosong";
    }
    if (form.JARAK_KE_MITRA === "" || form.JARAK_KE_MITRA === undefined || form.JARAK_KE_MITRA === null) {
      errors.JARAK_KE_MITRA = "Jarak ke mitra tidak boleh kosong";
    } else if (isNaN(form.JARAK_KE_MITRA)) {
      errors.JARAK_KE_MITRA = "Jarak ke mitra harus berupa angka";
    }
    return errors;
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    const errors = validateCreateForm(createForm);
    if (Object.keys(errors).length > 0) {
      setCreateErrors(errors);
      return;
    }

    setActionLoading(true);
    try {
      await createPKLSiswa({
        ID_SISWA_TETAP: Number(createForm.ID_SISWA_TETAP),
        ID_MITRA_PKL: Number(createForm.ID_MITRA_PKL),
        NIP_KARYAWAN: createForm.NIP_KARYAWAN,
        STATUS_PKL_SISWA: ACTIVE_PKL_SISWA_STATUS,
        TGL_MULAI_PKL_SISWA: createForm.TGL_MULAI_PKL_SISWA,
        TGL_SELESAI_PKL_SISWA: createForm.TGL_SELESAI_PKL_SISWA,
        NILAI_PKL: Number(createForm.NILAI_PKL),
        JUDUL_LAPORAN_PKL: createForm.JUDUL_LAPORAN_PKL,
        LINK_LAPORAN_PKL: createForm.LINK_LAPORAN_PKL,
        LINK_GAMBAR_MAP: createForm.LINK_GAMBAR_MAP,
        JARAK_KE_MITRA: Number(createForm.JARAK_KE_MITRA),
      });
      alert.success("Data PKL siswa berhasil ditambahkan.");
      setCreateForm(initialCreateForm);
      setCreateErrors({});
      setShowCreate(false);
      loadData();
      loadFormOptions();
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal menambahkan data PKL siswa.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRow?.ID_PKL_SISWA) return;

    const errors = validateEditForm(editForm);
    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      return;
    }

    setActionLoading(true);
    try {
      await updatePKLSiswa(selectedRow.ID_PKL_SISWA, {
        NIP_KARYAWAN: editForm.NIP_KARYAWAN,
        STATUS_PKL_SISWA: editForm.STATUS_PKL_SISWA,
        JARAK_KE_MITRA: Number(editForm.JARAK_KE_MITRA),
        TGL_MULAI_PKL_SISWA: editForm.TGL_MULAI_PKL_SISWA || null,
        TGL_SELESAI_PKL_SISWA: editForm.TGL_SELESAI_PKL_SISWA || null,
        LINK_GAMBAR_MAP: editForm.LINK_GAMBAR_MAP || null,
      });
      alert.success("Data PKL siswa berhasil diupdate.");
      setEditErrors({});
      setShowEdit(false);
      loadData();
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal mengupdate data PKL siswa.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteSubmit = async () => {
    if (!selectedRow?.ID_PKL_SISWA) return;

    setActionLoading(true);
    try {
      await deletePKLSiswa(selectedRow.ID_PKL_SISWA);
      alert.success("Data PKL siswa berhasil dibatalkan.");
      setShowDelete(false);
      setSelectedRow(null);
      loadData();
      loadFormOptions();
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal membatalkan data PKL siswa.");
    } finally {
      setActionLoading(false);
    }
  };

  const handlePrint = async () => {
    if (rows.length === 0) {
      alert.warning("Tidak ada data aktif untuk dicetak.");
      return;
    }

    setActionLoading(true);
    try {
      const cleanKeyword = searchQuery.trim();
      const params = cleanKeyword ? { keyword: cleanKeyword } : {};
      const response = await exportLaporanPenempatanPKL(params);

      const contentDisposition = response.headers?.["content-disposition"] || "";
      const filenameMatch = contentDisposition.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i);
      const filename = filenameMatch?.[1]
        ? decodeURIComponent(filenameMatch[1].replace(/"/g, ""))
        : "laporan-penempatan-pkl.pdf";

      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      alert.success("Laporan penempatan PKL berhasil diunduh.");
    } catch (err) {
      alert.error(err?.message || "Gagal mengunduh laporan penempatan PKL.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSort = (key, direction) => {
    setSortConfig({ key, direction });
  };

  const getSortValue = useCallback((item, key) => {
    const valueMap = {
      namaSiswa: item.namaSiswa,
      nisnSiswa: item.nisnSiswa,
      namaMitra: item.namaMitra,
      alamatMitra: item.alamatMitra,
      namaPembimbing: item.namaPembimbing,
      jarakKeMitra: isNaN(item.jarakKeMitra) ? 0 : Number(item.jarakKeMitra),
      statusPKL: item.statusPKL,
    };
    return valueMap[key] ?? "";
  }, []);

  const tableRows = useMemo(() => {
    return rows.map((row, index) => ({
      row_number: (page - 1) * perPage + index + 1,
      id: row.ID_PKL_SISWA,
      ID_PKL_SISWA: row.ID_PKL_SISWA,
      namaSiswa: row.siswa?.NAMA_SISWA_TETAP || "-",
      nisnSiswa: row.siswa?.NISN_SISWA || "-",
      namaPembimbing: row.karyawan?.NAMA_KARYAWAN || "-",
      alamatMitra: row.mitra_pkl?.ALAMAT_MITRA_PKL || "-",
      namaMitra: row.mitra_pkl?.NAMA_MITRA_PKL || "-",
      statusPKL: getStatusPKL(row),
      nilaiPKL: row.NILAI_PKL ?? 0,
      linkLaporan: row.LINK_LAPORAN_PKL || "-",
      linkGambar: row.LINK_GAMBAR_MAP || "-",
      jarakKeMitra: row.JARAK_KE_MITRA ?? "-",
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
    { key: "namaSiswa", label: "Nama Siswa", sortable: true },
    { key: "nisnSiswa", label: "NISN", align: "center", sortable: true },
    { key: "namaMitra", label: "Perusahaan", sortable: true },
    { key: "alamatMitra", label: "Alamat Perusahaan", sortable: true },
    { key: "namaPembimbing", label: "Guru Pembimbing", sortable: true },
    { key: "jarakKeMitra", label: "Jarak (km)", align: "center", sortable: true },
    {
      key: "statusPKL",
      label: "Status",
      align: "center",
      sortable: true,
      render: (val) => <span className="badge bg-success">{val}</span>
    },
    {
      key: "aksi",
      label: "Aksi",
      align: "center",
      render: (_, row) => (
        <div onClick={(e) => e.stopPropagation()}>
          <ActionMenu actions={[
            { label: "Detail", onClick: () => openDetail(row.raw), color: "var(--brand-primary-500)" },
            ...(canEdit ? [{ label: "Ubah", onClick: () => openEdit(row.raw), color: "var(--brand-secondary-500)" }] : []),
            ...(canDelete ? [{ label: "Batalkan", onClick: () => openDelete(row.raw), color: "var(--error)" }] : [])
          ]} />
        </div>
      )
    }
  ];

  const createFields = useMemo(
    () => [
      {
        name: "ID_SISWA_TETAP",
        label: "Siswa",
        type: "select",
        options: siswaOptions,
        placeholder: "Pilih Siswa",
        required: true,
        colSpan: "half",
      },
      {
        name: "ID_MITRA_PKL",
        label: "Mitra PKL",
        type: "select",
        options: mitraOptions,
        placeholder: "Pilih Mitra",
        required: true,
        colSpan: "half",
      },
      {
        name: "NIP_KARYAWAN",
        label: "Guru Pembimbing",
        type: "select",
        options: karyawanOptions,
        placeholder: "Pilih Guru Pembimbing",
        required: true,
        colSpan: "half",
      },
      {
        name: "STATUS_PKL_SISWA",
        label: "Status PKL",
        type: "select",
        options: [{ value: ACTIVE_PKL_SISWA_STATUS, label: ACTIVE_PKL_SISWA_STATUS }],
        required: true,
        disabled: true,
        colSpan: "half",
      },
      {
        name: "TGL_MULAI_PKL_SISWA",
        label: "Tanggal Mulai",
        type: "date",
        required: true,
        colSpan: "half",
      },
      {
        name: "TGL_SELESAI_PKL_SISWA",
        label: "Tanggal Selesai",
        type: "date",
        required: true,
        colSpan: "half",
      },
      {
        name: "JARAK_KE_MITRA",
        label: "Jarak ke Mitra (km)",
        type: "number",
        placeholder: "Contoh: 12.5",
        required: true,
        colSpan: "half",
      },
      {
        name: "LINK_GAMBAR_MAP",
        label: "Link Google Maps",
        type: "text",
        placeholder: "https://maps.app.goo.gl/...",
        required: true,
        colSpan: "half",
      },
      {
        name: "NILAI_PKL",
        label: "Nilai PKL",
        type: "number",
        required: true,
        colSpan: "half",
      },
      {
        name: "JUDUL_LAPORAN_PKL",
        label: "Judul Laporan",
        type: "text",
        required: true,
        colSpan: "half",
      },
      {
        name: "LINK_LAPORAN_PKL",
        label: "Link Laporan",
        type: "text",
        required: true,
        colSpan: "full",
      },
    ],
    [siswaOptions, mitraOptions, karyawanOptions]
  );

  const editFields = useMemo(
    () => [
      {
        name: "NIP_KARYAWAN",
        label: "Guru Pembimbing",
        type: "select",
        options: karyawanOptionsFiltered,
        placeholder: "Pilih Guru Pembimbing",
        required: true,
        colSpan: "half",
      },
      {
        name: "STATUS_PKL_SISWA",
        label: "Status PKL",
        type: "select",
        options: [
          { value: "Aktif", label: "Aktif" },
          { value: "Pengumpulan Laporan", label: "Pengumpulan Laporan" },
          { value: "Ditolak", label: "Ditolak" },
        ],
        required: true,
        colSpan: "half",
      },
      {
        name: "TGL_MULAI_PKL_SISWA",
        label: "Tanggal Mulai",
        type: "date",
        required: true,
        colSpan: "half",
      },
      {
        name: "TGL_SELESAI_PKL_SISWA",
        label: "Tanggal Selesai",
        type: "date",
        required: true,
        colSpan: "half",
      },
      {
        name: "LINK_GAMBAR_MAP",
        label: "Link Google Maps",
        type: "text",
        placeholder: "https://maps.app.goo.gl/...",
        required: true,
        colSpan: "half",
      },
      {
        name: "JARAK_KE_MITRA",
        label: "Jarak ke Mitra (km)",
        type: "number",
        placeholder: "Contoh: 12.5",
        required: true,
        colSpan: "half",
      },
    ],
    [karyawanOptionsFiltered]
  );

  return (
    <div className="p-0">
      <DataTable
        title={title || "Kelola PKL Siswa Aktif"}
        columns={tableColumns}
        data={sortedTableRows}
        loading={loading || actionLoading}
        emptyText="Data PKL siswa aktif tidak tersedia."
        onSort={handleSort}
        pagination={{
          page,
          perPage,
          totalPages: meta?.last_page || 1,
          totalItems: meta?.total || 0,
          onPageChange: setPage,
          onPerPageChange: (nextPerPage) => {
            setPerPage(nextPerPage);
            setPage(1);
          },
        }}
        searchActions={
          <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
            <SearchInput
              placeholder="Cari Siswa..."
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
          </div>
        }
        headerActions={
          <div className="d-flex align-items-center gap-2">
            {canExport && (
              <Button
                variant="outline"
                onClick={handlePrint}
                disabled={actionLoading || rows.length === 0}
              >
                <svg className="w-4 h-4 me-1 d-inline-block" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ verticalAlign: 'middle' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Unduh
              </Button>
            )}
            {canCreate && (
              <ButtonAdd
                onClick={() => {
                  setCreateForm(initialCreateForm);
                  setCreateErrors({});
                  setShowCreate(true);
                }}
              >
                Tambah
              </ButtonAdd>
            )}
          </div>
        }
      />

      {/* Create Modal */}
      {showCreate && (
        <Modal
          isOpen={showCreate}
          onClose={() => {
            setShowCreate(false);
            setCreateErrors({});
          }}
          title="Tambah PKL Siswa"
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
              <Button variant="primary" type="button" onClick={handleCreateSubmit} disabled={actionLoading}>
                {actionLoading ? "Menyimpan..." : "Simpan"}
              </Button>
            </>
          }
        >
          <form onSubmit={handleCreateSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-start">
              {createFields.map((field) => (
                <div key={field.name} className={field.colSpan === "full" ? "col-span-12 md:col-span-12" : "col-span-12 md:col-span-6"}>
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
          title="Edit PKL Siswa"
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
              <Button variant="primary" type="button" onClick={handleUpdateSubmit} disabled={actionLoading}>
                {actionLoading ? "Menyimpan..." : "Simpan"}
              </Button>
            </>
          }
        >
          <form onSubmit={handleUpdateSubmit}>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-start">
              {editFields.map((field) => (
                <div key={field.name} className={field.colSpan === "full" ? "col-span-12 md:col-span-12" : "col-span-12 md:col-span-6"}>
                  {renderField(field, editForm, updateEditField, editErrors)}
                </div>
              ))}
            </div>
          </form>
        </Modal>
      )}

      {/* Detail Modal */}
      {showDetail && selectedRow && (
        <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title="Detail PKL Siswa">
          <div className="table-responsive">
            <table className="table table-striped table-sm">
              <tbody>
                <tr>
                  <th style={{ width: "35%" }} className="text-start">Nama Siswa</th>
                  <td className="text-start">{selectedRow.siswa?.NAMA_SISWA_TETAP || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">NISN</th>
                  <td className="text-start">{selectedRow.siswa?.NISN_SISWA || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Nama Perusahaan</th>
                  <td className="text-start">{selectedRow.mitra_pkl?.NAMA_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Alamat Perusahaan</th>
                  <td className="text-start">{selectedRow.mitra_pkl?.ALAMAT_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Nama Pembimbing</th>
                  <td className="text-start">{selectedRow.karyawan?.NAMA_KARYAWAN || "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Tanggal Mulai</th>
                  <td className="text-start">{formatDateDisplay(selectedRow.TGL_MULAI_PKL_SISWA)}</td>
                </tr>
                <tr>
                  <th className="text-start">Tanggal Selesai</th>
                  <td className="text-start">{formatDateDisplay(selectedRow.TGL_SELESAI_PKL_SISWA)}</td>
                </tr>
                <tr>
                  <th className="text-start">Jarak ke Mitra</th>
                  <td className="text-start">{selectedRow.JARAK_KE_MITRA != null ? `${selectedRow.JARAK_KE_MITRA} km` : "-"}</td>
                </tr>
                <tr>
                  <th className="text-start">Link Maps</th>
                  <td className="text-start">
                    {selectedRow.LINK_GAMBAR_MAP ? (
                      <a href={selectedRow.LINK_GAMBAR_MAP} target="_blank" rel="noopener noreferrer" className="text-decoration-underline text-primary">
                        Buka Link Google Maps
                      </a>
                    ) : "-"}
                  </td>
                </tr>
                <tr>
                  <th className="text-start">Status</th>
                  <td className="text-start">
                    <span className="badge bg-success">
                      {getStatusPKL(selectedRow)}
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

      {/* Cancel Modal */}
      {showDelete && selectedRow && (
        <Modal isOpen={showDelete} onClose={() => setShowDelete(false)} title="Konfirmasi Batalkan PKL Siswa">
          <p className="mb-4 text-start">Apakah Anda yakin ingin membatalkan data PKL siswa {selectedRow.namaSiswa}? Status akan diubah menjadi Dibatalkan.</p>
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setShowDelete(false)} disabled={actionLoading}>
              Batal
            </Button>
            <Button variant="danger" onClick={handleDeleteSubmit} disabled={actionLoading}>
              {actionLoading ? "Memproses..." : "Batalkan"}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
