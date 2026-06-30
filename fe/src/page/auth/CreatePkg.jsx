import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { Navigate } from "react-router";
import DataTable from "../../components/ui/DataTable.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import FormTextarea from "../../components/ui/FormTextarea.jsx";
import Modal from "../../components/ui/Modal.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import Button from "../../components/ui/Button.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import Badge from "../../components/ui/Badge.jsx";
import DetailPkg from "../../components/DetailPkg.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function CreatePkg() {
    const { user, loading } = useAuth();
    const alert = useAlert();
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}`, Accept: "application/json" };

    // === LIST VIEW STATE ===
    const [guruList, setGuruList] = useState([]);
    const [loadingGuru, setLoadingGuru] = useState(true);
    const [guruFilter, setGuruFilter] = useState("");
    const [guruSource, setGuruSource] = useState("my-assignments");
    const [statusFilter, setStatusFilter] = useState(""); // Untuk memfilter tugas: Menunggu / Ditolak

    // === FORM MODAL STATE ===
    const [showFormModal, setShowFormModal] = useState(false);
    const [selectedGuru, setSelectedGuru] = useState(null);
    const [kompetensiItems, setKompetensiItems] = useState([]);
    const [formRows, setFormRows] = useState([]);
    const [loadingItems, setLoadingItems] = useState(false);
    const [catatanEvaluator, setCatatanEvaluator] = useState("");
    const [repairMode, setRepairMode] = useState(false);
    const [repairSourceId, setRepairSourceId] = useState(null);
    const [repairAlasan, setRepairAlasan] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    // === DETAIL MODAL STATE ===
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedPkg, setSelectedPkg] = useState(null);

    // Dynamic Role / Permission Check
    const userMenuNames = Array.isArray(user?.menus) ? user.menus.map((item) => item.nama_menu) : [];
    const isAdminOrOperator = userMenuNames.includes("pkg_schedule") || userMenuNames.includes("pkg_all_schedule_read");

    useEffect(() => {
        if (user) {
            fetchGuruList();
        }
    }, [user]);

    const fetchGuruList = async (search = "") => {
        setLoadingGuru(true);
        try {
            const url = new URL(`${API_URL}/pkg/my-assignments`);
            if (search) url.searchParams.append("filter", search);
            const response = await fetch(url, { headers });
            const data = await response.json();
            if (!response.ok || !data.status) throw new Error(data.message || "Gagal memuat daftar penugasan PKG.");
            setGuruList(Array.isArray(data.data) ? data.data : []);
            setGuruSource("my-assignments");
        } catch (error) {
            setGuruList([]);
            alert.error(error.message || "Gagal memuat daftar penugasan PKG.");
        } finally {
            setLoadingGuru(false);
        }
    };

    const fetchKompetensi = async () => {
        setLoadingItems(true);
        try {
            const response = await fetch(`${API_URL}/pkg/items`, { headers });
            const data = await response.json();

            if (!response.ok || !data.status) {
                throw new Error(data.message || "Gagal memuat item kompetensi PKG.");
            }

            const rawList = Array.isArray(data.data) ? data.data : [];

            if (rawList.length === 0) {
                throw new Error("Belum ada item kompetensi PKG. Hubungi operator untuk menambahkan data master PKG.");
            }

            setKompetensiItems(rawList);
            setFormRows(rawList.map(item => ({
                id_mst_pkg: item.id_mst_pkg,
                nama_kompetensi_pkg: item.nama_kompetensi_pkg,
                jenis_kompetensi_pkg: item.jenis_kompetensi_pkg,
                bobot_kompetensi_pkg: item.bobot_kompetensi_pkg,
                nilai_kompetensi_pkg: "",
            })));
            setCatatanEvaluator("");
        } catch (error) {
            alert.error(error.message);
            setShowFormModal(false);
        } finally {
            setLoadingItems(false);
        }
    };

    const openEvaluationForm = (guru) => {
        setSelectedGuru({ nip_karyawan: String(guru.nip_karyawan), nama_karyawan: guru.nama_karyawan });
        setRepairMode(false);
        setRepairSourceId(null);
        setRepairAlasan("");
        setShowFormModal(true);
        fetchKompetensi();
    };

    const openRepairForm = async (pkgItem) => {
        setSelectedGuru({ nip_karyawan: String(pkgItem.nip_karyawan), nama_karyawan: pkgItem.nama_karyawan ?? pkgItem.nip_karyawan });
        setRepairMode(true);
        setRepairSourceId(pkgItem.id_tr_pkg);
        setRepairAlasan(pkgItem.alasan_penolakan ?? "");
        setShowFormModal(true);
        setLoadingItems(true);

        try {
            const token = localStorage.getItem("token");
            const resItems = await fetch(`${API_URL}/pkg/items`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } });
            const dataItems = await resItems.json();
            const rawList = Array.isArray(dataItems.data) ? dataItems.data : [];

            const resDetail = await fetch(`${API_URL}/pkg/${pkgItem.id_tr_pkg}`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } });
            const dataDetail = await resDetail.json();
            const existingDetail = Array.isArray(dataDetail.data?.detail) ? dataDetail.data.detail : [];

            const prefilledRows = rawList.map(item => {
                const found = existingDetail.find(d => d.id_mst_pkg === item.id_mst_pkg);
                return {
                    id_mst_pkg: item.id_mst_pkg,
                    nama_kompetensi_pkg: item.nama_kompetensi_pkg,
                    jenis_kompetensi_pkg: item.jenis_kompetensi_pkg,
                    bobot_kompetensi_pkg: item.bobot_kompetensi_pkg,
                    nilai_kompetensi_pkg: found ? String(found.nilai_kompetensi_pkg) : "",
                };
            });

            setKompetensiItems(rawList);
            setFormRows(prefilledRows);
            setCatatanEvaluator(dataDetail.data?.catatan_evaluator ?? "");
            if (!pkgItem.alasan_penolakan && dataDetail.data?.alasan_penolakan) {
                setRepairAlasan(dataDetail.data.alasan_penolakan);
            }
        } catch (err) {
            alert.error(err.message || "Gagal memuat data PKG yang ditolak.");
            setShowFormModal(false);
            setRepairMode(false);
            setRepairSourceId(null);
            setRepairAlasan("");
            setSelectedGuru(null);
        } finally {
            setLoadingItems(false);
        }
    };

    const handleRowChange = (index, field, value) => {
        setFormRows(prev => {
            const updated = [...prev];
            updated[index] = { ...updated[index], [field]: value };
            return updated;
        });
    };

    const handleSubmit = async (isDraft = false) => {
        const filledRows = formRows.filter(r => r.nilai_kompetensi_pkg !== "");
        if (filledRows.length === 0) {
            alert.error("Harap isi nilai minimal pada satu item kompetensi.");
            return;
        }
        const invalidRows = filledRows.filter(r => {
            const val = Number(r.nilai_kompetensi_pkg);
            return isNaN(val) || val < 0 || val > 100;
        });
        if (invalidRows.length > 0) {
            alert.error("Nilai harus berupa angka antara 0 sampai 100.");
            return;
        }

        const confirmSubmit = await alert.confirm({
            title: isDraft ? "Simpan Draft" : "Submit Penilaian",
            message: isDraft ? "Apakah Anda yakin ingin menyimpan draft penilaian ini?" : "Apakah Anda yakin ingin mengirim penilaian ini ke pusat validasi?",
            confirmText: isDraft ? "Ya, Simpan" : "Ya, Kirim",
            confirmClassName: "btn-primary",
        });
        if (!confirmSubmit) return;

        setIsSubmitting(true);
        const detail = filledRows.map(r => ({
            id_mst_pkg: r.id_mst_pkg,
            nilai_kompetensi_pkg: Number(r.nilai_kompetensi_pkg),
        }));

        try {
            let response;
            if (repairMode && repairSourceId) {
                // PUT /api/pkg/repair/{id_tr_pkg}
                response = await fetch(`${API_URL}/pkg/repair/${repairSourceId}`, {
                    method: "PUT",
                    headers: { ...headers, "Content-Type": "application/json" },
                    body: JSON.stringify({
                        nip_karyawan: String(selectedGuru.nip_karyawan),
                        catatan_evaluator: catatanEvaluator.trim() || null,
                        detail,
                    }),
                });
            } else {
                // POST /api/pkg/create
                const payload = {
                    nip_karyawan: String(selectedGuru.nip_karyawan),
                    catatan_evaluator: catatanEvaluator.trim() || null,
                    detail,
                };
                response = await fetch(`${API_URL}/pkg/create`, {
                    method: "POST",
                    headers: { ...headers, "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
            }

            const data = await response.json();
            if (!response.ok || !data.status) {
                if (response.status === 422 && data.errors) {
                    const firstError = Object.values(data.errors)[0];
                    throw new Error(Array.isArray(firstError) ? firstError[0] : firstError);
                }
                throw new Error(data.message || "Gagal menyimpan penilaian PKG.");
            }
            
            await alert.success(isDraft ? "Draft PKG berhasil disimpan!" : "Penilaian PKG berhasil di-submit!");
            setShowFormModal(false);
            setSelectedGuru(null);
            setRepairMode(false);
            setRepairSourceId(null);
            setRepairAlasan("");
            fetchGuruList();
        } catch (error) {
            alert.error(error.message || "Terjadi kesalahan sistem.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const openDetail = (item) => {
        setSelectedPkg(item);
        setShowDetailModal(true);
    };

    const handleRetract = async (id_tr_pkg) => {
        const confirmRetract = await alert.confirm({
            title: "Tarik Kembali Penilaian",
            message: "Apakah Anda yakin ingin menarik kembali penilaian ini ke status Menunggu? Data detail nilai akan terhapus dan tugas akan muncul kembali untuk diisi.",
            confirmText: "Ya, Tarik",
        });
        if (!confirmRetract) return;
        
        try {
            const response = await fetch(`${API_URL}/pkg/retract/${id_tr_pkg}`, {
                method: "PUT",
                headers,
            });
            const data = await response.json();
            if (!response.ok || !data.status) {
                throw new Error(data.message || "Gagal menarik kembali penilaian.");
            }
            await alert.success(data.message || "Penilaian berhasil ditarik kembali.");
            fetchGuruList();
        } catch (error) {
            alert.error(error.message);
        }
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case "Divalidasi": return { style: "success", label: "Tervalidasi" };
            case "Ditandatangani": return { style: "primary", label: "Ditandatangani" };
            case "Diajukan": return { style: "success", label: "Diajukan" };
            case "Ditolak":  return { style: "danger", label: "Ditolak" };
            case "Menunggu": return { style: "warning", label: "Menunggu Penilaian" };
            case "Dijadwalkan": return { style: "secondary", label: "Dijadwalkan" };
            default: return { style: "secondary", label: "Draft" };
        }
    };

    if (loading) return <div className="p-4 text-center">Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    // Column configurations for assignments vs general teacher list
    const assignmentColumns = [
        {
            key: "nama_karyawan",
            label: "Nama Guru",
            render: (val, row) => (
                <div>
                    <div className="fw-bold">{row.nama_karyawan || "-"}</div>
                    <div className="text-muted small">{row.nip_karyawan}</div>
                </div>
            )
        },
        {
            key: "tgl_tr_pkg",
            label: "Tanggal Penilaian",
            render: (val) => val ? new Date(val).toLocaleDateString("id-ID") : "-"
        },
        {
            key: "status_tr_pkg",
            label: "Status",
            render: (val) => {
                const statusUI = getStatusStyle(val);
                return (
                    <Badge variant={statusUI.style}>
                        {statusUI.label}
                    </Badge>
                );
            }
        },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            render: (val, row) => {
                const actions = [];
                if (row.status_tr_pkg === "Menunggu") {
                    actions.push({
                        label: "Isi Penilaian",
                        onClick: () => openEvaluationForm(row),
                        color: "var(--brand-primary-500)",
                    });
                }
                if (row.status_tr_pkg === "Ditolak") {
                    actions.push({
                        label: "Perbaiki",
                        onClick: () => openRepairForm(row),
                        color: "var(--error)",
                    });
                }
                if (row.status_tr_pkg !== "Menunggu") {
                    actions.push({
                        label: "Detail",
                        onClick: () => openDetail(row),
                        color: "var(--brand-primary-500)",
                    });
                }
                if (row.status_tr_pkg === "Diajukan") {
                    actions.push({
                        label: "Tarik Kembali",
                        onClick: () => handleRetract(row.id_tr_pkg),
                        color: "var(--error)",
                    });
                }
                return <ActionMenu actions={actions} />;
            }
        }
    ];

    const teacherColumns = [
        {
            key: "nama_karyawan",
            label: "Nama Guru",
            render: (val, row) => (
                <div>
                    <div className="fw-bold">{row.nama_karyawan || "-"}</div>
                    <div className="text-muted small">{row.nip_karyawan}</div>
                </div>
            )
        },
        {
            key: "nip_karyawan",
            label: "NIP",
            align: "center"
        },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            render: (val, row) => {
                const actions = [
                    {
                        label: "Isi Penilaian",
                        onClick: () => openEvaluationForm(row),
                        color: "var(--brand-primary-500)",
                    }
                ];
                return <ActionMenu actions={actions} />;
            }
        }
    ];

    const columnsGuru = guruSource === "my-assignments" ? assignmentColumns : teacherColumns;

    // Filter list on frontend based on status select
    const filteredGuruList = guruList.filter((item) => {
        if (guruSource === "my-assignments" && statusFilter) {
            return item.status_tr_pkg === statusFilter;
        }
        return true;
    });

    return (
        <div style={{ padding: "0" }}>
            {/* Header */}
            {/* <div className="d-flex align-items-center justify-content-between mb-4">
                <div>
                    <h2 className="mb-0" style={{ fontWeight: 700 }}>Penilaian Kinerja Guru (PKG)</h2>
                    <p className="text-muted mb-0">Pilih nama guru untuk membuat penilaian baru menggunakan tombol aksi.</p>
                </div>
            </div> */}

            {/* Guru Selection Section */}
            <div className="mb-4">
                <DataTable
                    title="Pilih Guru yang Akan Dinilai"
                    columns={columnsGuru}
                    data={filteredGuruList}
                    loading={loadingGuru}
                    emptyText={
                        guruSource === "my-assignments"
                            ? "Semua guru yang ditugaskan kepada Anda sudah dievaluasi, atau Anda tidak mendapat jadwal hari ini."
                            : "Tidak ada data guru ditemukan."
                    }
                    searchActions={
                        <SearchInput
                            value={guruFilter}
                            onChange={(val) => {
                                setGuruFilter(val);
                                fetchGuruList(val);
                            }}
                            onSearch={fetchGuruList}
                            placeholder="Cari nama/NIP guru..."
                        />
                    }
                    headerActions={
                        guruSource === "my-assignments" && (
                            <FormSelect
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                options={[
                                    { value: "Menunggu", label: "Menunggu Penilaian" },
                                    { value: "Diajukan", label: "Diajukan" },
                                    { value: "Divalidasi", label: "Divalidasi" },
                                    { value: "Ditandatangani", label: "Ditandatangani" },
                                    { value: "Ditolak", label: "Ditolak" }
                                ]}
                                placeholder="Semua Status"
                                wrapperClassName="mb-0"
                                className="form-select-sm"
                                style={{ minWidth: "150px" }}
                            />
                        )
                    }
                />
            </div>

            {/* Form Modal Penilaian */}
            <Modal
                title={repairMode ? `Perbaiki Penilaian: ${selectedGuru?.nama_karyawan}` : `Buat Penilaian: ${selectedGuru?.nama_karyawan}`}
                show={showFormModal}
                onClose={() => {
                    if (!isSubmitting) {
                        setShowFormModal(false);
                        setSelectedGuru(null);
                        setRepairMode(false);
                        setRepairSourceId(null);
                        setRepairAlasan("");
                    }
                }}
                size="lg"
                footer={
                    <div className="d-flex justify-content-between align-items-center w-100">
                        <small className="text-danger">* Pastikan data diperiksa kembali sebelum dikirim</small>
                        <div className="d-flex gap-2">
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setShowFormModal(false);
                                    setSelectedGuru(null);
                                }}
                                disabled={isSubmitting}
                            >
                                Batal
                            </Button>
                            <Button
                                variant="primary"
                                onClick={() => handleSubmit(false)}
                                disabled={isSubmitting || loadingItems}
                            >
                                Kirim
                            </Button>
                        </div>
                    </div>
                }
            >
                {loadingItems ? (
                    <div className="py-5 text-center text-muted">Memuat data instrumen PKG...</div>
                ) : (
                    <div>
                        {repairMode && repairAlasan && (
                            <div className="alert alert-warning mb-3 py-2 px-3 small">
                                <strong>Alasan Penolakan:</strong> {repairAlasan}
                            </div>
                        )}
                        <p className="text-muted small mb-3">
                            NIP Guru: <strong>{selectedGuru?.nip_karyawan}</strong>. Pilih tingkat kompetensi untuk masing-masing item evaluasi di bawah ini:
                        </p>
                        <div style={{ maxHeight: "400px", overflowY: "auto", paddingRight: "5px" }}>
                            {formRows.map((row, index) => (
                                <FormSelect
                                    key={row.id_mst_pkg}
                                    label={`${index + 1}. ${row.nama_kompetensi_pkg} (${row.jenis_kompetensi_pkg || "-"})`}
                                    value={row.nilai_kompetensi_pkg}
                                    onChange={(e) => handleRowChange(index, "nilai_kompetensi_pkg", e.target.value)}
                                    options={[
                                        { value: "100", label: "Baik Sekali (BS - 100)" },
                                        { value: "75", label: "Baik (B - 75)" },
                                        { value: "50", label: "Cukup (C - 50)" },
                                        { value: "25", label: "Kurang (K - 25)" }
                                    ]}
                                    required
                                    placeholder="-- Pilih Nilai --"
                                    wrapperClassName="mb-3 border-bottom pb-2"
                                />
                            ))}
                        </div>
                        <div className="mt-3">
                            <FormTextarea
                                label="Catatan Evaluator"
                                value={catatanEvaluator}
                                onChange={(e) => setCatatanEvaluator(e.target.value)}
                                placeholder="Tulis catatan penunjang, saran perbaikan, atau hasil observasi secara umum..."
                                rows={3}
                            />
                        </div>
                    </div>
                )}
            </Modal>

            {/* Detail Modal */}
            <DetailPkg
                isOpen={showDetailModal}
                onClose={() => {
                    setShowDetailModal(false);
                    setSelectedPkg(null);
                }}
                idTrPkg={selectedPkg?.id_tr_pkg}
                namaKaryawan={selectedPkg?.nama_karyawan}
                nipKaryawan={selectedPkg?.nip_karyawan}
            />
        </div>
    );
}

export default CreatePkg;
