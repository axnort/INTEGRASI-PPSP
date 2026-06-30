import { useState, useEffect, useMemo } from "react";
import Swal from "sweetalert2";
import { getKaryawan, updateKaryawan, deleteKaryawan, exportKaryawanPdf, exportIdCardPdf } from "../../api/karyawan-api.js";
import { getUnit } from "../../api/unit-api.js";
import { getJabatan } from "../../api/jabatan-api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import ActionMenu from "../../components/ActionMenu.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import DocumentViewer from "../../components/DocumentViewer.jsx";

// Reusable Premium UI Components
import DataTable from "../../components/ui/DataTable.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import FormTextarea from "../../components/ui/FormTextarea.jsx";
import FormFileInput from "../../components/ui/FormFileInput.jsx";
import Badge from "../../components/ui/Badge.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import { ButtonAdd, ButtonEdit, ButtonDelete, ButtonExportPdf } from "../../components/ui/Buttons.jsx";
import Button from "../../components/ui/Button.jsx";
import Modal from "../../components/ui/Modal.jsx";

function ManageKaryawan() {
    const statusKepegawaianOptions = ["Tetap", "Honorer", "Kontrak", "Dipecat", "Pensiun"];

    const { user, loading } = useAuth();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const alert = useAlert();
    const STORAGE_URL = import.meta.env.VITE_STORAGE_URL || import.meta.env.STORAGE_URL || "";

    const [karyawans, setKaryawans] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    // Pagination & Search
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [status, setStatus] = useState("");
    const [filterInput, setFilterInput] = useState("");
    const [metaData, setMetaData] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

    // Authorization flags
    const userMenus = user && Array.isArray(user.menus) ? user.menus.map(m => m.nama_menu) : [];
    const canCreate = userMenus.includes("karyawan_create");
    const canUpdate = userMenus.includes("karyawan_update");
    const canDelete = userMenus.includes("karyawan_delete");
    const canExport = userMenus.includes("export_karyawan");
    const canExportIdCard = userMenus.includes("export_id_card");

    // Edit Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingNip, setEditingNip] = useState(null);
    const [formData, setFormData] = useState({
        nip_karyawan: "", nama_karyawan: "", nama_lengkap_gelar: "",
        golongan_karyawan: "", jabatan_fungsional: "", tgl_masuk: "",
        status_kepegawaian: "", status_kepegawaian_lainnya: "", nik_karyawan: "", tempat_lahir_karyawan: "",
        gender_karyawan: "", tgl_lahir_karyawan: "", alamat_karyawan: "",
        no_hp_karyawan: "", email_karyawan: "", pendidikan_terakhir_karyawan: "",
        prodi_karyawan: "", sertifikat_pendidik: "", id_unit: ""
    });
    const [unitList, setUnitList] = useState([]);
    const [jabatanList, setJabatanList] = useState([]);
    const [foto, setFoto] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [validationErrors, setValidationErrors] = useState({});

    // Detail Modal
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [detailItem, setDetailItem] = useState(null);

    // ID Card Preview state
    const [idCardPreview, setIdCardPreview] = useState(null);
    const [isLoadingIdCard, setIsLoadingIdCard] = useState(false);
    const [idCardError, setIdCardError] = useState("");
    const [showIdCard, setShowIdCard] = useState(false);

    const loadIdCardPreview = async (nip) => {
        setIsLoadingIdCard(true);
        setIdCardError("");
        try {
            const API_URL_LOCAL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL_LOCAL}/karyawan/id-card/${nip}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (!response.ok) throw new Error("Gagal memuat pratinjau ID Card.");
            const blob = await response.blob();
            if (blob.size === 0) throw new Error("File ID Card kosong.");

            const url = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }));
            setIdCardPreview({ url, name: `ID_Card_${nip}.pdf`, type: "application/pdf" });
        } catch (e) {
            setIdCardError(e.message);
        } finally {
            setIsLoadingIdCard(false);
        }
    };

    useEffect(() => {
        if (isDetailOpen && detailItem?.nip_karyawan && showIdCard) {
            loadIdCardPreview(detailItem.nip_karyawan);
        } else if (!isDetailOpen) {
            if (idCardPreview?.url) {
                URL.revokeObjectURL(idCardPreview.url);
            }
            setIdCardPreview(null);
            setIdCardError("");
            setShowIdCard(false);
        }
    }, [isDetailOpen, detailItem, showIdCard]);

    useEffect(() => {
        if (user) {
            const searchVal = searchParams.get("search");
            if (searchVal) {
                setFilterInput(searchVal);
                setPage(1);
                fetchData(1, perPage, searchVal, status);
            } else {
                fetchData(page, perPage, filterInput, status);
            }
            fetchUnits();
            fetchJabatan();
        }
    }, [user, page, perPage, status, searchParams]);

    useEffect(() => {
        const searchVal = searchParams.get("search");
        if (searchVal && karyawans.length > 0) {
            const found = karyawans.find(k => k.nip_karyawan === searchVal) ||
                (karyawans.length === 1 && (karyawans[0].nip_karyawan === searchVal || karyawans[0].nama_karyawan.includes(searchVal))) ? karyawans[0] : null;

            if (found) {
                setDetailItem(found);
                setIsDetailOpen(true);
                const newParams = new URLSearchParams(searchParams);
                newParams.delete("search");
                setSearchParams(newParams, { replace: true });
            }
        }
    }, [karyawans, searchParams, setSearchParams]);

    const fetchUnits = async () => {
        try {
            const res = await getUnit();
            let list = [];
            if (res && res.data) {
                if (res.data[0] && Array.isArray(res.data[0].data)) list = res.data[0].data;
                else if (Array.isArray(res.data[0])) list = res.data[0];
                else if (res.data.data && Array.isArray(res.data.data)) list = res.data.data;
                else if (Array.isArray(res.data)) list = res.data;
            } else if (Array.isArray(res)) list = res;
            setUnitList(list.filter(u => u !== null && typeof u === 'object'));
        } catch (e) {
            console.error('Gagal memuat unit', e);
        }
    };

    const fetchJabatan = async () => {
        try {
            const res = await getJabatan(1, 1000, '');
            let list = [];
            if (res && res.data) {
                if (Array.isArray(res.data[0])) list = res.data[0];
                else if (res.data[0] && Array.isArray(res.data[0].jabatan)) list = res.data[0].jabatan;
                else if (res.data.data && Array.isArray(res.data.data)) list = res.data.data;
                else if (Array.isArray(res.data)) list = res.data;
            } else if (Array.isArray(res)) list = res;
            setJabatanList(list.filter(j => j !== null && typeof j === 'object'));
        } catch (e) {
            console.error('Gagal memuat jabatan', e);
        }
    };

    const fetchData = async (targetPage = page, targetPerPage = perPage, targetFilter = filterInput, targetStatus = status) => {
        setIsLoading(true);
        try {
            const res = await getKaryawan(targetPage, targetPerPage, targetFilter, targetStatus);
            let list = [];
            let meta = null;

            if (res && res.data) {
                if (Array.isArray(res.data[0])) {
                    list = res.data[0];
                    meta = res.data[1] || null;
                } else if (res.data.data && Array.isArray(res.data.data)) {
                    list = res.data.data;
                } else if (Array.isArray(res.data)) {
                    list = res.data;
                }
            } else if (Array.isArray(res)) {
                list = res;
            }

            setKaryawans(list);
            if (meta) setMetaData(meta);
            else if (res?.data?.meta) setMetaData(res.data.meta);
            else if (res?.meta) setMetaData(res.meta);
            else setMetaData(null);
        } catch {
            alert.error("Gagal memuat daftar karyawan.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        setPage(1);
        fetchData(1, perPage, filterInput, status);
    };

    const handleCetakPdf = async (nip) => {
        Swal.fire({
            title: 'Menyiapkan PDF...',
            text: 'Mohon tunggu, sedang memproses dokumen.',
            allowOutsideClick: false,
            allowEscapeKey: false,
            didOpen: () => Swal.showLoading(),
        });
        try {
            await exportKaryawanPdf(nip);
            Swal.fire({
                icon: 'success',
                title: 'Berhasil',
                text: 'PDF profil karyawan berhasil diunduh.',
                timer: 2500,
                timerProgressBar: true,
                showConfirmButton: false,
            });
        } catch (e) {
            Swal.fire({
                icon: 'error',
                title: 'Gagal',
                text: e.message || 'Terjadi kesalahan saat mengunduh PDF.',
                confirmButtonColor: '#265F9C',
                customClass: { confirmButton: 'btn btn-primary' },
                buttonsStyling: false,
            });
        }
    };

    const handleCetakIdCard = async (nip) => {
        Swal.fire({
            title: 'Menyiapkan ID Card...',
            text: 'Mohon tunggu, sedang memproses dokumen.',
            allowOutsideClick: false,
            allowEscapeKey: false,
            didOpen: () => Swal.showLoading(),
        });
        try {
            await exportIdCardPdf(nip);
            Swal.fire({
                icon: 'success',
                title: 'Berhasil',
                text: 'ID Card karyawan berhasil diunduh.',
                timer: 2500,
                timerProgressBar: true,
                showConfirmButton: false,
            });
        } catch (e) {
            Swal.fire({
                icon: 'error',
                title: 'Gagal',
                text: e.message || 'Terjadi kesalahan saat mengunduh ID Card.',
                confirmButtonColor: '#265F9C',
                customClass: { confirmButton: 'btn btn-primary' },
                buttonsStyling: false,
            });
        }
    };

    const handleSort = (key, dir) => {
        setSortConfig({ key, direction: dir });
    };

    const getSortValue = (item, key) => {
        const valueMap = {
            row_number: karyawans.indexOf(item),
            nip_karyawan: item.nip_karyawan,
            nama_karyawan: item.nama_karyawan,
            gender_karyawan: item.gender_karyawan === "L" ? "Laki-laki" : item.gender_karyawan === "P" ? "Perempuan" : "",
            status_kepegawaian: item.status_kepegawaian,
            email_karyawan: item.email_karyawan,
        };

        return valueMap[key] ?? "";
    };

    const sortedKaryawans = useMemo(() => {
        if (!sortConfig.key) return karyawans;

        return [...karyawans].sort((a, b) => {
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
    }, [karyawans, sortConfig]);

    const getRowNumber = (idx) => {
        const currentPage = metaData?.current_page || page;
        const rowsPerPage = metaData?.per_page || perPage;
        return ((currentPage - 1) * rowsPerPage) + idx + 1;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => {
            if (name === "status_kepegawaian") {
                return {
                    ...prev,
                    status_kepegawaian: value,
                    status_kepegawaian_lainnya: value === "Lainnya" ? prev.status_kepegawaian_lainnya : ""
                };
            }
            return { ...prev, [name]: value };
        });
        if (validationErrors[name]) {
            const errors = { ...validationErrors };
            delete errors[name];
            setValidationErrors(errors);
        }
    };

    const formatDateForInput = (dateStr) => {
        if (!dateStr) return "";
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
        const parts = dateStr.split('/');
        if (parts.length === 3) {
            const [d, m, y] = parts;
            return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
        }
        const parsed = new Date(dateStr);
        if (!isNaN(parsed.getTime())) {
            const y = parsed.getFullYear();
            const m = String(parsed.getMonth() + 1).padStart(2, '0');
            const d = String(parsed.getDate()).padStart(2, '0');
            return `${y}-${m}-${d}`;
        }
        return dateStr;
    };

    const openEditModal = (item) => {
        const rawStatus = item.status_kepegawaian || "";
        const matchedStatus = statusKepegawaianOptions.includes(rawStatus) ? rawStatus : (rawStatus ? "Lainnya" : "");
        setEditingNip(item.nip_karyawan);
        setFormData({
            nip_karyawan: item.nip_karyawan || "",
            nama_karyawan: item.nama_karyawan || "",
            nama_lengkap_gelar: item.nama_lengkap_gelar || "",
            golongan_karyawan: item.golongan_karyawan || "",
            jabatan_fungsional: String(item.jabatan_fungsional || ""),
            tgl_masuk: formatDateForInput(item.tgl_masuk),
            status_kepegawaian: matchedStatus,
            status_kepegawaian_lainnya: matchedStatus === "Lainnya" ? rawStatus : "",
            nik_karyawan: item.nik_karyawan || "",
            tempat_lahir_karyawan: item.tempat_lahir_karyawan || "",
            gender_karyawan: item.gender_karyawan || "",
            tgl_lahir_karyawan: formatDateForInput(item.tgl_lahir_karyawan),
            alamat_karyawan: item.alamat_karyawan || "",
            no_hp_karyawan: item.no_hp_karyawan || "",
            email_karyawan: item.email_karyawan || "",
            pendidikan_terakhir_karyawan: item.pendidikan_terakhir_karyawan || "",
            prodi_karyawan: item.prodi_karyawan || "",
            sertifikat_pendidik: item.sertifikat_pendidik || "",
            id_unit: String(item.id_unit || item.unit?.id_unit || "")
        });
        setFoto(null);
        setValidationErrors({});
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingNip(null);
        setFoto(null);
    };

    const openDetailModal = (item) => {
        setDetailItem(item);
        setIsDetailOpen(true);
    };

    const handleDelete = async (nip) => {
        const confirmed = await alert.confirm({
            title: "Hapus Karyawan",
            message: "Apakah Anda yakin ingin menghapus data karyawan ini?",
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });
        if (!confirmed) return;
        try {
            await deleteKaryawan(nip);
            alert.success("Karyawan berhasil dihapus.");
            fetchData();
        } catch (error) {
            alert.error(error.message || "Terjadi kesalahan saat menghapus karyawan.");
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const confirmed = await alert.confirm({
            title: "Simpan Perubahan",
            message: `Apakah Anda yakin ingin menyimpan perubahan data karyawan ini?`,
            confirmText: "Ya, simpan",
            cancelText: "Batal",
            confirmClassName: "btn-primary",
        });
        if (!confirmed) return;

        setIsSubmitting(true);
        setValidationErrors({});

        const submitData = {
            ...formData,
            status_kepegawaian: formData.status_kepegawaian === "Lainnya"
                ? formData.status_kepegawaian_lainnya
                : formData.status_kepegawaian
        };

        const data = new FormData();
        Object.keys(submitData).forEach(key => {
            if (key === "status_kepegawaian_lainnya") return;
            if (submitData[key] !== null && submitData[key] !== "") {
                data.append(key, submitData[key]);
            }
        });
        if (foto) data.append("foto_karyawan", foto);

        try {
            await updateKaryawan(editingNip, data);
            alert.success("Data karyawan berhasil diperbarui.");
            fetchData();
            setTimeout(() => closeModal(), 500);
        } catch (error) {
            if (error.data && error.data.errors) {
                setValidationErrors(error.data.errors);
            }
            alert.error(error.message || "Terjadi kesalahan saat memperbarui data karyawan.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const getStatusVariant = (status) => {
        switch (status) {
            case "Tetap": return "success";
            case "Honorer": return "info";
            case "Kontrak": return "warning";
            case "Dipecat": return "danger";
            case "Pensiun": return "secondary";
            default: return "secondary";
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-500">Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    const columns = [
        {
            key: "row_number",
            label: "#",
            sortable: true,
            align: "center",
            render: (_, item, idx) => getRowNumber(idx)
        },
        {
            key: "nip_karyawan",
            label: "NIP",
            sortable: true,
            render: (val) => <span className="font-monospace text-secondary">{val}</span>
        },
        {
            key: "nama_karyawan",
            label: "Nama Karyawan",
            sortable: true,
            render: (val, item) => (
                <span 
                    role="button"
                    className="text-dark fw-bold hover:underline" 
                    onClick={() => openDetailModal(item)}
                    style={{ cursor: "pointer" }}
                >
                    {val || "-"}
                </span>
            )
        },
        {
            key: "gender_karyawan",
            label: "Gender",
            sortable: true,
            render: (val) => val === 'L' ? 'Laki-laki' : val === 'P' ? 'Perempuan' : '-'
        },
        {
            key: "jabatan_fungsional",
            label: "Jabatan",
            sortable: true,
            sortValue: (item) => item.jabatan_fungsional || "",
            render: (_, item) => {
                const structuralJabatans = [];
                if (item.jabatan_roles && Array.isArray(item.jabatan_roles)) {
                    item.jabatan_roles.forEach(role => {
                        if (role.deskripsi_jabatan && role.deskripsi_jabatan !== item.jabatan_fungsional) {
                            structuralJabatans.push(role.deskripsi_jabatan);
                        }
                    });
                }
                if (item.jabatan && Array.isArray(item.jabatan)) {
                    item.jabatan.forEach(jab => {
                        if (jab.deskripsi_jabatan && jab.deskripsi_jabatan !== item.jabatan_fungsional && !structuralJabatans.includes(jab.deskripsi_jabatan)) {
                            structuralJabatans.push(jab.deskripsi_jabatan);
                        }
                    });
                }
                
                return (
                    <div>
                        <div className="fw-semibold text-dark">{item.jabatan_fungsional || "-"}</div>
                        {structuralJabatans.length > 0 && (
                            <div className="d-flex flex-wrap gap-1 mt-1">
                                {structuralJabatans.map((jab, idx) => (
                                    <Badge key={idx} variant="info" className="small">
                                        {jab}
                                    </Badge>
                                ))}
                            </div>
                        )}
                    </div>
                );
            }
        },
        {
            key: "status_kepegawaian",
            label: "Status",
            sortable: true,
            render: (val) => <Badge variant={getStatusVariant(val)}>{val || '-'}</Badge>
        },
        {
            key: "email_karyawan",
            label: "Email",
            sortable: true,
            className: "adminlte-muted-cell",
            render: (val) => val || '-'
        },
        {
            key: "actions",
            label: "Aksi",
            sortable: false,
            align: "center",
            render: (_, item) => (
                <div onClick={(e) => e.stopPropagation()}>
                    <ActionMenu actions={[
                        { label: "Detail", onClick: () => openDetailModal(item), color: "var(--brand-primary-500)" },
                        ...(canExport ? [{ label: "Cetak PDF", onClick: () => handleCetakPdf(item.nip_karyawan), color: "var(--text-positive)" }] : []),
                        ...(canExportIdCard ? [{ label: "ID Card", onClick: () => handleCetakIdCard(item.nip_karyawan), color: "var(--text-positive)" }] : []),
                        ...(canUpdate ? [{ label: "Ubah", onClick: () => openEditModal(item), color: "var(--brand-secondary-500)" }] : []),
                        ...(canDelete ? [{ label: "Hapus", onClick: () => handleDelete(item.nip_karyawan), color: "var(--text-alert)" }] : [])
                    ]} />
                </div>
            )
        }
    ];

    return (
        <div style={{ padding: "0" }}>
            <DataTable
                columns={columns}
                data={sortedKaryawans}
                loading={isLoading}
                emptyText="Tidak ada data karyawan ditemukan."
                title="Data Karyawan"
                searchActions={
                    <SearchInput
                        placeholder="Cari NIP atau nama..."
                        value={filterInput}
                        onChange={(val) => {
                            setFilterInput(val);
                            if (val === "") {
                                setPage(1);
                                fetchData(1, perPage, "", status);
                            }
                        }}
                        onSearch={() => {
                            setPage(1);
                            fetchData(1, perPage, filterInput, status);
                        }}
                    />
                }
                headerActions={
                    <div className="d-flex flex-wrap align-items-center gap-2">
                        {canCreate && (
                            <ButtonAdd
                                label="Tambah Karyawan"
                                onClick={() => navigate("/karyawan/create")}
                            />
                        )}
                        <FormSelect
                            placeholder="Semua Status"
                            value={status}
                            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
                            options={statusKepegawaianOptions.map(o => ({ value: o, label: o }))}
                            wrapperClassName=""
                            style={{ width: '160px', height: '32px', fontSize: '13px', cursor: 'pointer' }}
                        />
                    </div>
                }
                meta={metaData}
                onPageChange={(newPage) => setPage(newPage)}
                onPageSizeChange={(newSize) => { setPerPage(newSize); setPage(1); }}
                onSort={handleSort}
                sort={{ key: sortConfig.key, dir: sortConfig.direction }}
            />

            {/* Detail Modal */}
            {detailItem && (
                <Modal
                    isOpen={isDetailOpen}
                    onClose={() => setIsDetailOpen(false)}
                    title="Detail Karyawan"
                    subtitle={`${detailItem.nama_karyawan || "-"} • ${detailItem.nip_karyawan || "-"}`}
                    maxWidth="1150px"
                    footer={
                        <>
                            <Button variant="outline" onClick={() => setIsDetailOpen(false)}>Tutup</Button>
                        </>
                    }
                >
                    <div style={{ display: "flex", gap: "24px", flexDirection: "row", flexWrap: "wrap", width: "100%" }}>
                        {/* Left Panel: Employee Details */}
                        <div style={{ flex: 1, minWidth: "300px" }}>
                            <div style={{ display: "flex", gap: "16px", marginBottom: "24px", flexWrap: "wrap", alignItems: "flex-start" }}>
                                {detailItem.link_foto_karyawan ? (
                                    <img src={`${STORAGE_URL.replace(/\/$/, "")}/${detailItem.link_foto_karyawan.replace(/^\//, "")}`} alt="Foto" style={{ width: "140px", height: "180px", borderRadius: "var(--radius-medium)", objectFit: "cover", border: "1px solid #E0E0E0", boxShadow: "var(--elevation-1)" }} />
                                ) : (
                                    <div style={{ width: "140px", height: "180px", backgroundColor: "#F8FAFC", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "var(--radius-medium)", border: "1px solid #E0E0E0" }}>
                                        <span style={{ fontSize: "40px", color: "#94A3B8" }}>ID</span>
                                    </div>
                                )}
                                <div style={{ flex: 1, minWidth: "200px" }}>
                                    <div style={{ marginBottom: "var(--space-2)" }}>
                                        <label className="text-caption text-low-em" style={{ display: "block", fontWeight: 600, textTransform: "uppercase" }}>NIP / NIK</label>
                                        <p style={{ margin: 0, fontWeight: 700, fontSize: "18px" }}>{detailItem.nip_karyawan} <span style={{ color: "var(--text-low-emphasis)", fontWeight: 400 }}>/</span> {detailItem.nik_karyawan}</p>
                                    </div>
                                    <div style={{ marginBottom: "var(--space-2)" }}>
                                        <label className="text-caption text-low-em" style={{ display: "block", fontWeight: 600, textTransform: "uppercase" }}>Nama Lengkap</label>
                                        <p style={{ margin: 0, fontWeight: 700, fontSize: "18px" }}>{detailItem.nama_karyawan}</p>
                                    </div>
                                    <div style={{ marginBottom: "var(--space-2)" }}>
                                        <label className="text-caption text-low-em" style={{ display: "block", fontWeight: 600, textTransform: "uppercase" }}>Nama & Gelar</label>
                                        <p style={{ margin: 0 }}>{detailItem.nama_lengkap_gelar || "-"}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="grid-responsive" style={{ marginBottom: "var(--space-4)" }}>
                                <div style={{ backgroundColor: "#F8FAFC", padding: "var(--space-2)", borderRadius: "var(--radius-medium)", border: "1px solid #E0E0E0" }}>
                                    <h5 style={{ fontSize: "14px", color: "var(--brand-primary-500)", marginBottom: "var(--space-2)", borderBottom: "1px solid #E0E0E0", paddingBottom: "4px" }}>Kepegawaian</h5>
                                    <div style={{ display: "grid", gridTemplateColumns: "100px 1fr", gap: "8px", fontSize: "14px" }}>
                                        <span className="text-low-em">Unit:</span>
                                        <span style={{ fontWeight: 600 }}>
                                            {/* {(() => {
                                                console.log(detailItem);
                                                const foundUnit = unitList.find(u => 
                                                    String(u.id_unit) === String(detailItem.id_unit) || 
                                                    String(u.id_unit) === String(detailItem.unit?.id_unit) ||
                                                    String(u.id_unit) === String(detailItem.unit)
                                                );
                                                return foundUnit ? foundUnit.nama_unit : (detailItem.unit?.nama_unit || detailItem.id_unit || "-");
                                            })()} */}
                                            {detailItem.unit.KODE_UNIT || "-"}
                                        </span>

                                        <span className="text-low-em">Status:</span>
                                        <span style={{ fontWeight: 600 }}>{detailItem.status_kepegawaian || "-"}</span>

                                        <span className="text-low-em">Golongan:</span>
                                        <span style={{ fontWeight: 600 }}>{detailItem.golongan_karyawan || "-"}</span>

                                        <span className="text-low-em">Jabatan:</span>
                                        <span style={{ fontWeight: 600 }}>{detailItem.jabatan_fungsional || "-"}</span>

                                        <span className="text-low-em">Tgl Masuk:</span>
                                        <span style={{ fontWeight: 600 }}>{detailItem.tgl_masuk ? new Date(detailItem.tgl_masuk).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "-"}</span>
                                    </div>
                                </div>
                                <div style={{ backgroundColor: "#F8FAFC", padding: "var(--space-2)", borderRadius: "var(--radius-medium)", border: "1px solid #E0E0E0" }}>
                                    <h5 style={{ fontSize: "14px", color: "var(--brand-primary-500)", marginBottom: "var(--space-2)", borderBottom: "1px solid #E0E0E0", paddingBottom: "4px" }}>Kontak & Pribadi</h5>
                                    <div style={{ display: "grid", gridTemplateColumns: "100px 1fr", gap: "8px", fontSize: "14px" }}>
                                        <span className="text-low-em">Gender:</span>
                                        <span style={{ fontWeight: 600 }}>{detailItem.gender_karyawan === "L" ? "Laki-laki" : detailItem.gender_karyawan === "P" ? "Perempuan" : "-"}</span>

                                        <span className="text-low-em">Email:</span>
                                        <span style={{ fontWeight: 600 }}>{detailItem.email_karyawan || "-"}</span>

                                        <span className="text-low-em">No. HP:</span>
                                        <span style={{ fontWeight: 600 }}>{detailItem.no_hp_karyawan || "-"}</span>

                                        <span className="text-low-em">Lahir:</span>
                                        <span style={{ fontWeight: 600 }}>{detailItem.tempat_lahir_karyawan || "-"}, {detailItem.tgl_lahir_karyawan ? new Date(detailItem.tgl_lahir_karyawan).toLocaleDateString("id-ID") : "-"}</span>

                                        <span className="text-low-em">Pendidikan:</span>
                                        <span style={{ fontWeight: 600 }}>{detailItem.pendidikan_terakhir_karyawan || "-"} ({detailItem.prodi_karyawan || "-"})</span>

                                        <span className="text-low-em">Alamat:</span>
                                        <span style={{ fontWeight: 600 }}>{detailItem.alamat_karyawan || "-"}</span>
                                    </div>
                                </div>
                            </div>

                            {/*<div style={{ backgroundColor: "#FDF2F2", padding: "var(--space-2)", borderRadius: "var(--radius-medium)", border: "1px solid #FEE2E2", marginBottom: "var(--space-4)" }}>*/}
                            {/*    <h5 style={{ fontSize: "14px", color: "#B91C1C", marginBottom: "var(--space-2)", borderBottom: "1px solid #FEE2E2", paddingBottom: "4px" }}>Alamat</h5>*/}
                            {/*    <p style={{ margin: 0, fontSize: "14px" }}>{detailItem.alamat_karyawan || "-"}</p>*/}
                            {/*</div>*/}
                        </div>

                        {/* Right Panel: ID Card Preview */}
                        <div style={{ width: "100%", maxWidth: "400px", borderLeft: "1px solid #E2E8F0", paddingLeft: "24px", display: "flex", flexDirection: "column" }}>
                            <h5 style={{ fontSize: "14px", color: "var(--brand-primary-500)", marginBottom: "var(--space-2)", borderBottom: "1px solid #E2E8F0", paddingBottom: "8px", fontWeight: 700 }}>ID Card Karyawan</h5>
                            {!showIdCard ? (
                                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyItems: "center", justifyContent: "center", padding: "48px 24px", border: "1px dashed #CBD5E1", borderRadius: "12px", backgroundColor: "#FFFFFF", minHeight: "300px", width: "100%" }}>
                                    <div style={{ fontSize: "48px", color: "#E2E8F0", marginBottom: "16px" }}>
                                        <i className="fas fa-id-card"></i>
                                    </div>
                                    <p className="text-body-regular" style={{ marginBottom: "20px", color: "var(--text-low-emphasis)", textAlign: "center" }}>Klik tombol di bawah untuk memuat pratinjau ID Card.</p>
                                    <Button
                                        onClick={() => setShowIdCard(true)}
                                    >
                                        Buka Pratinjau
                                    </Button>
                                </div>
                            ) : (
                                <div style={{ display: "flex", flexDirection: "column", height: "400px", width: "100%" }}>
                                    <DocumentViewer
                                        file={idCardPreview}
                                        loading={isLoadingIdCard}
                                        error={idCardError}
                                        height="100%"
                                        style={{ height: "100%", display: "flex", flexDirection: "column" }}
                                        onOpenNewTab={() => idCardPreview?.url && window.open(idCardPreview.url, "_blank")}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </Modal>
            )}

            {/* Edit Modal */}
            <Modal
                isOpen={isModalOpen}
                onClose={closeModal}
                title="Edit Data Karyawan"
                subtitle="Perbarui informasi profil dan kepegawaian"
                maxWidth="900px"
                footer={
                    <>
                        <Button type="button" variant="outline" onClick={closeModal}>Batal</Button>
                        <Button type="submit" form="editKaryawanForm" disabled={isSubmitting}>
                            {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
                        </Button>
                    </>
                }
            >
                <form id="editKaryawanForm" onSubmit={handleSubmit}>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "24px", marginBottom: "var(--space-4)" }}>
                        {/* Left Column: Personal Info */}
                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                            <h5 style={{ fontSize: "16px", color: "var(--brand-primary-500)", borderBottom: "1px solid #E0E0E0", paddingBottom: "8px", margin: "0 0 8px 0" }}>Informasi Pribadi</h5>

                            <FormInput 
                                label="NIK (16 Digit)" 
                                name="nik_karyawan" 
                                value={formData.nik_karyawan} 
                                onChange={handleChange} 
                                maxLength="16" 
                                placeholder="Masukkan 16 digit NIK" 
                                error={validationErrors.nik_karyawan} 
                            />

                            <FormInput 
                                label="Nama Lengkap" 
                                name="nama_karyawan" 
                                value={formData.nama_karyawan} 
                                onChange={handleChange} 
                                required 
                                placeholder="Nama sesuai KTP" 
                                error={validationErrors.nama_karyawan} 
                            />

                            <FormInput 
                                label="Nama & Gelar" 
                                name="nama_lengkap_gelar" 
                                value={formData.nama_lengkap_gelar} 
                                onChange={handleChange} 
                                placeholder="Contoh: Budi Santoso, S.Kom" 
                                error={validationErrors.nama_lengkap_gelar} 
                            />

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                                <FormSelect 
                                    label="Gender"
                                    name="gender_karyawan" 
                                    value={formData.gender_karyawan} 
                                    onChange={handleChange} 
                                    required
                                    options={[
                                        { value: "L", label: "Laki-laki" },
                                        { value: "P", label: "Perempuan" }
                                    ]}
                                    error={validationErrors.gender_karyawan}
                                />
                                <FormSelect 
                                    label="Sertifikat Pendidik"
                                    name="sertifikat_pendidik" 
                                    value={formData.sertifikat_pendidik} 
                                    onChange={handleChange}
                                    options={[
                                        { value: "Ya", label: "Ya" },
                                        { value: "Tidak", label: "Tidak" }
                                    ]}
                                    error={validationErrors.sertifikat_pendidik}
                                />
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                                <FormInput 
                                    label="Tempat Lahir" 
                                    name="tempat_lahir_karyawan" 
                                    value={formData.tempat_lahir_karyawan} 
                                    onChange={handleChange} 
                                    error={validationErrors.tempat_lahir_karyawan}
                                />
                                <FormInput 
                                    label="Tanggal Lahir" 
                                    type="date" 
                                    name="tgl_lahir_karyawan" 
                                    value={formData.tgl_lahir_karyawan} 
                                    onChange={handleChange} 
                                    error={validationErrors.tgl_lahir_karyawan}
                                />
                            </div>
                        </div>

                        {/* Right Column: Work Info */}
                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                            <h5 style={{ fontSize: "16px", color: "var(--brand-primary-500)", borderBottom: "1px solid #E0E0E0", paddingBottom: "8px", margin: "0 0 8px 0" }}>Kepegawaian & Kontak</h5>

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                                <FormInput 
                                    label="NIP" 
                                    value={formData.nip_karyawan} 
                                    disabled 
                                    style={{ backgroundColor: "#F1F5F9", cursor: "not-allowed" }} 
                                />
                                <FormInput 
                                    label="Tgl Masuk" 
                                    type="date" 
                                    name="tgl_masuk" 
                                    value={formData.tgl_masuk} 
                                    onChange={handleChange} 
                                    required 
                                    error={validationErrors.tgl_masuk}
                                />
                            </div>

                            <FormSelect 
                                label="Status Kepegawaian"
                                name="status_kepegawaian" 
                                value={formData.status_kepegawaian} 
                                onChange={handleChange} 
                                required
                                options={[
                                    ...statusKepegawaianOptions.map(option => ({ value: option, label: option })),
                                    { value: "Lainnya", label: "Lainnya" }
                                ]}
                                error={validationErrors.status_kepegawaian}
                            />
                            {formData.status_kepegawaian === "Lainnya" && (
                                <FormInput 
                                    name="status_kepegawaian_lainnya" 
                                    value={formData.status_kepegawaian_lainnya} 
                                    onChange={handleChange} 
                                    placeholder="Sebutkan status..." 
                                    required 
                                    error={validationErrors.status_kepegawaian_lainnya}
                                />
                            )}

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                                <FormSelect 
                                    label="Unit Kerja"
                                    name="id_unit" 
                                    value={formData.id_unit} 
                                    onChange={handleChange}
                                    options={unitList.map(u => ({ value: String(u.id_unit), label: u.nama_unit }))}
                                    error={validationErrors.id_unit}
                                />
                                <FormInput 
                                    label="Golongan" 
                                    name="golongan_karyawan" 
                                    value={formData.golongan_karyawan} 
                                    onChange={handleChange} 
                                    error={validationErrors.golongan_karyawan}
                                />
                            </div>

                            <FormSelect 
                                label="Jabatan Fungsional"
                                name="jabatan_fungsional" 
                                value={formData.jabatan_fungsional} 
                                onChange={handleChange}
                                options={jabatanList.map(j => ({ value: j.deskripsi_jabatan, label: j.deskripsi_jabatan }))}
                                error={validationErrors.jabatan_fungsional}
                            />

                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                                <FormInput 
                                    label="Email" 
                                    type="email" 
                                    name="email_karyawan" 
                                    value={formData.email_karyawan} 
                                    onChange={handleChange} 
                                    required 
                                    error={validationErrors.email_karyawan}
                                />
                                <FormInput 
                                    label="No. HP" 
                                    name="no_hp_karyawan" 
                                    value={formData.no_hp_karyawan} 
                                    onChange={handleChange} 
                                    required 
                                    maxLength="15" 
                                    error={validationErrors.no_hp_karyawan}
                                />
                            </div>
                        </div>
                    </div>

                    <FormTextarea 
                        label="Alamat Lengkap"
                        name="alamat_karyawan" 
                        value={formData.alamat_karyawan} 
                        onChange={handleChange} 
                        rows={2} 
                        error={validationErrors.alamat_karyawan}
                    />

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                        <FormInput 
                            label="Pendidikan Terakhir" 
                            name="pendidikan_terakhir_karyawan" 
                            value={formData.pendidikan_terakhir_karyawan} 
                            onChange={handleChange} 
                            error={validationErrors.pendidikan_terakhir_karyawan}
                        />
                        <FormInput 
                            label="Program Studi" 
                            name="prodi_karyawan" 
                            value={formData.prodi_karyawan} 
                            onChange={handleChange} 
                            error={validationErrors.prodi_karyawan}
                        />
                    </div>

                    <FormFileInput 
                        label="Ganti Foto Profil"
                        id="foto_karyawan"
                        accept=".jpg,.jpeg,.png" 
                        onChange={(e) => setFoto(e.target.files[0])} 
                        helperText="Format: JPG, PNG. Ukuran maks: 2MB"
                        error={validationErrors.foto_karyawan}
                    />
                </form>
            </Modal>
        </div>
    );
}

export default ManageKaryawan;
