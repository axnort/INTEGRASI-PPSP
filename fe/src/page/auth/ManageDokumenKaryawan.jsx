import { useState, useEffect, useMemo } from "react";
import ActionMenu from "../../components/ActionMenu.jsx";
import { getDokumenKaryawan, createDokumenKaryawan, deleteDokumenKaryawan, downloadDokumenKaryawan } from "../../api/dokumen-karyawan-api.js";
import { getKaryawan } from "../../api/karyawan-api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { Navigate } from "react-router";
import { useAlert } from "../../hooks/useAlert.js";
import DocumentViewer from "../../components/DocumentViewer.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Swal from "sweetalert2";

// Reusable Premium UI Components
import DataTable from "../../components/ui/DataTable.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import FormFileInput from "../../components/ui/FormFileInput.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import { ButtonAdd } from "../../components/ui/Buttons.jsx";
import Button from "../../components/ui/Button.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function ManageDokumenKaryawan() {
    const { user, loading } = useAuth();
    const alert = useAlert();

    const [dokumens, setDokumens] = useState([]);
    const [karyawans, setKaryawans] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    // Pagination & Search
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [meta, setMeta] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

    // Authorization flags
    const userMenus = user && Array.isArray(user.menus) ? user.menus.map(m => m.nama_menu) : [];
    const canCreate = userMenus.includes("dokumen_karyawan_create");
    const canDelete = userMenus.includes("dokumen_karyawan_delete");
    const canDownload = userMenus.includes("dokumen_karyawan_download");

    // Form state
    const [formData, setFormData] = useState({
        nip_karyawan: "",
        nama_dok_karyawan: ""
    });
    const [karyawanSearch, setKaryawanSearch] = useState("");
    const [showKaryawanDropdown, setShowKaryawanDropdown] = useState(false);
    const [fileUrl, setFileUrl] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDownloading, setIsDownloading] = useState({}); // Tracking loading state for download per item
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [detailItem, setDetailItem] = useState(null);
    const [previewFile, setPreviewFile] = useState(null);
    const [uploadPreview, setUploadPreview] = useState(null);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewError, setPreviewError] = useState("");

    useEffect(() => {
        if (user) {
            fetchData(page, perPage, filterInput, statusFilter);
        }
    }, [user, page, perPage, statusFilter]);

    useEffect(() => {
        const fetchKaryawan = async () => {
            try {
                const res = await getKaryawan(1, 1000, '', 'Tetap');
                let list = [];
                if (res && res.data) {
                    if (Array.isArray(res.data[0])) {
                        list = res.data[0];
                    } else if (res.data.data && Array.isArray(res.data.data)) {
                        list = res.data.data;
                    } else if (Array.isArray(res.data)) {
                        list = res.data;
                    }
                }
                setKaryawans(list);
            } catch {
                console.error("Gagal memuat list karyawan");
            }
        };
        fetchKaryawan();
    }, []);

    useEffect(() => {
        return () => {
            if (previewFile?.url) URL.revokeObjectURL(previewFile.url);
        };
    }, [previewFile]);

    const fetchData = async (targetPage = page, targetPerPage = perPage, targetFilter = filterInput, targetStatus = statusFilter) => {
        setIsLoading(true);
        try {
            const res = await getDokumenKaryawan(targetPage, targetPerPage, targetFilter, targetStatus);

            let list = [];
            let metaData = null;

            if (res && res.data) {
                if (res.data.items) {
                    list = res.data.items;
                    metaData = res.data.pagination;
                } else if (Array.isArray(res.data[0])) {
                    list = res.data[0];
                    metaData = res.data[1] || null;
                } else if (res.data.data && Array.isArray(res.data.data)) {
                    list = res.data.data;
                } else if (Array.isArray(res.data)) {
                    list = res.data;
                }
            } else if (Array.isArray(res)) {
                list = res;
            }

            setDokumens(list);

            let metaObj = null;
            if (metaData) {
                metaObj = metaData;
            } else if (res && res.data && res.data.meta) {
                metaObj = res.data.meta;
            } else if (res && res.meta) {
                metaObj = res.meta;
            }

            if (metaObj) {
                setMeta({
                    current_page: metaObj.currentPage || metaObj.current_page || page,
                    per_page: metaObj.perPage || metaObj.per_page || perPage,
                    last_page: metaObj.lastPage || metaObj.last_page || 1,
                    total: metaObj.total || 0
                });
            } else {
                setMeta(null);
            }

        } catch {
            setErrorMsg("Gagal memuat data dokumen.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleSort = (key, direction) => {
        setSortConfig({ key, direction });
    };

    const getSortValue = (item, key) => {
        const valueMap = {
            row_number: dokumens.indexOf(item),
            id_dok_karyawan: item.id_dok_karyawan || item.id_dokumen_karyawan,
            karyawan_name: item.karyawan ? item.karyawan.nama_karyawan : item.nip_karyawan,
            nama_dok_karyawan: item.nama_dok_karyawan,
            status_dok_karyawan: item.status_dok_karyawan,
        };
        return valueMap[key] ?? "";
    };

    const sortedDokumens = useMemo(() => {
        if (!sortConfig.key) return dokumens;
        return [...dokumens].sort((a, b) => {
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
    }, [dokumens, sortConfig]);

    const getRowNumber = (idx) => {
        const currentPage = meta?.currentPage || meta?.current_page || page;
        const rowsPerPage = meta?.perPage || meta?.per_page || perPage;
        return ((currentPage - 1) * rowsPerPage) + idx + 1;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (validationErrors[name]) {
            const errors = { ...validationErrors };
            delete errors[name];
            setValidationErrors(errors);
        }
    };

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            const file = e.target.files[0];
            setFileUrl(file);

            if (uploadPreview?.url) URL.revokeObjectURL(uploadPreview.url);

            const objectUrl = URL.createObjectURL(file);
            setUploadPreview({
                url: objectUrl,
                type: file.type,
                name: file.name
            });
        } else {
            setFileUrl(null);
            if (uploadPreview?.url) URL.revokeObjectURL(uploadPreview.url);
            setUploadPreview(null);
        }
    };

    const handleCreateNew = () => {
        setFormData({
            nip_karyawan: "",
            nama_dok_karyawan: ""
        });
        setKaryawanSearch("");
        setShowKaryawanDropdown(false);
        setFileUrl(null);
        if (uploadPreview?.url) URL.revokeObjectURL(uploadPreview.url);
        setUploadPreview(null);
        setValidationErrors({});
        setErrorMsg("");
        setSuccessMsg("");
        setIsModalOpen(true);
    };

    const handleCancelEdit = () => {
        setFormData({ nip_karyawan: "", nama_dok_karyawan: "" });
        setKaryawanSearch("");
        setShowKaryawanDropdown(false);
        setFileUrl(null);
        if (uploadPreview?.url) URL.revokeObjectURL(uploadPreview.url);
        setUploadPreview(null);
        setValidationErrors({});
        setErrorMsg("");
        setIsModalOpen(false);
    };

    const handleDelete = async (id) => {
        const confirmed = await alert.confirm({
            title: "Hapus Dokumen",
            message: "Apakah Anda yakin ingin menghapus dokumen ini?",
            confirmText: "Ya, hapus",
            confirmClassName: "btn-primary",
        });
        if (!confirmed) return;

        try {
            await deleteDokumenKaryawan(id);
            alert.success("Dokumen berhasil dihapus.");
            fetchData();
            if (detailItem && getDocumentId(detailItem) === id) {
                closeDetail();
            }
        } catch (err) {
            const message = err.message || "Gagal menghapus dokumen.";
            setErrorMsg(message);
            alert.error(message);
        }
    };

    const handleDownload = async (item) => {
        const idKey = item.id_dok_karyawan || item.id_dokumen_karyawan;
        setIsDownloading(prev => ({ ...prev, [idKey]: true }));

        Swal.fire({
            title: 'Mengunduh Dokumen...',
            text: 'Mohon tunggu, sedang menyiapkan file untuk diunduh.',
            allowOutsideClick: false,
            allowEscapeKey: false,
            didOpen: () => Swal.showLoading(),
        });

        try {
            let ext = "pdf";
            if (item.link_dok_karyawan) {
                const parts = item.link_dok_karyawan.split('.');
                if (parts.length > 1) {
                    ext = parts[parts.length - 1];
                }
            }
            let baseName = item.nama_dok_karyawan || `dokumen_${idKey}`;
            baseName = baseName.replace(/\.[^/.]+$/, "");
            const filename = `${baseName}.${ext}`;

            await downloadDokumenKaryawan(idKey, filename);

            Swal.fire({
                icon: 'success',
                title: 'Berhasil',
                text: 'Dokumen berhasil diunduh.',
                timer: 2000,
                timerProgressBar: true,
                showConfirmButton: false,
            });
        } catch (err) {
            Swal.fire({
                icon: 'error',
                title: 'Gagal',
                text: err.message || 'Terjadi kesalahan saat mengunduh dokumen.',
                confirmButtonColor: '#265F9C',
                customClass: { confirmButton: 'btn btn-primary' },
                buttonsStyling: false,
            });
        } finally {
            setIsDownloading(prev => ({ ...prev, [idKey]: false }));
        }
    };

    const getDocumentId = (item) => item?.id_dok_karyawan || item?.id_dokumen_karyawan;

    const getDocumentFilename = (item) => {
        const idKey = getDocumentId(item);
        let ext = "pdf";
        if (item?.link_dok_karyawan) {
            const parts = item.link_dok_karyawan.split(".");
            if (parts.length > 1) ext = parts[parts.length - 1];
        }

        let baseName = item?.nama_dok_karyawan || `dokumen_${idKey || "karyawan"}`;
        baseName = baseName.replace(/\.[^/.]+$/, "");
        return `${baseName}.${ext}`;
    };

    const getStatusVariant = (status) => {
        const normalized = String(status || "").trim().toLowerCase();
        if (normalized === "valid") return "success";
        if (normalized === "invalid") return "danger";
        return "secondary";
    };

    const closeDetail = () => {
        if (previewFile?.url) URL.revokeObjectURL(previewFile.url);
        setDetailItem(null);
        setPreviewFile(null);
        setPreviewError("");
        setPreviewLoading(false);
    };

    const openDetail = (item) => {
        setDetailItem(item);
        setPreviewError("");
        if (previewFile?.url) URL.revokeObjectURL(previewFile.url);
        setPreviewFile(null);
        setPreviewLoading(false);
    };

    const loadPreview = async () => {
        const idKey = getDocumentId(detailItem);
        if (!idKey) return;

        setPreviewError("");
        setPreviewLoading(true);
        if (previewFile?.url) URL.revokeObjectURL(previewFile.url);
        setPreviewFile(null);

        try {
            const response = await fetch(`${API_URL}/dokumen/karyawan/download/${idKey}`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`,
                    Accept: "*/*",
                },
            });

            if (!response.ok) {
                const contentType = response.headers.get("content-type") || "";
                if (contentType.includes("application/json")) {
                    const errorData = await response.json();
                    throw new Error(errorData.message || "Gagal memuat pratinjau dokumen.");
                }
                throw new Error("Gagal memuat pratinjau dokumen.");
            }

            const blob = await response.blob();
            const objectUrl = URL.createObjectURL(blob);
            setPreviewFile({
                url: objectUrl,
                type: blob.type,
                name: getDocumentFilename(detailItem),
            });
        } catch (err) {
            setPreviewError(err.message || "Gagal memuat pratinjau dokumen.");
        } finally {
            setPreviewLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!formData.nip_karyawan) {
            alert.error("Silakan pilih karyawan terlebih dahulu.");
            return;
        }

        setIsSubmitting(true);
        setErrorMsg("");
        setSuccessMsg("");
        setValidationErrors({});

        const formDataPayload = new FormData();
        formDataPayload.append('nip_karyawan', formData.nip_karyawan);
        formDataPayload.append('nama_dok_karyawan', formData.nama_dok_karyawan);
        if (fileUrl) {
            formDataPayload.append('file_dok_karyawan', fileUrl);
        }

        try {
            await createDokumenKaryawan(formDataPayload);
            setSuccessMsg("Dokumen baru berhasil diunggah.");
            alert.success("Dokumen baru berhasil diunggah.");
            handleCancelEdit();
            fetchData();
        } catch (error) {
            if (error.data && error.data.errors) {
                setValidationErrors(error.data.errors);
            }
            setErrorMsg(error.message || "Terjadi kesalahan sistem.");
            if (!(error.data && error.data.errors)) {
                alert.error(error.message || "Terjadi kesalahan sistem.");
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <div>Memuat...</div>;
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
            key: "id_dok_karyawan",
            label: "ID",
            sortable: true,
            render: (val) => <code className="adminlte-code">{val}</code>
        },
        {
            key: "karyawan_name",
            label: "Karyawan",
            sortable: true,
            render: (_, item) => (
                <div 
                    role="button"
                    className="hover:underline" 
                    onClick={() => openDetail(item)}
                    style={{ cursor: "pointer" }}
                >
                    <strong>{item.karyawan ? item.karyawan.nama_karyawan : item.nip_karyawan}</strong>
                    {item.karyawan && <div className="text-caption text-low-em">{item.nip_karyawan}</div>}
                </div>
            )
        },
        {
            key: "nama_dok_karyawan",
            label: "Nama Dokumen",
            sortable: true,
            render: (val) => val || '-'
        },
        {
            key: "status_dok_karyawan",
            label: "Status",
            sortable: true,
            render: (val) => (
                <Badge variant={getStatusVariant(val)}>
                    {val ? String(val).toUpperCase() : "-"}
                </Badge>
            )
        },
        {
            key: "actions",
            label: "Aksi",
            sortable: false,
            align: "center",
            render: (_, item) => {
                const idKey = getDocumentId(item);
                const isValidDocument = String(item.status_dok_karyawan || "").trim().toLowerCase() === "valid";
                const rowActions = [
                    { label: "Detail", onClick: () => openDetail(item), color: "var(--brand-primary-500)" },
                    ...(canDownload && isValidDocument ? [{ label: isDownloading[idKey] ? "Mengunduh..." : "Download", onClick: () => handleDownload(item), color: "var(--text-positive)" }] : []),
                    ...(canDelete && isValidDocument ? [{ label: "Hapus", onClick: () => handleDelete(idKey), color: "var(--text-alert)" }] : [])
                ];
                return (
                    <div onClick={(e) => e.stopPropagation()}>
                        <ActionMenu actions={rowActions} />
                    </div>
                );
            }
        }
    ];

    return (
        <div style={{ padding: "0" }}>
            {successMsg && !isModalOpen && (
                <div style={{ color: "var(--success)", padding: "12px 16px", border: "1px solid var(--success)", backgroundColor: "#E8F5E9", marginBottom: "var(--space-3)", borderRadius: "var(--radius-medium)", boxShadow: "var(--elevation-1)" }} className="text-body-small">
                    {successMsg}
                </div>
            )}
            {errorMsg && !isModalOpen && (
                <div style={{ color: "var(--error)", padding: "12px 16px", border: "1px solid var(--error)", backgroundColor: "#FCE8E8", marginBottom: "var(--space-3)", borderRadius: "var(--radius-medium)", boxShadow: "var(--elevation-1)" }} className="text-body-small">
                    {errorMsg}
                </div>
            )}

            <DataTable
                columns={columns}
                data={sortedDokumens}
                loading={isLoading}
                emptyText="Tidak ada data dokumen karyawan ditemukan."
                title="Kelola Dokumen Karyawan"
                searchActions={
                    <SearchInput
                        placeholder="Cari nama dokumen..."
                        value={filterInput}
                        onChange={(val) => {
                            setFilterInput(val);
                            if (val === "") {
                                setPage(1);
                                fetchData(1, perPage, "", statusFilter);
                            }
                        }}
                        onSearch={() => {
                            setPage(1);
                            fetchData(1, perPage, filterInput, statusFilter);
                        }}
                    />
                }
                headerActions={
                    <div className="d-flex flex-wrap align-items-center gap-2">
                        {canCreate && (
                            <ButtonAdd
                                label="Unggah Dokumen"
                                onClick={handleCreateNew}
                            />
                        )}
                        <FormSelect
                            placeholder="Semua Status"
                            value={statusFilter}
                            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                            options={[
                                { value: "valid", label: "Valid" },
                                { value: "invalid", label: "Invalid" }
                            ]}
                            wrapperClassName=""
                            style={{ width: '160px', height: '32px', fontSize: '13px', cursor: 'pointer' }}
                        />
                    </div>
                }
                meta={meta}
                onPageChange={(newPage) => setPage(newPage)}
                onPageSizeChange={(newSize) => { setPerPage(newSize); setPage(1); }}
                onSort={handleSort}
                sort={{ key: sortConfig.key, dir: sortConfig.direction }}
            />

            {/* Modal Overlay for Upload */}
            <Modal
                isOpen={isModalOpen}
                onClose={handleCancelEdit}
                title="Unggah Dokumen Karyawan"
                subtitle="Pilih karyawan, masukkan nama dokumen, lalu unggah file bukti."
                maxWidth="1150px"
                footer={
                    <>
                        <Button type="button" variant="outline" onClick={handleCancelEdit}>
                            Batal
                        </Button>
                        <Button type="submit" form="uploadForm" disabled={isSubmitting}>
                            {isSubmitting ? "Mengunggah..." : "Unggah Dokumen"}
                        </Button>
                    </>
                }
            >
                <div style={{ display: "flex", gap: "24px", minHeight: "400px" }} className="flex-col lg:flex-row">
                    {/* Left Panel: Form */}
                    <div style={{ flex: 1 }}>
                        <form id="uploadForm" onSubmit={handleSubmit}>
                            <div style={{ marginBottom: "16px", position: "relative" }}>
                                <FormInput
                                    label="Karyawan (NIP)"
                                    type="text"
                                    placeholder="Ketik NIP atau Nama Karyawan..."
                                    value={karyawanSearch}
                                    onChange={(e) => {
                                        setKaryawanSearch(e.target.value);
                                        setShowKaryawanDropdown(true);
                                        if (e.target.value === "") {
                                            setFormData(prev => ({ ...prev, nip_karyawan: "" }));
                                        }
                                    }}
                                    onFocus={() => setShowKaryawanDropdown(true)}
                                    onBlur={() => {
                                        setTimeout(() => setShowKaryawanDropdown(false), 200);
                                    }}
                                    required
                                    error={validationErrors.nip_karyawan}
                                />
                                {showKaryawanDropdown && (
                                    <ul style={{
                                        position: "absolute",
                                        top: "100%",
                                        left: 0,
                                        right: 0,
                                        maxHeight: "200px",
                                        overflowY: "auto",
                                        backgroundColor: "#FFFFFF",
                                        border: "1px solid #E2E8F0",
                                        borderRadius: "8px",
                                        zIndex: 100,
                                        listStyle: "none",
                                        padding: 0,
                                        margin: "4px 0 0 0",
                                        boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)"
                                    }}>
                                        {karyawans.filter(k =>
                                            k.nip_karyawan.toLowerCase().includes(karyawanSearch.toLowerCase()) ||
                                            (k.nama_karyawan && k.nama_karyawan.toLowerCase().includes(karyawanSearch.toLowerCase()))
                                        ).length === 0 ? (
                                            <li style={{ padding: "8px 12px", color: "var(--text-low-emphasis)", fontSize: "14px" }}>
                                                Karyawan tidak ditemukan
                                            </li>
                                        ) : (
                                            karyawans.filter(k =>
                                                k.nip_karyawan.toLowerCase().includes(karyawanSearch.toLowerCase()) ||
                                                (k.nama_karyawan && k.nama_karyawan.toLowerCase().includes(karyawanSearch.toLowerCase()))
                                            ).map(k => (
                                                <li
                                                    key={k.nip_karyawan}
                                                    style={{ padding: "8px 12px", cursor: "pointer", borderBottom: "1px solid #F1F5F9", fontSize: "14px", backgroundColor: formData.nip_karyawan === k.nip_karyawan ? "#F8FAFC" : "#FFFFFF" }}
                                                    onMouseDown={(e) => e.preventDefault()}
                                                    onClick={() => {
                                                        setFormData(prev => ({ ...prev, nip_karyawan: k.nip_karyawan }));
                                                        setKaryawanSearch(`${k.nip_karyawan} - ${k.nama_karyawan}`);
                                                        setShowKaryawanDropdown(false);
                                                    }}
                                                >
                                                    <strong>{k.nip_karyawan}</strong> - {k.nama_karyawan}
                                                </li>
                                            ))
                                        )}
                                    </ul>
                                )}
                            </div>

                            <FormInput
                                label="Nama Dokumen"
                                type="text"
                                name="nama_dok_karyawan"
                                value={formData.nama_dok_karyawan}
                                onChange={handleChange}
                                required
                                maxLength="100"
                                placeholder="Contoh: SK Pengangkatan, Ijazah S1"
                                error={validationErrors.nama_dok_karyawan}
                            />

                            <FormFileInput
                                label="File Dokumen (Maks. 1MB)"
                                id="file_dok_karyawan"
                                onChange={handleFileChange}
                                required
                                accept=".jpg,.jpeg,.png,.pdf,.docx"
                                helperText="Format file: JPG, PNG, PDF, DOCX"
                                error={validationErrors.file_dok_karyawan}
                            />
                        </form>
                    </div>

                    {/* Right Panel: Preview */}
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: "300px" }} className="w-full border-t lg:border-t-0 lg:border-l border-slate-200 bg-slate-50/50 p-4 rounded-lg">
                        <h5 style={{ fontSize: "14px", color: "var(--brand-primary-500)", marginBottom: "var(--space-2)", borderBottom: "1px solid #E2E8F0", paddingBottom: "8px", fontWeight: 700 }}>Pratinjau File</h5>
                        {!uploadPreview ? (
                            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "48px 24px", border: "1px dashed #CBD5E1", borderRadius: "12px", backgroundColor: "#FFFFFF", minHeight: "250px" }}>
                                <div style={{ fontSize: "48px", color: "#E2E8F0", marginBottom: "16px" }}>
                                    <i className="fas fa-file-upload"></i>
                                </div>
                                <p className="text-body-regular" style={{ marginBottom: "0", color: "var(--text-low-emphasis)", textAlign: "center" }}>Tidak ada file untuk dipratinjau.</p>
                            </div>
                        ) : (
                            <div style={{ flex: 1, display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
                                <DocumentViewer
                                    file={uploadPreview}
                                    height="300px"
                                    style={{ height: "300px", flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}
                                    onOpenNewTab={() => uploadPreview?.url && window.open(uploadPreview.url, "_blank")}
                                    hideActions={true}
                                />
                            </div>
                        )}
                    </div>
                </div>
            </Modal>

            {/* Modal Detail Dokumen */}
            <Modal
                isOpen={!!detailItem}
                onClose={closeDetail}
                title="Detail Dokumen Karyawan"
                maxWidth="1150px"
                footer={
                    <>
                        {canDownload && String(detailItem?.status_dok_karyawan || "").trim().toLowerCase() === "valid" && (
                            <Button onClick={() => handleDownload(detailItem)} variant="primary">
                                {isDownloading[getDocumentId(detailItem)] ? "Mengunduh..." : "Download"}
                            </Button>
                        )}
                        {canDelete && String(detailItem?.status_dok_karyawan || "").trim().toLowerCase() === "valid" && (
                            <Button onClick={() => handleDelete(getDocumentId(detailItem))} variant="danger">
                                Hapus
                            </Button>
                        )}
                        <Button onClick={closeDetail} variant="outline">
                            Tutup
                        </Button>
                    </>
                }
            >
                {detailItem && (
                    <div style={{ display: "flex", gap: "24px", minHeight: "400px" }} className="flex-col lg:flex-row">
                        {/* Left Side: Info */}
                        <div style={{ width: "350px", display: "flex", flexDirection: "column" }} className="w-full">
                            <h4 style={{ marginTop: 0, marginBottom: "18px", color: "var(--brand-primary-500)", borderBottom: "2px solid var(--brand-primary-500)", paddingBottom: "4px", display: "inline-block" }}>
                                Informasi Dokumen
                            </h4>
                            <div style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: "12px 16px", fontSize: "14px" }}>
                                <span className="text-low-em">ID Dokumen:</span>
                                <span style={{ fontWeight: 600 }}><code className="adminlte-code">{getDocumentId(detailItem) || "-"}</code></span>
                                
                                <span className="text-low-em">Nama Karyawan:</span>
                                <span style={{ fontWeight: 600 }}>{detailItem.karyawan?.nama_karyawan || "-"}</span>
                                
                                <span className="text-low-em">NIP Karyawan:</span>
                                <span style={{ fontWeight: 600 }}>{detailItem.nip_karyawan || "-"}</span>
                                
                                <span className="text-low-em">Nama Dokumen:</span>
                                <span style={{ fontWeight: 600 }}>{detailItem.nama_dok_karyawan || "-"}</span>
                                
                                <span className="text-low-em">Status:</span>
                                <span>
                                    <Badge variant={getStatusVariant(detailItem.status_dok_karyawan)}>
                                        {detailItem.status_dok_karyawan ? String(detailItem.status_dok_karyawan).toUpperCase() : "-"}
                                    </Badge>
                                </span>
                            </div>
                        </div>

                        {/* Right Side: Preview */}
                        <div style={{ flex: 1, backgroundColor: "#F8FAFC", display: "flex", flexDirection: "column", minHeight: "350px", borderLeft: "1px solid #E2E8F0", paddingLeft: "24px" }} className="w-full border-t lg:border-t-0 border-slate-200 pt-4 lg:pt-0">
                            {!previewFile && !previewLoading && !previewError ? (
                                <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "48px 24px", textAlign: "center" }}>
                                    <div style={{ fontSize: "48px", color: "#CBD5E1", marginBottom: "16px" }}>
                                        <i className="fas fa-file-pdf"></i>
                                    </div>
                                    <p className="text-body-regular" style={{ margin: "0 0 20px 0", color: "var(--text-low-emphasis)" }}>
                                        Klik tombol di bawah untuk memuat pratinjau dokumen dari server secara aman.
                                    </p>
                                    <Button onClick={loadPreview} variant="primary" style={{ padding: "10px 32px", fontSize: "14px", fontWeight: 600 }}>
                                        Buka Pratinjau
                                    </Button>
                                </div>
                            ) : (
                                <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                                    <DocumentViewer
                                        file={previewFile}
                                        loading={previewLoading}
                                        error={previewError}
                                        height="350px"
                                        style={{ height: "350px", flex: 1, margin: 0, border: "none", borderRadius: 0 }}
                                        onOpenNewTab={() => previewFile?.url && window.open(previewFile.url, "_blank", "noopener,noreferrer")}
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}

export default ManageDokumenKaryawan;
