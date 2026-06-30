import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import DataTable from "../../components/ui/DataTable.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import Button from "../../components/ui/Button.jsx";
import Modal from "../../components/ui/Modal.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { getKaryawan } from "../../api/karyawan-api.js";
import {
    getAllSchedule,
    updateSingleSchedule,
    createManualSchedule,
    deleteSchedule,
    getAvailableEvaluator,
    getJadwalGuru
} from "../../api/pkg-api.js";

const formatDateTime = (value) => {
    if (!value) return "-";
    const normalized = String(value).replace(" ", "T");
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) return String(value);

    return date.toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
};

function PkgAllSchedule() {
    const { user, loading: authLoading } = useAuth();
    const alert = useAlert();

    // Permissions
    const hasAccess = (menuName) => {
        if (!user || !user.menus) return false;
        return user.menus.some((m) => m.nama_menu === menuName);
    };

    const canCreate = hasAccess("create_manual_schedule");
    const canUpdate = hasAccess("update_single_schedule");
    const canDelete = hasAccess("delete_schedule");

    // Table state
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [meta, setMeta] = useState(null);

    // Filters
    const [searchValue, setSearchValue] = useState("");
    const [appliedFilter, setAppliedFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    // Options lists
    const [karyawanOptions, setKaryawanOptions] = useState([]);
    const [karyawanMap, setKaryawanMap] = useState({});

    // Modals
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedData, setSelectedData] = useState(null);

    // Forms
    const [errors, setErrors] = useState({});
    const [createForm, setCreateForm] = useState({
        nip_karyawan: "",
        id_tr_jadwal: "",
        nip_penilai_pertama: "",
        nip_penilai_kedua: "",
    });
    const [editForm, setEditForm] = useState({
        nip_karyawan: "",
        id_tr_jadwal: "",
        nip_penilai: "",
    });

    // Dynamic selects for Create Modal
    const [jadwalGuruList, setJadwalGuruList] = useState([]);
    const [evaluatorsList, setEvaluatorsList] = useState([]);

    // Dynamic selects for Edit Modal
    const [editJadwalGuruList, setEditJadwalGuruList] = useState([]);
    const [editEvaluatorsList, setEditEvaluatorsList] = useState([]);

    // Fetch initial options
    useEffect(() => {
        const fetchKaryawan = async () => {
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
                setKaryawanOptions(
                    list.map((item) => ({
                        value: item.nip_karyawan,
                        label: `${item.nama_karyawan} (${item.nip_karyawan})`,
                    }))
                );
                const map = {};
                list.forEach((item) => {
                    if (item.nip_karyawan) {
                        map[item.nip_karyawan] = item.nama_karyawan;
                    }
                });
                setKaryawanMap(map);
            } catch (err) {
                console.error("Gagal mengambil daftar karyawan", err);
            }
        };

        if (user) {
            fetchKaryawan();
        }
    }, [user]);

    // Main Fetch
    const fetchData = async () => {
        setLoading(true);
        try {
            const res = await getAllSchedule({
                filter: appliedFilter,
                status: statusFilter,
                page: currentPage,
                per_page: perPage,
                perPage: perPage,
            });

            let items = [];
            let lastPage = 1;
            let total = 0;

            if (res?.data) {
                const payload = res.data;
                if (payload.items && Array.isArray(payload.items)) {
                    items = payload.items;
                    if (payload.pagination) {
                        lastPage = payload.pagination.last_page || 1;
                        total = payload.pagination.total || items.length;
                    } else {
                        lastPage = payload.last_page || 1;
                        total = payload.total || items.length;
                    }
                } else if (Array.isArray(payload)) {
                    const inner = payload[0];
                    if (inner && Array.isArray(inner.data)) {
                        items = inner.data;
                        lastPage = inner.last_page || 1;
                        total = inner.total || items.length;
                    } else {
                        items = payload;
                        total = payload.length;
                    }
                } else if (payload.data && Array.isArray(payload.data)) {
                    items = payload.data;
                    lastPage = payload.last_page || 1;
                    total = payload.total || items.length;
                } else {
                    items = [];
                }
            }

            setData(items);
            setMeta({
                current_page: currentPage,
                last_page: lastPage,
                per_page: perPage,
                total: total,
            });
        } catch (err) {
            console.error(err);
            alert.error(err.message || "Gagal memuat jadwal.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user) {
            fetchData();
        }
    }, [user, currentPage, perPage, appliedFilter, statusFilter]);

    // Create Modal dynamic updates
    const handleCreateGuruChange = async (e) => {
        const nip = e.target.value;
        setCreateForm((prev) => ({
            ...prev,
            nip_karyawan: nip,
            id_tr_jadwal: "",
            nip_penilai_pertama: "",
            nip_penilai_kedua: "",
        }));
        setJadwalGuruList([]);
        setEvaluatorsList([]);
        setErrors({});

        if (nip) {
            try {
                const res = await getJadwalGuru(nip);
                setJadwalGuruList(res?.data || []);
            } catch (err) {
                alert.error(err.message || "Gagal memuat jadwal guru.");
            }
        }
    };

    const handleCreateJadwalChange = async (e) => {
        const idJadwal = e.target.value;
        setCreateForm((prev) => ({
            ...prev,
            id_tr_jadwal: idJadwal,
            nip_penilai_pertama: "",
            nip_penilai_kedua: "",
        }));
        setEvaluatorsList([]);
        setErrors({});

        if (idJadwal) {
            try {
                const res = await getAvailableEvaluator(idJadwal);
                setEvaluatorsList(res?.data || []);
            } catch (err) {
                alert.error(err.message || "Gagal memuat evaluator tersedia.");
            }
        }
    };

    // Actions
    const handleCreateSubmit = async () => {
        setErrors({});

        if (!createForm.nip_karyawan) {
            setErrors({ nip_karyawan: "Guru yang dinilai harus dipilih" });
            return alert.error("Guru yang dinilai harus dipilih");
        }
        if (!createForm.id_tr_jadwal) {
            setErrors({ id_tr_jadwal: "Jadwal harus dipilih" });
            return alert.error("Jadwal harus dipilih");
        }
        if (!createForm.nip_penilai_pertama) {
            setErrors({ nip_penilai_pertama: "Penilai pertama harus dipilih" });
            return alert.error("Penilai pertama harus dipilih");
        }
        if (!createForm.nip_penilai_kedua) {
            setErrors({ nip_penilai_kedua: "Penilai kedua harus dipilih" });
            return alert.error("Penilai kedua harus dipilih");
        }
        if (createForm.nip_penilai_pertama === createForm.nip_penilai_kedua) {
            setErrors({ nip_penilai_kedua: "Penilai pertama dan kedua tidak boleh sama" });
            return alert.error("Penilai pertama dan kedua tidak boleh sama");
        }

        const confirm = await alert.confirm({
            title: "Tambah Jadwal",
            message: "Apakah Anda yakin ingin menyimpan jadwal manual ini?",
            confirmText: "Ya, Simpan",
            confirmClassName: "btn-primary",
        });
        if (!confirm) return;

        const selectedJadwal = jadwalGuruList.find(
            (item) => String(item.id_tr_jadwal) === String(createForm.id_tr_jadwal)
        );
        const rawDate = selectedJadwal?.tgl_jadwal || "";
        const formattedDate = rawDate ? String(rawDate).split("T")[0].split(" ")[0] : "";

        try {
            const payload = {
                nip_guru_dinilai: createForm.nip_karyawan,
                id_tr_jadwal: createForm.id_tr_jadwal,
                nip_penilai_1: createForm.nip_penilai_pertama,
                nip_penilai_2: createForm.nip_penilai_kedua,
                tgl_tr_pkg: formattedDate,
            };
            const res = await createManualSchedule(payload);
            await alert.success(res.message || "Jadwal berhasil ditambahkan");
            setShowCreateModal(false);
            setCreateForm({
                nip_karyawan: "",
                id_tr_jadwal: "",
                nip_penilai_pertama: "",
                nip_penilai_kedua: "",
            });
            fetchData();
        } catch (err) {
            console.error(err);
            if (err.data && err.data.errors) {
                setErrors(err.data.errors);
            }
            alert.error(err.message || "Gagal menyimpan jadwal.");
        }
    };

    const openEditModal = async (item) => {
        setSelectedData(item);
        setEditJadwalGuruList([]);
        setEditEvaluatorsList([]);

        const nip = item.nip_karyawan;
        const currentEvaluator = item.nip_evaluator_pkg || "";
        const rawDate = item.tgl_tr_pkg || item.tanggal_penilaian || item.tgl_jadwal || item.tgl_penilaian || "";
        const formattedDate = rawDate ? String(rawDate).split("T")[0].split(" ")[0] : "";

        setEditForm({
            nip_karyawan: nip,
            id_tr_jadwal: "",
            nip_penilai: "",
        });
        setErrors({});
        setShowEditModal(true);

        if (nip) {
            try {
                const res = await getJadwalGuru(nip, formattedDate);
                const schedules = res?.data || [];
                setEditJadwalGuruList(schedules);

                if (schedules.length > 0) {
                    const foundSchedule = schedules.find(x => {
                        if (!x.tgl_jadwal) return false;
                        const xDateStr = String(x.tgl_jadwal).split("T")[0].split(" ")[0];
                        return xDateStr === formattedDate;
                    });
                    const selectedSchedule = foundSchedule || schedules[0];
                    const idJadwal = selectedSchedule.id_tr_jadwal;

                    setEditForm(prev => ({
                        ...prev,
                        id_tr_jadwal: idJadwal
                    }));

                    const evRes = await getAvailableEvaluator(idJadwal);
                    const evaluators = evRes?.data || [];
                    setEditEvaluatorsList(evaluators);

                    const foundEvaluator = evaluators.find(x => x.nip_karyawan === currentEvaluator);
                    const selectedEvaluatorNip = foundEvaluator ? foundEvaluator.nip_karyawan : (evaluators[0]?.nip_karyawan || "");

                    setEditForm(prev => ({
                        ...prev,
                        nip_penilai: selectedEvaluatorNip
                    }));
                }
            } catch (err) {
                alert.error(err.message || "Gagal memuat jadwal atau evaluator.");
            }
        }
    };

    const handleEditJadwalChange = async (e) => {
        const idJadwal = e.target.value;
        setEditForm((prev) => ({
            ...prev,
            id_tr_jadwal: idJadwal,
            nip_penilai: "",
        }));
        setEditEvaluatorsList([]);

        if (idJadwal) {
            try {
                const res = await getAvailableEvaluator(idJadwal);
                const evaluators = res?.data || [];
                setEditEvaluatorsList(evaluators);
                
                if (evaluators.length > 0) {
                    setEditForm(prev => ({
                        ...prev,
                        nip_penilai: evaluators[0]?.nip_karyawan || ""
                    }));
                }
            } catch (err) {
                alert.error(err.message || "Gagal memuat evaluator tersedia.");
            }
        }
    };

    const handleUpdateSubmit = async () => {
        setErrors({});

        if (!editForm.id_tr_jadwal) {
            setErrors({ id_tr_jadwal: "Tanggal penilaian harus dipilih" });
            return alert.error("Tanggal penilaian harus dipilih");
        }
        if (!editForm.nip_penilai) {
            setErrors({ nip_penilai: "Penilai harus dipilih" });
            return alert.error("Penilai harus dipilih");
        }

        const confirm = await alert.confirm({
            title: "Ubah Jadwal",
            message: "Apakah Anda yakin ingin mengubah jadwal ini?",
            confirmText: "Ya, Simpan",
            confirmClassName: "btn-primary",
        });
        if (!confirm) return;

        try {
            const selectedSchedule = editJadwalGuruList.find(x => String(x.id_tr_jadwal) === String(editForm.id_tr_jadwal));
            const rawDate = selectedSchedule?.tgl_jadwal || "";
            const formattedDate = rawDate ? String(rawDate).split("T")[0].split(" ")[0] : "";

            const idTrPkg = selectedData.id || selectedData.id_tr_pkg;
            const payload = {
                tanggal: formattedDate,
                nip_penilai: editForm.nip_penilai,
            };
            const res = await updateSingleSchedule(idTrPkg, payload);
            await alert.success(res.message || "Jadwal berhasil diperbarui");
            setShowEditModal(false);
            fetchData();
        } catch (err) {
            console.error(err);
            if (err.data && err.data.errors) {
                setErrors(err.data.errors);
            }
            alert.error(err.message || "Gagal mengubah data.");
        }
    };

    const handleDelete = async (row) => {
        const guruName = karyawanMap[row.nip_karyawan] || row.guru_dinilai?.nama_karyawan || row.nama_karyawan || row.nip_karyawan || "";
        const confirm = await alert.confirm({
            title: "Hapus Jadwal",
            message: `Apakah Anda yakin ingin menghapus jadwal untuk guru ${guruName}?`,
            confirmText: "Ya, Hapus",
            confirmClassName: "btn-danger",
        });
        if (!confirm) return;

        try {
            const idTrPkg = row.id || row.id_tr_pkg;
            const res = await deleteSchedule(idTrPkg);
            await alert.success(res.message || "Jadwal berhasil dihapus");
            fetchData();
        } catch (err) {
            console.error(err);
            alert.error(err.message || "Gagal menghapus jadwal.");
        }
    };

    // Columns definition
    const columns = [
        {
            key: "tanggal_penilaian",
            label: "Tanggal Penilaian",
            render: (val, row) => {
                const dateVal = row.tgl_tr_pkg || row.tanggal_penilaian || row.tgl_jadwal || row.tgl_penilaian;
                return formatDateTime(dateVal);
            },
        },
        {
            key: "nama_karyawan",
            label: "Nama Karyawan",
            render: (val, row) => {
                const nip = row.nip_karyawan;
                return karyawanMap[nip] || row.guru_dinilai?.nama_karyawan || row.nama_karyawan || nip || "-";
            },
        },
        {
            key: "evaluator",
            label: "Evaluator",
            render: (val, row) => {
                const evaluatorName = karyawanMap[row.nip_evaluator_pkg] || row.nip_evaluator_pkg || "";
                const p1 = row.penilai_1?.nama_karyawan || row.nama_penilai_pertama || "";
                const p2 = row.penilai_2?.nama_karyawan || row.nama_penilai_kedua || "";
                return (
                    <div className="d-flex gap-1 flex-wrap">
                        {evaluatorName && <Badge variant="primary">{evaluatorName}</Badge>}
                        {!evaluatorName && p1 && <Badge variant="primary">{p1}</Badge>}
                        {p2 && <Badge variant="warning">{p2}</Badge>}
                        {!evaluatorName && !p1 && !p2 && "-"}
                    </div>
                );
            },
        },
        {
            key: "status_tr_pkg",
            label: "Status",
            render: (val, row) => {
                const status = row.status_tr_pkg || "-";
                let variant = "secondary";
                if (status === "Divalidasi") variant = "primary";
                else if (status === "Ditandatangani") variant = "success";
                else if (status === "Dijadwalkan") variant = "secondary";
                else if (status === "Ditolak") variant = "danger";
                else if (status === "Diajukan") variant = "success";
                else if (status === "Menunggu") variant = "warning";
                return <Badge variant={variant}>{status}</Badge>;
            },
        },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            render: (_, row) => {
                const actions = [];
                if (canUpdate) {
                    actions.push({
                        label: "Ubah",
                        onClick: () => openEditModal(row),
                        color: "var(--brand-primary-500)",
                    });
                }
                if (canDelete) {
                    actions.push({
                        label: "Hapus",
                        onClick: () => handleDelete(row),
                        color: "var(--error)",
                    });
                }
                return (
                    <div onClick={(e) => e.stopPropagation()}>
                        <ActionMenu actions={actions} />
                    </div>
                );
            },
        },
    ];

    if (authLoading) return <div>Memuat...</div>;

    return (
        <>
            <DataTable
                title="Semua Jadwal Penilaian Kinerja Guru"
                columns={columns}
                data={data}
                loading={loading}
                emptyText="Belum ada jadwal penilaian yang dibuat."
                meta={meta}
                onPageChange={setCurrentPage}
                onPageSizeChange={(size) => {
                    setPerPage(size);
                    setCurrentPage(1);
                }}
                searchActions={
                    <SearchInput
                        value={searchValue}
                        onChange={setSearchValue}
                        onSearch={(val) => {
                            setAppliedFilter(val);
                            setCurrentPage(1);
                        }}
                        placeholder="Cari guru..."
                    />
                }
                headerActions={
                    <div className="d-flex flex-wrap align-items-center gap-2">
                        {canCreate && (
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={() => {
                                    setErrors({});
                                    setCreateForm({
                                        nip_karyawan: "",
                                        id_tr_jadwal: "",
                                        nip_penilai_pertama: "",
                                        nip_penilai_kedua: "",
                                    });
                                    setJadwalGuruList([]);
                                    setEvaluatorsList([]);
                                    setShowCreateModal(true);
                                }}
                            >
                                + Tambah Jadwal
                            </Button>
                        )}
                        <FormSelect
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setCurrentPage(1);
                            }}
                            options={[
                                { value: "Dijadwalkan", label: "Dijadwalkan" },
                                { value: "Menunggu", label: "Menunggu" },
                                { value: "Divalidasi", label: "Divalidasi" },
                                { value: "Ditandatangani", label: "Ditandatangani" },
                                { value: "Ditolak", label: "Ditolak" },
                                { value: "Diajukan", label: "Diajukan" },
                            ]}
                            placeholder="Semua Status"
                            wrapperClassName="mb-0"
                            className="form-select-sm"
                            style={{ minWidth: "150px" }}
                        />
                    </div>
                }
            />

            {/* Create Manual Schedule Modal */}
            <Modal
                title="Buat Jadwal Manual PKG"
                show={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                footer={
                    <div className="d-flex justify-content-end gap-2 w-100">
                        <Button variant="outline" onClick={() => setShowCreateModal(false)}>
                            Batal
                        </Button>
                        <Button variant="primary" onClick={handleCreateSubmit}>
                            Simpan
                        </Button>
                    </div>
                }
            >
                <div className="row">
                    <div className="col-12">
                        <FormSelect
                            label="Guru yang Dinilai"
                            value={createForm.nip_karyawan}
                            onChange={handleCreateGuruChange}
                            options={karyawanOptions}
                            error={errors.nip_karyawan}
                            required
                        />
                    </div>
                    <div className="col-12">
                        <FormSelect
                            label="Jadwal Mengajar Guru"
                            value={createForm.id_tr_jadwal}
                            onChange={handleCreateJadwalChange}
                            options={jadwalGuruList.map((item) => ({
                                value: item.id_tr_jadwal,
                                label: `${formatDateTime(item.tgl_jadwal)} (${
                                    item.jam_mulai_mapel
                                } - ${item.jam_selesai_mapel})`,
                            }))}
                            disabled={!createForm.nip_karyawan}
                            error={errors.id_tr_jadwal}
                            required
                        />
                    </div>
                    <div className="col-12">
                        <FormSelect
                            label="Penilai Pertama (Evaluator 1)"
                            value={createForm.nip_penilai_pertama}
                            onChange={(e) =>
                                setCreateForm((prev) => ({
                                    ...prev,
                                    nip_penilai_pertama: e.target.value,
                                }))
                            }
                            options={evaluatorsList.map((item) => ({
                                value: item.nip_karyawan,
                                label: item.nama_karyawan,
                            }))}
                            disabled={!createForm.id_tr_jadwal}
                            error={errors.nip_penilai_pertama}
                            required
                        />
                    </div>
                    <div className="col-12">
                        <FormSelect
                            label="Penilai Kedua (Evaluator 2)"
                            value={createForm.nip_penilai_kedua}
                            onChange={(e) =>
                                setCreateForm((prev) => ({
                                    ...prev,
                                    nip_penilai_kedua: e.target.value,
                                }))
                            }
                            options={evaluatorsList
                                .filter((item) => item.nip_karyawan !== createForm.nip_penilai_pertama)
                                .map((item) => ({
                                    value: item.nip_karyawan,
                                    label: item.nama_karyawan,
                                }))}
                            disabled={!createForm.id_tr_jadwal}
                            error={errors.nip_penilai_kedua}
                            required
                        />
                    </div>
                </div>
            </Modal>

            {/* Update Schedule Modal */}
            <Modal
                title={`Ubah Jadwal PKG ${
                    karyawanMap[selectedData?.nip_karyawan] ||
                    selectedData?.guru_dinilai?.nama_karyawan ||
                    selectedData?.nama_karyawan ||
                    ""
                }`}
                show={showEditModal}
                onClose={() => setShowEditModal(false)}
                footer={
                    <div className="d-flex justify-content-end gap-2 w-100">
                        <Button variant="outline" onClick={() => setShowEditModal(false)}>
                            Batal
                        </Button>
                        <Button variant="primary" onClick={handleUpdateSubmit}>
                            Simpan
                        </Button>
                    </div>
                }
            >
                <div className="row">
                    <div className="col-12">
                        <FormSelect
                            label="Guru yang Dinilai"
                            value={editForm.nip_karyawan}
                            options={karyawanOptions}
                            disabled
                        />
                    </div>
                    <div className="col-12">
                        <FormSelect
                            label="Tanggal Penilaian"
                            value={editForm.id_tr_jadwal}
                            onChange={handleEditJadwalChange}
                            options={editJadwalGuruList.map((item) => ({
                                value: item.id_tr_jadwal,
                                label: `${formatDateTime(item.tgl_jadwal)} (${
                                    item.jam_mulai_mapel
                                } - ${item.jam_selesai_mapel})`,
                            }))}
                            error={errors.id_tr_jadwal || errors.tanggal}
                            required
                        />
                    </div>
                    <div className="col-12">
                        <FormSelect
                            label="Penilai (Evaluator)"
                            value={editForm.nip_penilai}
                            onChange={(e) =>
                                setEditForm((prev) => ({
                                    ...prev,
                                    nip_penilai: e.target.value,
                                }))
                            }
                            options={editEvaluatorsList.map((item) => ({
                                value: item.nip_karyawan,
                                label: item.nama_karyawan,
                            }))}
                            error={errors.nip_penilai}
                            required
                        />
                    </div>
                </div>
            </Modal>
        </>
    );
}

export default PkgAllSchedule;
