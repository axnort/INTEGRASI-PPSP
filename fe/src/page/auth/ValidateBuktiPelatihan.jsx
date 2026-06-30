import { useEffect, useState } from "react";
import ActionMenu from "../../components/ActionMenu.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import { getKaryawan } from "../../api/karyawan-api.js";
import DocumentViewer from "../../components/DocumentViewer.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Badge from "../../components/ui/Badge.jsx";
import FormTextarea from "../../components/ui/FormTextarea.jsx";
import Button from "../../components/ui/Button.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";


// legacy parser kept for backward compatibility (not used when API returns explicit fields)
function parseKeterangan(keterangan) {
    try {
        if (keterangan && keterangan.startsWith("{")) {
            return JSON.parse(keterangan);
        }
    } catch {
        // ignore invalid JSON and fall back to plain text
    }

    return {
        tgl_awal: null,
        tgl_selesai: null,
        catatan: keterangan || "",
    };
}

function formatDate(dateString) {
    if (!dateString) return "-";

    const date = new Date(dateString);
    return date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

function getStatusUI(status) {
    switch (status) {
        case "Divalidasi":
            return { label: "Disetujui", bg: "#E8F5E9", color: "var(--success)" };
        case "Ditolak":
            return { label: "Ditolak", bg: "#FCE8E8", color: "var(--error)" };
        case "Menunggu":
        default:
            return { label: status, bg: "#FEF3C7", color: "#D97706" };
    }
}

function getStatusCardCopy(status) {
    switch (status) {
        case "Divalidasi":
            return {
                title: "Status Pengajuan",
                description: "Bukti ini sudah divalidasi dan tidak dapat diproses ulang.",
                border: "1px solid #A7E0B3",
            };
        case "Ditolak":
            return {
                title: "Status Pengajuan",
                description: "Bukti ini sudah ditolak. Tinjau kembali catatan operator jika pemohon perlu mengajukan ulang.",
                border: "1px solid #F3B5B5",
            };
        case "Menunggu":
        default:
            return {
                title: "Status Pengajuan",
                description: "Bukti ini masih menunggu keputusan validasi dari operator.",
                border: "1px solid #FCD34D",
            };
    }
}

export default function ValidateBuktiPelatihan() {
    const alert = useAlert();
    const [allData, setAllData] = useState([]);
    const [items, setItems] = useState([]);
    const [karyawanMap, setKaryawanMap] = useState({});
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState("");
    const [filterInput, setFilterInput] = useState("");
    const [appliedFilter, setAppliedFilter] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);
    const [perPage, setPerPage] = useState(10);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

    const [detailItem, setDetailItem] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailError, setDetailError] = useState("");
    const [catatanValidator, setCatatanValidator] = useState("");
    const [reviewLoading, setReviewLoading] = useState(false);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewFile, setPreviewFile] = useState(null);
    const [previewError, setPreviewError] = useState("");
    const [closingLoading, setClosingLoading] = useState(false);
    const [validationItem, setValidationItem] = useState(null);
    const [showValidationModal, setShowValidationModal] = useState(false);
    const loadItems = async (search = "") => {
        setLoading(true);
        setErrorMsg("");

        try {
            const token = localStorage.getItem("token");
            const urlPel = new URL(`${API_URL}/bukti-pelatihan`);
            const urlPres = new URL(`${API_URL}/bukti-prestasi`);
            if (search) {
                urlPel.searchParams.set("filter", search);
                urlPres.searchParams.set("filter", search);
            }

            const [respPel, respPres] = await Promise.all([
                fetch(urlPel, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } }),
                fetch(urlPres, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } }),
            ]);

            const [dataPel, dataPres] = await Promise.all([respPel.json(), respPres.json()]);

            if ((!respPel.ok || !dataPel.status) && (!respPres.ok || !dataPres.status)) {
                throw new Error((dataPel.message || dataPres.message) || "Gagal mengambil data bukti pelatihan/prestasi.");
            }

            const extractList = (payload) => {
                const [listPayload] = payload.data || [];
                return (listPayload && listPayload.data) ? listPayload.data : (listPayload || []);
            };

            const rawPel = respPel.ok && dataPel.status ? extractList(dataPel) : [];
            const rawPres = respPres.ok && dataPres.status ? extractList(dataPres) : [];

            const normalized = [
                ...rawPel.map(i => ({
                    id: i.id_prestasi_pelatihan || i.id,
                    base: 'bukti-pelatihan',
                    jenis_prestasi_pelatihan: i.jenis_prestasi_pelatihan,
                    nama_prestasi_pelatihan: i.nama_prestasi_pelatihan,
                    nip_karyawan: i.nip_karyawan,
                    status_prestasi_pelatihan: i.status_prestasi_pelatihan,
                    tgl_prestasi_pelatihan: i.tgl_prestasi_pelatihan,
                })),
                ...rawPres.map(i => ({
                    id: i.id_prestasi_pelatihan || i.id,
                    base: 'bukti-prestasi',
                    jenis_prestasi_pelatihan: i.jenis_prestasi_pelatihan,
                    nama_prestasi_pelatihan: i.nama_prestasi_pelatihan,
                    nip_karyawan: i.nip_karyawan,
                    status_prestasi_pelatihan: i.status_prestasi_pelatihan,
                    tgl_prestasi_pelatihan: i.tgl_prestasi_pelatihan,
                })),
            ];

            setAllData(normalized);
            setCurrentPage(1);
        } catch (error) {
            setErrorMsg(error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadItems(appliedFilter);
    }, [appliedFilter]);

    useEffect(() => {
        let filteredList = [...allData];

        // client-side sorting
        filteredList.sort((a, b) => {
            if (!sortConfig.key) return 0;
            const key = sortConfig.key;
            const dir = sortConfig.direction === "asc" ? 1 : -1;
            
            let aVal = a[key] || "";
            let bVal = b[key] || "";
            
            if (key === 'nama_karyawan') {
                aVal = karyawanMap[a.nip_karyawan] || "";
                bVal = karyawanMap[b.nip_karyawan] || "";
            }
            
            if (typeof aVal === "string") aVal = aVal.toLowerCase();
            if (typeof bVal === "string") bVal = bVal.toLowerCase();

            if (aVal < bVal) return -1 * dir;
            if (aVal > bVal) return 1 * dir;
            return 0;
        });

        // client-side pagination
        const total = filteredList.length;
        const start = (currentPage - 1) * perPage;
        const paged = filteredList.slice(start, start + perPage);

        setItems(paged);
        setTotalPages(Math.max(1, Math.ceil(total / perPage)));
        setTotalItems(total);
    }, [allData, currentPage, sortConfig, perPage, karyawanMap]);

    useEffect(() => {
        const loadKaryawanMap = async () => {
            try {
                const response = await getKaryawan(1, 1000, "", "");
                let list = [];

                if (response?.data) {
                    if (Array.isArray(response.data[0])) {
                        list = response.data[0];
                    } else if (response.data.data && Array.isArray(response.data.data)) {
                        list = response.data.data;
                    } else if (Array.isArray(response.data)) {
                        list = response.data;
                    }
                } else if (Array.isArray(response)) {
                    list = response;
                }

                const nextMap = list.reduce((acc, item) => {
                    if (item?.nip_karyawan && item?.nama_karyawan) {
                        acc[item.nip_karyawan] = item.nama_karyawan;
                    }
                    return acc;
                }, {});

                setKaryawanMap(nextMap);
            } catch {
                setKaryawanMap({});
            }
        };

        loadKaryawanMap();
    }, []);

    const handleSearchSubmit = (event) => {
        event.preventDefault();
        setCurrentPage(1);
        setAppliedFilter(filterInput.trim());
    };

    const openDetail = async (item) => {
        setDetailLoading(true);
        setDetailError("");
        setDetailItem(null);
        if (previewFile?.url) URL.revokeObjectURL(previewFile.url);
        setPreviewFile(null);
        setPreviewError("");
        setCatatanValidator("");

        try {
            const token = localStorage.getItem("token");
            const base = item.base || 'bukti-pelatihan';
            const response = await fetch(`${API_URL}/${base}/${item.id}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                },
            });

            const data = await response.json();
            if (!response.ok || !data.status) {
                throw new Error(data.message || "Gagal mengambil detail bukti pelatihan/prestasi.");
            }

            setDetailItem(data.data);
            setCatatanValidator(data.data.catatan_validator || "");
        } catch (error) {
            setDetailError(error.message);
        } finally {
            setDetailLoading(false);
        }
    };

    const closeDetail = () => {
        if (previewFile?.url) URL.revokeObjectURL(previewFile.url);
        setDetailItem(null);
        setDetailError("");
        setCatatanValidator("");
        setPreviewFile(null);
        setPreviewError("");
    };

    const openValidation = async (item) => {
        setDetailLoading(true);
        setCatatanValidator("");
        setValidationItem(null);
        try {
            const token = localStorage.getItem("token");
            const base = item.base || 'bukti-pelatihan';
            const response = await fetch(`${API_URL}/${base}/${item.id}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                },
            });
            const data = await response.json();
            if (!response.ok || !data.status) {
                throw new Error(data.message || "Gagal mengambil detail bukti.");
            }
            setValidationItem(data.data);
            setCatatanValidator(data.data.catatan_validator || "");
            setShowValidationModal(true);
        } catch (error) {
            alert.error(error.message);
        } finally {
            setDetailLoading(false);
        }
    };

    const closeValidation = () => {
        setValidationItem(null);
        setShowValidationModal(false);
        setCatatanValidator("");
    };

    const requestCloseDetail = async () => {
        if (reviewLoading || closingLoading) return;
        closeDetail();
    };

    const togglePreview = async () => {
        if (!detailItem) return;

        // If preview is already open, close it
        if (previewFile) {
            if (previewFile.url) URL.revokeObjectURL(previewFile.url);
            setPreviewFile(null);
            setPreviewError("");
            return;
        }

        const alertId = alert.info("Mengunduh berkas bukti... Harap tunggu.", { duration: 0 });
        setPreviewLoading(true);
        setPreviewError("");
        try {
            const token = localStorage.getItem("token");
            const base = detailItem.base || (detailItem.jenis_prestasi_pelatihan === 'Prestasi' ? 'bukti-prestasi' : 'bukti-pelatihan');
            const response = await fetch(`${API_URL}/${base}/${detailItem.id}/file`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "*/*",
                },
            });

            if (!response.ok) {
                const data = await response.json().catch(() => null);
                throw new Error(data?.message || "Gagal membuka file bukti.");
            }

            const blob = await response.blob();
            const objectUrl = URL.createObjectURL(blob);
            setPreviewFile({
                url: objectUrl,
                type: blob.type,
                name: detailItem.nama_prestasi_pelatihan || "Dokumen bukti",
            });
            alert.dismiss(alertId);
        } catch (error) {
            alert.dismiss(alertId);
            setPreviewError(error.message);
            alert.error(error.message);
        } finally {
            setPreviewLoading(false);
        }
    };

    const submitReview = async (action) => {
        const targetItem = validationItem || detailItem;
        if (!targetItem) return;
        if (targetItem.status_prestasi_pelatihan !== "Menunggu") return;

        setReviewLoading(true);
        try {
            const token = localStorage.getItem("token");
            const base = targetItem.jenis_prestasi_pelatihan === 'Prestasi' ? 'bukti-prestasi' : 'bukti-pelatihan';
            const response = await fetch(`${API_URL}/${base}/review/${targetItem.id}`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    action,
                    catatan_validator: catatanValidator,
                }),
            });

            const data = await response.json();
            if (!response.ok || !data.status) {
                throw new Error(data.message || "Gagal memproses validasi bukti.");
            }

            const updatedItem = data.data;
            if (validationItem) {
                closeValidation();
            } else {
                setDetailItem(updatedItem);
                setCatatanValidator(updatedItem.catatan_validator || "");
            }
            await loadItems(appliedFilter);
            alert.success(action === "approve" ? "Bukti berhasil disetujui." : "Bukti berhasil ditolak.");
        } catch (error) {
            alert.error(error.message);
        } finally {
            setReviewLoading(false);
        }
    };

    const requestReviewAction = async (action) => {
        const targetItem = validationItem || detailItem;
        if (!targetItem || targetItem.status_prestasi_pelatihan !== "Menunggu" || reviewLoading) {
            return;
        }
        const confirmed = await alert.confirm({
            title: "Konfirmasi Validasi",
            message: action === "approve"
                ? "Yakin ingin menyetujui bukti pelatihan ini?"
                : "Yakin ingin menolak bukti pelatihan ini?",
            confirmText: "Ya, lanjutkan",
            confirmClassName: action === "approve" ? "btn-primary" : "btn-primary",
        });
        if (!confirmed) return;
        submitReview(action);
    };

    const handleDownloadPdf = async (item) => {
        const alertId = alert.info("Mengunduh berkas bukti... Harap tunggu.", { duration: 0 });
        try {
            const token = localStorage.getItem("token");
            const base = item.base || 'bukti-pelatihan';
            
            const fileResponse = await fetch(`${API_URL}/${base}/${item.id}/file`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "*/*",
                },
            });

            if (!fileResponse.ok) {
                throw new Error("Gagal mengunduh file berkas.");
            }

            const blob = await fileResponse.blob();
            const objectUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = objectUrl;
            link.download = `${item.nama_prestasi_pelatihan || 'bukti'}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(objectUrl);

            alert.dismiss(alertId);
            alert.success("Berkas bukti berhasil diunduh.");
        } catch (error) {
            alert.dismiss(alertId);
            alert.error(error.message);
        }
    };

    const parsedDetail = detailItem ? parseKeterangan(detailItem.keterangan) : null;
    const detailStatus = detailItem ? getStatusUI(detailItem.status_prestasi_pelatihan) : null;
    const isDetailPending = detailItem?.status_prestasi_pelatihan === "Menunggu";

    const columns = [
        {
            key: "row_num",
            label: "#",
            align: "center",
            headerClassName: "text-center",
            className: "text-center",
            style: { width: "72px" },
            render: (value, row, index) => (currentPage - 1) * perPage + index + 1
        },
        {
            key: "nama_karyawan",
            label: "Nama Guru / Karyawan",
            sortable: true,
            render: (value, row) => karyawanMap[row.nip_karyawan] || row.nip_karyawan || "-"
        },
        {
            key: "nama_prestasi_pelatihan",
            label: "Nama Kegiatan",
            sortable: true
        },
        {
            key: "jenis_prestasi_pelatihan",
            label: "Jenis",
            sortable: true,
            style: { width: "120px" }
        },
        {
            key: "tgl_prestasi_pelatihan",
            label: "Tanggal Kegiatan",
            sortable: true,
            style: { width: "160px" },
            render: (value) => formatDate(value)
        },
        {
            key: "status_prestasi_pelatihan",
            label: "Status",
            sortable: true,
            align: "center",
            style: { width: "160px" },
            render: (value) => {
                const statusUI = getStatusUI(value);
                const variant = value === "Divalidasi" ? "success" : value === "Ditolak" ? "danger" : "warning";
                return (
                    <Badge variant={variant}>
                        {statusUI.label.toUpperCase()}
                    </Badge>
                );
            }
        },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            style: { width: "120px" },
            render: (value, item) => {
                const actions = [
                    {
                        label: "Lihat Detail",
                        onClick: () => openDetail(item),
                        color: "var(--brand-primary-500)",
                    }
                ];
                if (item.status_prestasi_pelatihan === "Menunggu") {
                    actions.push({
                        label: "Validasi",
                        onClick: () => openValidation(item),
                        color: "var(--brand-secondary-500)",
                    });
                }
                actions.push({
                    label: "Unduh PDF",
                    onClick: () => handleDownloadPdf(item),
                    color: "var(--success)",
                });
                return <ActionMenu actions={actions} />;
            }
        }
    ];

    return (
        <div style={{ padding: "0", position: "relative" }}>
            {/* Modal Detail & Validasi */}
             <Modal
                show={Boolean(detailItem || detailLoading || detailError)}
                onClose={requestCloseDetail}
                title="Detail & Validasi Bukti Pelatihan / Prestasi"
                size="xl"
            >

                <div style={{ display: "flex", margin: "-1rem", height: "70vh", overflow: "hidden" }}>
                    {/* Left Side: Info & Validation Form */}
                    <div style={{ width: "450px", borderRight: "1px solid #F1F5F9", display: "flex", flexDirection: "column", backgroundColor: "#FCFCFD", overflowY: "auto" }}>
                        <div style={{ padding: "24px", flex: 1 }}>
                            {detailLoading ? (
                                <p style={{ marginTop: "var(--space-3)" }}>Memuat detail...</p>
                            ) : detailError ? (
                                <p style={{ marginTop: "var(--space-3)", color: "var(--error)" }}>{detailError}</p>
                            ) : detailItem ? (
                                <>
                                    <h5 className="text-dark fw-bold mb-3 pb-2 border-bottom border-light" style={{ fontSize: '15px' }}>Detail Pengajuan</h5>
                                    <div style={{ display: "grid", gridTemplateColumns: "130px 1fr", gap: "12px 16px", fontSize: "14px", marginBottom: "24px" }}>
                                        <span className="text-low-em">NIP Karyawan</span>
                                        <span style={{ fontWeight: 600 }}>{detailItem.nip_karyawan}</span>
                                        <span className="text-low-em">Nama Karyawan</span>
                                        <span style={{ fontWeight: 600 }}>{karyawanMap[detailItem.nip_karyawan] || "-"}</span>
                                        <span className="text-low-em">Nama Kegiatan</span>
                                        <span style={{ fontWeight: 600 }}>{detailItem.nama_prestasi_pelatihan || "-"}</span>
                                        <span className="text-low-em">Jenis</span>
                                        <span style={{ fontWeight: 600 }}>{detailItem.jenis_prestasi_pelatihan || "-"}</span>
                                        <span className="text-low-em">Lokasi</span>
                                        <span style={{ fontWeight: 600 }}>{detailItem.tempat_prestasi_pelatihan || "-"}</span>
                                        <span className="text-low-em">Tanggal Kegiatan</span>
                                        <span style={{ fontWeight: 600 }}>{formatDate(detailItem.tgl_prestasi_pelatihan)}</span>
                                        <span className="text-low-em">Catatan Karyawan</span>
                                        <span style={{ fontWeight: 600 }}>{(detailItem.ket_prestasi_pelatihan && detailItem.ket_prestasi_pelatihan.trim()) || parsedDetail?.catatan?.trim() || "-"}</span>
                                    </div>
                                    
                                    {(() => {
                                        const statusUI = getStatusUI(detailItem.status_prestasi_pelatihan);
                                        const statusCopy = getStatusCardCopy(detailItem.status_prestasi_pelatihan);

                                        return (
                                            <div
                                                style={{
                                                    marginBottom: "24px",
                                                    padding: "16px 20px",
                                                    borderRadius: "12px",
                                                    backgroundColor: statusUI.bg,
                                                    color: statusUI.color,
                                                    border: statusCopy.border,
                                                }}
                                            >
                                                <div className="text-body-small" style={{ opacity: 0.8, marginBottom: "4px" }}>
                                                    {statusCopy.title}
                                                </div>
                                                <div style={{ fontSize: "20px", fontWeight: 700, marginBottom: "4px" }}>
                                                    {statusUI.label.toUpperCase()}
                                                </div>
                                                <div className="text-body-small" style={{ fontSize: "12px" }}>
                                                    {statusCopy.description}
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    {detailItem.catatan_validator && (
                                        <div className="mb-3">
                                            <label className="fw-semibold text-secondary small mb-1">Catatan Validator / Operator</label>
                                            <div className="p-3 rounded bg-light border small text-dark">{detailItem.catatan_validator}</div>
                                        </div>
                                    )}

                                    <h5 className="text-dark fw-bold mt-4 mb-3 pb-2 border-bottom border-light" style={{ fontSize: '15px' }}>Bukti Pendukung</h5>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", padding: "12px 14px", border: "1px solid #E5E7EB", borderRadius: "12px", backgroundColor: "#FFFFFF" }}>
                                        <div style={{ color: "var(--text-high-emphasis)", fontWeight: 600, fontSize: "14px", wordBreak: "break-all" }}>Dokumen Lampiran</div>
                                        <Button
                                            type="button"
                                            onClick={togglePreview}
                                            variant="outline"
                                            disabled={previewLoading}
                                        >
                                            {previewLoading ? "Memuat..." : (previewFile ? "Tutup" : "Pratinjau")}
                                        </Button>
                                    </div>
                                </>
                            ) : null}
                        </div>
                        {detailItem && (
                            <div style={{ padding: "16px 24px", borderTop: "1px solid #F1F5F9", display: "flex", justifyContent: "flex-end", backgroundColor: "#FFFFFF", gap: "12px", flexShrink: 0 }}>
                                <Button
                                    type="button"
                                    onClick={requestCloseDetail}
                                    variant="outline"
                                    disabled={reviewLoading || closingLoading}
                                >
                                    Tutup
                                </Button>
                            </div>
                        )}
                    </div>

                    {/* Right Side: Preview */}
                    <div style={{ flex: 1, backgroundColor: "#F8FAFC", display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
                        {!previewFile && !previewLoading && !previewError ? (
                            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "48px 24px", textAlign: "center" }}>
                                <p className="text-body-regular" style={{ margin: "0 0 20px 0", color: "var(--text-low-emphasis)" }}>
                                    Klik tombol "Pratinjau" di sebelah kiri untuk memuat dokumen.
                                </p>
                            </div>
                        ) : (
                            <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                                <DocumentViewer
                                    file={previewFile}
                                    loading={previewLoading && !previewFile}
                                    error={previewError}
                                    height="100%"
                                    style={{ height: "100%", flex: 1, margin: 0, border: "none", borderRadius: 0 }}
                                    onOpenNewTab={() => previewFile?.url && window.open(previewFile.url, "_blank", "noopener,noreferrer")}
                                />
                            </div>
                        )}
                    </div>
                </div>
             </Modal>

             <Modal
                show={showValidationModal}
                onClose={closeValidation}
                title="Validasi Bukti Pelatihan"
                size="lg"
            >
                {validationItem && (
                    <div className="p-3">
                        <div className="bg-light p-3 rounded border mb-3">
                            <table className="table table-sm table-borderless mb-0" style={{ fontSize: "14px" }}>
                                <tbody>
                                    <tr>
                                        <td className="text-muted" style={{ width: "150px" }}>Guru / Karyawan</td>
                                        <td className="fw-semibold">: {karyawanMap[validationItem.nip_karyawan] || "-"} ({validationItem.nip_karyawan})</td>
                                    </tr>
                                    <tr>
                                        <td className="text-muted">Nama Kegiatan</td>
                                        <td className="fw-semibold">: {validationItem.nama_prestasi_pelatihan || "-"}</td>
                                    </tr>
                                    <tr>
                                        <td className="text-muted">Jenis / Lokasi</td>
                                        <td className="fw-semibold">: {validationItem.jenis_prestasi_pelatihan || "-"} / {validationItem.tempat_prestasi_pelatihan || "-"}</td>
                                    </tr>
                                    <tr>
                                        <td className="text-muted">Tanggal Kegiatan</td>
                                        <td className="fw-semibold">: {formatDate(validationItem.tgl_prestasi_pelatihan)}</td>
                                    </tr>
                                    {validationItem.ket_prestasi_pelatihan && (
                                        <tr>
                                            <td className="text-muted">Catatan Karyawan</td>
                                            <td className="fw-semibold">: {validationItem.ket_prestasi_pelatihan}</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <FormTextarea
                            label="Saran / Catatan Operator"
                            id="catatan-validator-modal"
                            value={catatanValidator}
                            onChange={(event) => setCatatanValidator(event.target.value)}
                            placeholder="Tulis saran atau alasan validasi di sini..."
                            rows={4}
                            disabled={reviewLoading}
                        />

                        <div className="d-flex justify-content-end mt-4" style={{ gap: "12px" }}>
                            <Button
                                type="button"
                                onClick={closeValidation}
                                variant="outline"
                                disabled={reviewLoading}
                            >
                                Batal
                            </Button>
                            <Button
                                type="button"
                                onClick={() => requestReviewAction("reject")}
                                variant="danger"
                                disabled={reviewLoading}
                            >
                                Tolak
                            </Button>
                            <Button
                                type="button"
                                onClick={() => requestReviewAction("approve")}
                                variant="primary"
                                disabled={reviewLoading}
                            >
                                Setujui
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>

            {/* Data Table */}
            <DataTable
                title="Validasi Bukti Pelatihan"
                columns={columns}
                data={items}
                loading={loading}
                emptyText={errorMsg || "Belum ada Guru atau Karyawan yang mengisi data bukti pelatihan/prestasi."}
                onRowClick={openDetail}
                meta={{
                    current_page: currentPage,
                    last_page: totalPages,
                    per_page: perPage,
                    total: totalItems
                }}
                onPageChange={setCurrentPage}
                onPageSizeChange={(size) => { setPerPage(size); setCurrentPage(1); }}
                onSort={(key, direction) => setSortConfig({ key, direction })}
                sort={{ key: sortConfig.key, dir: sortConfig.direction }}
                searchActions={
                    <form className="d-flex align-items-center gap-2" onSubmit={handleSearchSubmit}>
                        <div className="input-group input-group-sm" style={{ width: '250px' }}>
                            <input
                                type="search"
                                placeholder="Cari nama, judul, atau NIP..."
                                className="form-control"
                                value={filterInput}
                                onChange={(e) => setFilterInput(e.target.value)}
                            />
                            <button type="submit" className="btn btn-primary">
                                <i className="bi bi-search"></i>
                            </button>
                        </div>
                    </form>
                }
            />
        </div>
    );
}
