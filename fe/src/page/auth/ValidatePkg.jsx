import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { Navigate } from "react-router";
import DataTable from "../../components/ui/DataTable.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import FormTextarea from "../../components/ui/FormTextarea.jsx";
import Modal from "../../components/ui/Modal.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import Button from "../../components/ui/Button.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import Badge from "../../components/ui/Badge.jsx";
import Swal from "sweetalert2";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function ValidatePkg() {
    const { user, loading } = useAuth();
    const alert = useAlert();
    const token = localStorage.getItem("token");
    const headers = { 
        Authorization: `Bearer ${token}`, 
        Accept: "application/json",
        "Content-Type": "application/json"
    };

    // === LIST VIEW STATE ===
    const [pkgList, setPkgList] = useState([]);
    const [karyawanMap, setKaryawanMap] = useState({});
    const [loadingList, setLoadingList] = useState(true);
    const [filterText, setFilterText] = useState("");
    const [appliedFilterText, setAppliedFilterText] = useState("");
    const [statusFilter, setStatusFilter] = useState("Diajukan"); // Default filter "Diajukan" (Perlu Tindakan)
    const [currentPage, setCurrentPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [meta, setMeta] = useState(null);

    // === MODAL DETAIL STATE ===
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [expandedEvaluatorId, setExpandedEvaluatorId] = useState(null);
    const [evaluatorDetails, setEvaluatorDetails] = useState({}); // Cache detailed scores by id_tr_pkg
    const [loadingDetails, setLoadingDetails] = useState({});
    const [isProcessing, setIsProcessing] = useState(false);

    // === ACTION MODAL STATE (VALIDASI / REJECT) ===
    const [showActionModal, setShowActionModal] = useState(false);
    const [actionType, setActionType] = useState("validasi"); // "validasi" or "tolak"
    const [actionIdTrPkg, setActionIdTrPkg] = useState(null);
    const [actionNotes, setActionNotes] = useState("");
    const [isProcessingAction, setIsProcessingAction] = useState(false);

    useEffect(() => {
        if (user) {
            fetchPkgList(currentPage, appliedFilterText, statusFilter);
        }
    }, [user, currentPage, appliedFilterText, statusFilter]);

    useEffect(() => {
        const loadKaryawanMap = async () => {
            try {
                const response = await fetch(`${API_URL}/karyawan?page=1&per_page=1000`, { headers });
                const responseData = await response.json();
                let list = [];

                if (responseData?.data) {
                    if (Array.isArray(responseData.data[0])) {
                        list = responseData.data[0];
                    } else if (responseData.data.data && Array.isArray(responseData.data.data)) {
                        list = responseData.data.data;
                    } else if (Array.isArray(responseData.data)) {
                        list = responseData.data;
                    }
                } else if (Array.isArray(responseData)) {
                    list = responseData;
                }

                const nextMap = list.reduce((acc, item) => {
                    if (item?.nip_karyawan && item?.nama_karyawan) {
                        acc[item.nip_karyawan] = item.nama_karyawan;
                    }
                    return acc;
                }, {});

                setKaryawanMap(nextMap);
            } catch (error) {
                console.error("Gagal memuat mapping karyawan:", error);
            }
        };

        if (user) {
            loadKaryawanMap();
        }
    }, [user]);

    const fetchPkgList = async (page = currentPage, searchQuery = appliedFilterText, statusVal = statusFilter) => {
        setLoadingList(true);
        try {
            const url = new URL(`${API_URL}/pkg`);
            url.searchParams.append("page", page);
            url.searchParams.append("per_page", perPage);
            if (searchQuery) {
                url.searchParams.append("filter", searchQuery);
            }
            if (statusVal) {
                url.searchParams.append("status", statusVal);
            }
            
            const response = await fetch(url, { headers });
            const data = await response.json();
            if (!response.ok || !data.status) {
                throw new Error(data.message || "Gagal memuat daftar PKG.");
            }
            
            let items = [];
            let pagination = null;
            
            if (data && data.data) {
                const payload = data.data;
                if (Array.isArray(payload)) {
                    items = payload;
                } else if (payload.items && Array.isArray(payload.items)) {
                    items = payload.items;
                    pagination = payload.pagination || null;
                } else if (Array.isArray(payload.data)) {
                    items = payload.data;
                } else if (payload.data && Array.isArray(payload.data.data)) {
                    items = payload.data.data;
                }
            }
            
            setPkgList(items);
            setMeta(pagination);

            // Keep selected item updated inside modal if open
            if (selectedItem) {
                const updated = items.find(it => 
                    it.nip_karyawan === selectedItem.nip_karyawan &&
                    (it.tgl_tr_pkg ? it.tgl_tr_pkg.split(/[ T]/)[0] : null) === (selectedItem.tgl_tr_pkg ? selectedItem.tgl_tr_pkg.split(/[ T]/)[0] : null)
                );
                if (updated) setSelectedItem(updated);
            }
        } catch (error) {
            alert.error(error.message || "Gagal memuat data PKG.");
            setPkgList([]);
            setMeta(null);
        } finally {
            setLoadingList(false);
        }
    };

    const fetchEvaluatorDetails = async (idTrPkg, forceReload = false) => {
        if (evaluatorDetails[idTrPkg] && !forceReload) return; // Use cache if already loaded
        
        setLoadingDetails(prev => ({ ...prev, [idTrPkg]: true }));
        try {
            const response = await fetch(`${API_URL}/pkg/${idTrPkg}`, { headers });
            const data = await response.json();
            if (response.ok && data.status) {
                setEvaluatorDetails(prev => ({ ...prev, [idTrPkg]: data.data }));
            } else {
                throw new Error(data.message || "Gagal memuat rincian kompetensi.");
            }
        } catch (error) {
            alert.error(error.message);
        } finally {
            setLoadingDetails(prev => ({ ...prev, [idTrPkg]: false }));
        }
    };

    const fetchTeacherPkgDetails = async (nip, tanggal = "") => {
        try {
            let url = `${API_URL}/pkg/validasi/result/${nip}`;
            if (tanggal) {
                const formattedDate = tanggal.split(/[ T]/)[0];
                url += `?tanggal=${formattedDate}`;
            }
            const response = await fetch(url, { headers });
            const data = await response.json();
            if (response.ok && data.status) {
                const mappedEvaluations = data.data.evaluations.map(ev => ({
                    id_tr_pkg: ev.id_tr_pkg,
                    nip_evaluator_pkg: ev.nip_evaluator,
                    nama_evaluator: ev.nama_evaluator,
                    nilai_akhir_pkg: ev.nilai_akhir,
                    nilai_akhir_pkg_label: ev.nilai_akhir_label,
                    status_tr_pkg: ev.status === "validated" ? "Divalidasi" : (ev.status === "submitted" ? "Diajukan" : ev.status),
                    catatan_evaluator: ev.catatan_evaluator
                }));
                setSelectedItem(prev => {
                    if (!prev || prev.nip_karyawan !== nip) return prev;
                    if (tanggal && prev.tgl_tr_pkg) {
                        const prevDate = prev.tgl_tr_pkg.split(/[ T]/)[0];
                        const inputDate = tanggal.split(/[ T]/)[0];
                        if (prevDate !== inputDate) return prev;
                    }
                    return {
                        ...prev,
                        rata_rata_nilai_akhir: data.data.final,
                        rata_rata_nilai_akhir_label: data.data.final_label,
                        rata_rata_nilai_akhir_keterangan: data.data.final_keterangan,
                        evaluations: mappedEvaluations
                    };
                });
            }
        } catch (error) {
            console.error("Gagal memuat rekap detail guru:", error);
        }
    };

    const handleToggleAccordion = (idTrPkg) => {
        if (expandedEvaluatorId === idTrPkg) {
            setExpandedEvaluatorId(null);
        } else {
            setExpandedEvaluatorId(idTrPkg);
            fetchEvaluatorDetails(idTrPkg);
        }
    };

    const handleOpenActionModal = (type, idTrPkg) => {
        setActionType(type);
        setActionIdTrPkg(idTrPkg);
        setActionNotes("");
        setShowDetailModal(false);
        setShowActionModal(true);
    };

    const handleCancelAction = () => {
        setShowActionModal(false);
        setShowDetailModal(true);
    };

    const handleSubmitAction = async () => {
        if (actionType === "tolak" && !actionNotes.trim()) {
            alert.error("Harap isi alasan penolakan.");
            return;
        }

        if (actionType === "tolak") {
            const confirmed = await alert.confirm({
                title: "Tolak Penilaian PKG",
                message: "Apakah Anda yakin ingin menolak penilaian PKG ini?",
                confirmText: "Ya, Tolak",
                confirmClassName: "btn-primary",
            });

            if (!confirmed) return;
        }

        setIsProcessingAction(true);
        try {
            let url = "";
            let method = "PUT";
            let body = null;

            if (actionType === "validasi") {
                url = `${API_URL}/pkg/validasi/sign/${actionIdTrPkg}`;
            } else {
                url = `${API_URL}/pkg/validasi/reject/${actionIdTrPkg}`;
                body = JSON.stringify({ alasan_penolakan: actionNotes.trim() });
            }

            const response = await fetch(url, {
                method,
                headers,
                body
            });
            const data = await response.json();
            if (!response.ok || !data.status) {
                throw new Error(data.message || "Gagal memproses tindakan.");
            }

            alert.success(data.message || `Penilaian PKG berhasil ${actionType === "validasi" ? "disetujui" : "ditolak"}.`);
            
            // Update the status of the actioned evaluation locally in selectedItem
            if (selectedItem && Array.isArray(selectedItem.evaluations)) {
                const nextStatus = actionType === "validasi" ? "Divalidasi" : "Ditolak";
                const nextEvaluations = selectedItem.evaluations.map(ev => {
                    if (ev.id_tr_pkg === actionIdTrPkg) {
                        return { ...ev, status_tr_pkg: nextStatus };
                    }
                    return ev;
                });
                setSelectedItem(prev => ({ ...prev, evaluations: nextEvaluations }));
            }

            // Fetch updated list (reloads selectedItem)
            await fetchPkgList(currentPage, appliedFilterText);

            // Fetch fresh details for the updated evaluator
            await fetchEvaluatorDetails(actionIdTrPkg, true);

            // Fetch fresh teacher rekap from the result API to sync statuses and averages
            if (selectedItem?.nip_karyawan) {
                await fetchTeacherPkgDetails(selectedItem.nip_karyawan, selectedItem.tgl_tr_pkg);
            }

            setShowActionModal(false);
            setShowDetailModal(true);
        } catch (error) {
            alert.error(error.message);
        } finally {
            setIsProcessingAction(false);
        }
    };

    const handleSignFinal = async (idTrPkg) => {
        const confirmed = await alert.confirm({
            title: "Tanda Tangan PKG",
            message: "Apakah Anda yakin ingin menandatangani hasil penilaian PKG ini secara final?",
            confirmText: "Ya, Tanda Tangani",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        setIsProcessing(true);
        try {
            const response = await fetch(`${API_URL}/pkg/sign/${idTrPkg}`, {
                method: "POST",
                headers
            });
            const data = await response.json();
            if (!response.ok || !data.status) {
                throw new Error(data.message || "Gagal menandatangani penilaian secara final.");
            }
            
            alert.success(data.message || "Penilaian PKG berhasil ditandatangani secara final.");
            // Update local status to "Ditandatangani"
            if (selectedItem && Array.isArray(selectedItem.evaluations)) {
                const nextEvaluations = selectedItem.evaluations.map(ev => {
                    if (ev.id_tr_pkg === idTrPkg) {
                        return { ...ev, status_tr_pkg: "Ditandatangani" };
                    }
                    return ev;
                });
                setSelectedItem(prev => ({ ...prev, evaluations: nextEvaluations }));
            }

            // Fetch updated list
            fetchPkgList(currentPage, appliedFilterText);

            // Fetch fresh details
            fetchEvaluatorDetails(idTrPkg, true);

            // Fetch fresh teacher rekap from the result API
            if (selectedItem?.nip_karyawan) {
                fetchTeacherPkgDetails(selectedItem.nip_karyawan, selectedItem.tgl_tr_pkg);
            }
        } catch (error) {
            alert.error(error.message);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleExportSinglePdf = async (idTrPkg) => {
        Swal.fire({
            title: "Mencetak PDF...",
            text: "Mohon tunggu, sedang menyiapkan file PDF.",
            allowOutsideClick: false,
            allowEscapeKey: false,
            didOpen: () => Swal.showLoading(),
        });

        try {
            const response = await fetch(`${API_URL}/pkg/export/${idTrPkg}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/pdf",
                },
            });

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.message || "Gagal mengunduh PDF PKG.");
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `PKG_Single_${idTrPkg}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            Swal.fire({
                icon: "success",
                title: "Berhasil",
                text: "PDF Laporan PKG tunggal berhasil diunduh.",
                timer: 2000,
                timerProgressBar: true,
                showConfirmButton: false,
            });
        } catch (error) {
            Swal.fire({
                icon: "error",
                title: "Gagal",
                text: error.message || "Terjadi kesalahan saat mengunduh PDF.",
                confirmButtonColor: "#265F9C",
                customClass: { confirmButton: "btn btn-primary" },
                buttonsStyling: false,
            });
        }
    };

    const handleExportPdf = async (nip_karyawan, tgl_tr_pkg) => {
        if (!nip_karyawan || !tgl_tr_pkg) return;
        
        let formattedDate = "";
        if (typeof tgl_tr_pkg === "string") {
            formattedDate = tgl_tr_pkg.split("T")[0];
        }
        if (!formattedDate) {
            const date = new Date(tgl_tr_pkg);
            const yyyy = date.getFullYear();
            const mm = String(date.getMonth() + 1).padStart(2, '0');
            const dd = String(date.getDate()).padStart(2, '0');
            formattedDate = `${yyyy}-${mm}-${dd}`;
        }

        Swal.fire({
            title: "Mencetak PDF...",
            text: "Mohon tunggu, sedang menyiapkan file PDF.",
            allowOutsideClick: false,
            allowEscapeKey: false,
            didOpen: () => Swal.showLoading(),
        });

        try {
            const response = await fetch(`${API_URL}/pkg/export-guru/${nip_karyawan}?tanggal=${formattedDate}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/pdf",
                },
            });

            if (!response.ok) {
                const errData = await response.json().catch(() => ({}));
                throw new Error(errData.message || "Gagal mengunduh PDF PKG Guru.");
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `PKG_${nip_karyawan}_${formattedDate}.pdf`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            Swal.fire({
                icon: "success",
                title: "Berhasil",
                text: "PDF Laporan PKG Guru berhasil diunduh.",
                timer: 2000,
                timerProgressBar: true,
                showConfirmButton: false,
            });
        } catch (error) {
            Swal.fire({
                icon: "error",
                title: "Gagal",
                text: error.message || "Terjadi kesalahan saat mengunduh PDF.",
                confirmButtonColor: "#265F9C",
                customClass: { confirmButton: "btn btn-primary" },
                buttonsStyling: false,
            });
        }
    };

    const getSkalaLabel = (value) => {
        const val = Number(value);
        if (val === 100) return "Baik Sekali (BS)";
        if (val === 75) return "Baik (B)";
        if (val === 50) return "Cukup (C)";
        if (val === 25) return "Kurang (K)";
        return "-";
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case "validated":
            case "Divalidasi":
                return { variant: "success", label: "Divalidasi" };
            case "Ditandatangani":
                return { variant: "success", label: "Ditandatangani" };
            case "Diajukan":
                return { variant: "primary", label: "Diajukan" };
            case "Ditolak":
                return { variant: "danger", label: "Ditolak" };
            case "Menunggu":
            case "Menunggu Penilaian":
                return { variant: "warning", label: "Menunggu" };
            default:
                return { variant: "secondary", label: status || "Draft" };
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return "-";
        const date = new Date(dateString);
        return date.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    };

    if (loading) return <div className="p-4 text-center">Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    // Columns definition for the main DataTable
    const columns = [
        {
            key: "nip_karyawan",
            label: "Guru Dinilai",
            render: (val, row) => (
                <div>
                    <div className="fw-bold text-dark">{row.nama_karyawan || karyawanMap[row.nip_karyawan] || "-"}</div>
                    <div className="text-muted small">{row.nip_karyawan}</div>
                </div>
            )
        },
        {
            key: "tgl_tr_pkg",
            label: "Tanggal Evaluasi",
            render: (val) => formatDate(val)
        },
        {
            key: "evaluations",
            label: "Reviewer & Status",
            render: (val) => {
                const list = Array.isArray(val) ? val : [];
                return (
                    <div className="d-flex flex-wrap gap-1">
                        {list.map((ev, i) => {
                            const style = getStatusStyle(ev.status_tr_pkg);
                            return (
                                <Badge key={ev.id_tr_pkg || i} variant={style.variant} className="me-1">
                                    {ev.nama_evaluator || karyawanMap[ev.nip_evaluator_pkg] || "Evaluator"}: {style.label}
                                </Badge>
                            );
                        })}
                    </div>
                );
            }
        },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            render: (val, row) => {
                const actions = [
                    {
                        label: "Lihat Detail",
                        onClick: () => {
                            setSelectedItem(row);
                            setShowDetailModal(true);
                            setExpandedEvaluatorId(null);
                            fetchTeacherPkgDetails(row.nip_karyawan, row.tgl_tr_pkg);
                        },
                        color: "var(--brand-primary-500)",
                    }
                ];
                return <ActionMenu actions={actions} />;
            }
        }
    ];

    // No local filtering needed since backend /pkg now filters by status server-side
    const filteredPkgList = pkgList;

    // Rata-rata final score helper
    const getAverageScore = (item) => {
        if (!item || !Array.isArray(item.evaluations)) return null;
        const scores = item.evaluations
            .map(e => e.nilai_akhir_pkg)
            .filter(s => s !== null && s !== undefined);
        
        if (scores.length === 0) return null;
        return (scores.reduce((sum, s) => sum + s, 0) / scores.length).toFixed(2);
    };

    return (
        <div style={{ padding: "0" }}>
            {/* Main Table */}
            <DataTable
                title="Daftar Guru & Status Evaluasi PKG"
                columns={columns}
                data={filteredPkgList}
                loading={loadingList}
                emptyText="Tidak ada entri PKG untuk kriteria ini."
                searchActions={
                    <SearchInput
                        value={filterText}
                        onChange={setFilterText}
                        onSearch={(val) => {
                            setAppliedFilterText(val.trim());
                            setCurrentPage(1);
                        }}
                        placeholder="Cari NIP / nama guru..."
                    />
                }
                headerActions={
                    <div>
                        <FormSelect
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setCurrentPage(1);
                            }}
                            options={[
                                { value: "", label: "Semua Status" },
                                { value: "Diajukan", label: "Diajukan (Perlu Tindakan)" },
                                { value: "Divalidasi", label: "Divalidasi" },
                                { value: "Ditandatangani", label: "Ditandatangani" },
                                { value: "Ditolak", label: "Ditolak" },
                                { value: "Menunggu", label: "Menunggu Penilaian Asesor" },
                            ]}
                            placeholder={null}
                            wrapperClassName="mb-0"
                            style={{ width: "220px" }}
                        />
                    </div>
                }
                meta={meta}
                onPageChange={(page) => setCurrentPage(page)}
                onPageSizeChange={(size) => {
                    setPerPage(size);
                    setCurrentPage(1);
                }}
            />

            {/* AGGREGATED DETAIL & ACCORDION VALIDATION MODAL */}
            {selectedItem && (
                <Modal
                    title={`Detail Rekapitulasi PKG: ${selectedItem.nama_karyawan || karyawanMap[selectedItem.nip_karyawan] || ""}`}
                    show={showDetailModal}
                    onClose={() => setShowDetailModal(false)}
                    size="xl"
                    footer={
                        <Button variant="secondary" onClick={() => setShowDetailModal(false)}>
                            Tutup
                        </Button>
                    }
                >
                    {/* Simplified General Info & Export Button */}
                    <div className="d-flex justify-content-between align-items-start mb-4 pb-3 border-bottom">
                        <div>
                            <div className="mb-2"><strong>Guru Dinilai:</strong> {selectedItem.nama_karyawan || karyawanMap[selectedItem.nip_karyawan]} ({selectedItem.nip_karyawan})</div>
                            <div className="mb-2"><strong>Tanggal Penilaian:</strong> {formatDate(selectedItem.tgl_tr_pkg)}</div>
                            <div><strong>Rata-Rata Nilai Akhir:</strong> {selectedItem.rata_rata_nilai_akhir_label ? <span className="fw-bold text-primary">{selectedItem.rata_rata_nilai_akhir_label}</span> : (getAverageScore(selectedItem) !== null ? <span className="fw-bold text-primary">{getAverageScore(selectedItem)}</span> : <span className="text-muted">-</span>)}</div>
                        </div>
                        <div>
                            <Button 
                                variant="primary"
                                onClick={() => handleExportPdf(selectedItem.nip_karyawan, selectedItem.tgl_tr_pkg)}
                            >
                                Unduh PDF Rekap Gabungan
                            </Button>
                        </div>
                    </div>

                    <h5 className="fw-bold mb-3">Daftar Evaluasi Asesor / Penilai</h5>

                    {/* Accordion / Dropdown untuk masing-masing evaluator */}
                    <div className="d-flex flex-column gap-3">
                        {Array.isArray(selectedItem.evaluations) && selectedItem.evaluations.length > 0 ? (
                            selectedItem.evaluations.map((ev) => {
                                const isExpanded = expandedEvaluatorId === ev.id_tr_pkg;
                                const statusUI = getStatusStyle(ev.status_tr_pkg);
                                const details = evaluatorDetails[ev.id_tr_pkg];
                                const isLoading = loadingDetails[ev.id_tr_pkg];

                                return (
                                    <div 
                                        key={ev.id_tr_pkg} 
                                        className="shadow-sm border-0" 
                                        style={{ border: "1px solid #E2E8F0", borderRadius: "8px", overflow: "hidden" }}
                                    >
                                        {/* Accordion Header */}
                                        <div 
                                            onClick={() => handleToggleAccordion(ev.id_tr_pkg)}
                                            style={{ 
                                                cursor: "pointer", 
                                                backgroundColor: isExpanded ? "#F8FAFC" : "#FFFFFF", 
                                                borderBottom: isExpanded ? "1px solid #E2E8F0" : "none" 
                                            }}
                                            className="d-flex align-items-center justify-content-between p-3"
                                        >
                                            <div className="d-flex align-items-center gap-3">
                                                <span style={{ transition: "transform 0.2s", transform: isExpanded ? "rotate(180deg)" : "rotate(0)" }}>
                                                    <i className="bi bi-chevron-down fw-bold text-secondary"></i>
                                                </span>
                                                <div>
                                                    <h6 className="fw-bold mb-0 text-dark">
                                                        {ev.nama_evaluator || karyawanMap[ev.nip_evaluator_pkg] || "-"}
                                                    </h6>
                                                    <span className="small text-muted">NIP Evaluator: {ev.nip_evaluator_pkg}</span>
                                                </div>
                                            </div>

                                            <div className="d-flex align-items-center gap-3">
                                                <div className="text-end">
                                                    <span className="text-muted small d-block">Nilai Akhir:</span>
                                                    <span className="fw-bold text-primary" style={{ fontSize: "16px" }}>
                                                        {ev.nilai_akhir_pkg_label || ev.nilai_akhir_label || (ev.nilai_akhir_pkg != null ? Number(ev.nilai_akhir_pkg).toFixed(1) : "-")}
                                                    </span>
                                                </div>
                                                <Badge variant={statusUI.variant}>{statusUI.label}</Badge>
                                            </div>
                                        </div>

                                        {/* Accordion Body */}
                                        {isExpanded && (
                                            <div className="p-3 bg-white">
                                                {isLoading ? (
                                                    <div className="py-4 text-center text-muted">Memuat rincian nilai kompetensi...</div>
                                                ) : details ? (
                                                    <div>
                                                        {/* Rejection alert if rejected */}
                                                        {details.status_tr_pkg === "Ditolak" && details.alasan_penolakan && (
                                                            <div className="alert alert-danger py-2 px-3 mb-3 small border-0 shadow-xs" style={{ borderLeft: "4px solid var(--error)", borderRadius: "6px" }}>
                                                                <strong>Alasan Penolakan:</strong> {details.alasan_penolakan}
                                                            </div>
                                                        )}

                                                        {/* Competencies details table */}
                                                        <div className="shadow-xs border-0 mb-3" style={{ borderRadius: "6px", overflow: "hidden", border: "1px solid #EAF0F6" }}>
                                                            <div className="card-header bg-light py-2">
                                                                <h6 className="mb-0 fw-bold small text-muted">Skor Nilai Kompetensi</h6>
                                                            </div>
                                                            <table className="table table-striped table-sm mb-0 align-middle">
                                                                <thead>
                                                                    <tr className="table-light">
                                                                        <th className="px-3 py-2 text-center" style={{ width: "50px" }}>No</th>
                                                                        <th className="px-3 py-2">Kompetensi</th>
                                                                        <th className="px-3 py-2 text-center" style={{ width: "150px" }}>Nilai</th>
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {Array.isArray(details.detail) && details.detail.length > 0 ? (
                                                                        details.detail.map((d, index) => (
                                                                            <tr key={d.id_dt_tr_pkg || index}>
                                                                                <td className="text-center px-3 py-2 text-muted">{index + 1}</td>
                                                                                <td className="px-3 py-2">
                                                                                    <div className="fw-semibold small">{d.nama_kompetensi || d.kompetensi?.nama_kompetensi_pkg || `-`}</div>
                                                                                    <div className="text-muted" style={{ fontSize: "10px" }}>{d.jenis_kompetensi || d.kompetensi?.jenis_kompetensi_pkg || `-`}</div>
                                                                                </td>
                                                                                <td className="text-center px-3 py-2">
                                                                                    <span className="badge bg-light text-dark border px-2 py-1 small fw-bold">
                                                                                        {d.nilai_kompetensi_pkg_label || getSkalaLabel(d.nilai_kompetensi_pkg)}
                                                                                    </span>
                                                                                </td>
                                                                            </tr>
                                                                        ))
                                                                    ) : (
                                                                        <tr>
                                                                            <td colSpan="3" className="text-center py-3 text-muted small">Rincian nilai tidak tersedia.</td>
                                                                        </tr>
                                                                    )}
                                                                </tbody>
                                                            </table>
                                                        </div>

                                                        {/* Evaluator Notes */}
                                                        <FormTextarea
                                                            label="Catatan Evaluator"
                                                            value={details.catatan_evaluator || ""}
                                                            disabled
                                                            rows={2}
                                                        />

                                                        {/* Actions block inside expanded accordion */}
                                                        <div className="d-flex justify-content-end gap-2 mt-3 pt-2 border-top">
                                                            {details.status_tr_pkg === "Diajukan" && (
                                                                <>
                                                                    <Button 
                                                                        variant="danger" 
                                                                        onClick={() => handleOpenActionModal("tolak", ev.id_tr_pkg)}
                                                                        disabled={isProcessing}
                                                                    >
                                                                        Tolak Penilaian
                                                                    </Button>
                                                                    <Button 
                                                                        variant="primary" 
                                                                        onClick={() => handleOpenActionModal("validasi", ev.id_tr_pkg)}
                                                                        disabled={isProcessing}
                                                                    >
                                                                        Setujui & Validasi
                                                                    </Button>
                                                                </>
                                                            )}
                                                            {(details.status_tr_pkg === "validated" || details.status_tr_pkg === "Divalidasi") && (
                                                                <Button 
                                                                    variant="primary" 
                                                                    onClick={() => handleSignFinal(ev.id_tr_pkg)}
                                                                    disabled={isProcessing}
                                                                >
                                                                    Tanda Tangan
                                                                </Button>
                                                            )}
                                                            {details.status_tr_pkg !== "scheduled" && details.status_tr_pkg !== "Menunggu" && details.status_tr_pkg !== "Menunggu Penilaian" && (
                                                                <Button 
                                                                    variant="outline" 
                                                                    onClick={() => handleExportSinglePdf(ev.id_tr_pkg)}
                                                                >
                                                                    Cetak PDF (Satuan)
                                                                </Button>
                                                            )}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="py-3 text-center text-muted small">Gagal memuat rincian.</div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        ) : (
                            <div className="text-center py-4 text-muted small">Tidak ada data evaluator.</div>
                        )}
                    </div>
                </Modal>
            )}

            {/* ACTION MODAL (VALIDASI / REJECT COMMENTS) */}
            <Modal
                title={actionType === "validasi" ? "Setujui & Validasi Penilaian" : "Tolak Penilaian PKG"}
                show={showActionModal}
                onClose={handleCancelAction}
                size="md"
                footer={
                    <div className="d-flex justify-content-end gap-2 w-100">
                        <Button variant="secondary" onClick={handleCancelAction} disabled={isProcessingAction}>
                            Batal
                        </Button>
                        <Button 
                            variant={actionType === "validasi" ? "primary" : "danger"} 
                            onClick={handleSubmitAction} 
                            disabled={isProcessingAction}
                        >
                            {isProcessingAction ? "Memproses..." : actionType === "validasi" ? "Setujui & Validasi" : "Tolak Penilaian"}
                        </Button>
                    </div>
                }
            >
                <div className="p-1">
                    <FormTextarea
                        label={actionType === "validasi" ? "Catatan / Masukan (Opsional)" : "Alasan Penolakan"}
                        value={actionNotes}
                        onChange={(e) => setActionNotes(e.target.value)}
                        placeholder={actionType === "validasi" ? "Tuliskan masukan atau catatan untuk guru..." : "Tuliskan alasan penolakan dan perbaikan yang diperlukan..."}
                        required={actionType === "tolak"}
                        rows={4}
                    />
                </div>
            </Modal>
        </div>
    );
}

export default ValidatePkg;
