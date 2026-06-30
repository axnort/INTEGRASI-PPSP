import { useState, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import { fetchAll, fetchMyData } from "../../../api/presensi-karyawan.js";
import FormInput from "../../../components/ui/FormInput.jsx";
import Button from "../../../components/ui/Button.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import CreatePresensiKaryawan from "./CreatePresensiKaryawan.jsx";
import FormTextarea from "../../../components/ui/FormTextarea.jsx";
import CreatePresensiKaryawanModal from "./components/CreatePresensiKaryawanModal.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import ActionMenu from "../../../components/ActionMenu.jsx";

const API_URL =
    import.meta.env.VITE_API_URL ||
    import.meta.env.API_URL ||
    "http://127.0.0.1:8000/api";

const STORAGE_URL =
    import.meta.env.VITE_STORAGE_URL ||
    import.meta.env.STORAGE_URL ||
    "http://127.0.0.1:8000/storage";

const formatDateTime = (value) => {
    if (!value) return "-";
    const normalized = String(value).replace(" ", "T");
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) return String(value);

    return date.toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
    });
};

function DaftarPresensiKaryawan({ isOwnPage = false }) {
    const { user } = useAuth();
    const alert = useAlert();

    const [allData, setAllData] = useState([]);
    const [myData, setMyData] = useState([]);

    const [loadingTable, setLoadingTable] = useState(false);

    const [currentPageAllData, setCurrentPageAllData] = useState(1);

    const [filterData, setFilterData] = useState("");
    const [filterDate, setFilterDate] = useState("");

    const [perPage, setPerPage] = useState(10);
    const [meta, setMeta] = useState(null);

    const [showCreateModal, setShowCreateModal] = useState(false);

    const [showManageModal, setShowManageModal] = useState(false);
    const [selectedData, setSelectedData] = useState(null);

    const userMenus =
        user && Array.isArray(user.menus)
            ? user.menus.map(
                (m) => m.nama_menu
            )
            : [];

    const canUpdate =
        userMenus.includes(
            "presensi_karyawan_update"
        );

    const canDelete =
        userMenus.includes(
            "presensi_karyawan_delete"
        );
    
    const canValidate = userMenus.includes("presensi_karyawan_validasi");
    const canReject = userMenus.includes("presensi_karyawan_reject");

    const getRowNumber = (idx) => {
        if (!meta) return idx + 1;

        return (
            (meta.current_page - 1) *
            meta.per_page +
            idx +
            1
        );
    };

    const getData = async () => {
        try {
            setLoadingTable(true);

            const response = !isOwnPage
                ? await fetchAll(
                    currentPageAllData,
                    perPage,
                    filterData,
                    filterDate
                )
                : await fetchMyData(
                    currentPageAllData,
                    perPage,
                    filterDate
                );

            const responseBody =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    responseBody.message
                );
            }

            const items =
                responseBody.data.items || [];

            const pagination =
                responseBody.data.pagination;

            const mappedMeta = {
                current_page:
                    pagination.currentPage,
                last_page:
                    pagination.lastPage,
                per_page:
                    pagination.perPage,
                total:
                    pagination.total,
            };

            if (!isOwnPage) {
                setAllData(items);
            } else {
                setMyData(items);
            }

            setMeta(mappedMeta);
        } catch (error) {
            console.error(error);
        } finally {
            setLoadingTable(false);
        }
    };

    useEffect(() => {
        getData();
    }, [
        currentPageAllData,
        perPage,
        filterData,
        filterDate,
        isOwnPage,
    ]);

    const columns = [
        {
            key: "row_number",
            label: "#",
            align: "center",
            sortable: false,
            render: (_, __, idx) =>
                getRowNumber(idx),
        },
        {
            key: "nama_karyawan",
            label: "Nama Karyawan",
            sortable: true,
            render: (_, item) =>
                item.karyawan
                    ?.nama_karyawan || "-",
        },
        {
            key: "nip_karyawan",
            label: "NIP",
            sortable: true,
            render: (_, item) =>
                item.karyawan
                    ?.nip_karyawan || "-",
        },
        {
            key: "waktu_masuk",
            label: "Masuk",
            render: (val) => formatDateTime(val) || "-",
        },
        {
            key: "waktu_keluar",
            label: "Keluar",
            render: (val) => formatDateTime(val) || "-",
        },
        {
            key: "status_presensi_karyawan",
            label: "Status",
            render: (val) => {
                const badgeColors = {
                    'Menunggu': 'bg-warning',
                    'Divalidasi': 'bg-primary',
                    'Ditolak': 'bg-danger'
                };

                const colorClass = badgeColors[val] || 'bg-secondary';

                return (
                    <span className={`badge ${colorClass}`}>
                        {val}
                    </span>
                );
            },
        },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            sortable: false,
            render: (_, item) => {
                const actions = [];
                if (!isOwnPage) {
                    if (canUpdate) {
                        actions.push({
                            label: "Ubah",
                            onClick: () => openManageModal(item),
                            color: "var(--brand-primary-500)",
                        });
                    }
                    if (canDelete) {
                        actions.push({
                            label: "Hapus",
                            onClick: () => handleDelete(item),
                            color: "var(--text-alert)",
                        });
                    }
                    if (canValidate) {
                        actions.push({
                            label: "Validasi",
                            onClick: () => handleValidate(item),
                            color: "var(--text-success-500)",
                        });
                    }
                    if (canReject) {
                        actions.push({
                            label: "Tolak",
                            onClick: () => handleReject(item),
                            color: "var(--text-alert)",
                        });
                    }
                }
                
                if (item.foto_presensi || item.link_foto_presensi) {
                    actions.push({
                        label: "Download Bukti",
                        onClick: () => handleDownloadBukti(item),
                        color: "var(--success)",
                    });
                }

                if (actions.length === 0) return "-";

                return (
                    <div onClick={(e) => e.stopPropagation()}>
                        <ActionMenu actions={actions} />
                    </div>
                );
            }
        }
    ];

    const openManageModal = (item) => {
        setSelectedData(item);
        setShowManageModal(true);
    };

    const handleDownloadBukti = async (item) => {
        const fotoPath = item.foto_presensi || item.link_foto_presensi;
        if (!fotoPath) {
            alert.error("Tidak ada file bukti presensi untuk data ini.");
            return;
        }

        const alertId = alert.info("Mengunduh bukti presensi... Harap tunggu.", { duration: 0 });
        try {
            const token = localStorage.getItem("token");
            const fileUrl = fotoPath.startsWith('http') ? fotoPath : `${STORAGE_URL.replace(/\/$/, '')}/${fotoPath.replace(/^\//, '')}`;
            
            const response = await fetch(fileUrl, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!response.ok) {
                throw new Error("Gagal mengunduh file bukti.");
            }

            const blob = await response.blob();
            const objectUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = objectUrl;
            
            const extension = fotoPath.split('.').pop() || 'jpg';
            const filename = `bukti_presensi_${item.karyawan?.nip_karyawan || item.nip_karyawan}_${item.waktu_masuk?.split(' ')[0] || 'data'}.${extension}`;
            
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(objectUrl);

            alert.dismiss(alertId);
            alert.success("Bukti presensi berhasil diunduh.");
        } catch (error) {
            alert.dismiss(alertId);
            alert.error(error.message || "Gagal mengunduh file bukti.");
        }
    };

    const handleDelete = async (item) => {
        const confirmed = await alert.confirm({
            title: "Hapus Presensi",
            message: "Apakah Anda yakin ingin menghapus presensi ini?",
            confirmText: "Ya, Hapus",
            cancelText: "Batal",
            confirmClassName: "btn-danger",
        });

        if (!confirmed) return;

        try {
            const response = await fetch(
                `${API_URL}/presensi-karyawan/${item.id_presensi_karyawan}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${localStorage.getItem(
                            "token"
                        )}`,
                        Accept: "application/json",
                    },
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message);
            }

            alert.success(
                result.message ||
                    "Data berhasil dihapus"
            );

            getData();
        } catch (error) {
            alert.error(error.message);
        }
    };

    const validate = async (item) => {
        const response = await fetch(`${API_URL}/presensi-karyawan/validate/${item.id_presensi_karyawan}`, {
            method: "PUT",
            headers: {
                Authorization: `Bearer ${localStorage.getItem(
                    "token"
                )}`,
                Accept: "application/json",
            },
        });

        const responseBody = await response.json();

        if (response.ok) {
            await alert.success(responseBody.message);
        } else {
            await alert.error(responseBody.message);
        }
    }

    const handleValidate = async (item) => {
        const confirm = await alert.confirm({
            title: "Validasi",
            subtitle: "Yakin ingin memvalidasi data ini?",
            confirmText: "Ya, Validasi",
            confirmClassName: "btn-primary"
        })

        if (!confirm) return;
        
        const response = await validate(item);
        await getData();
    }

    const reject = async (item) => { 
        const response = await fetch(`${API_URL}/presensi-karyawan/reject/${item.id_presensi_karyawan}`, {
            method: "PUT",
            headers: {
                Authorization: `Bearer ${localStorage.getItem(
                    "token"
                )}`,
                Accept: "application/json",
            },
        });

        const responseBody = await response.json();

        if (response.ok) {
            await alert.success(responseBody.message);
        } else {
            await alert.error(responseBody.message);
        }
    }

    const handleReject = async (item) => {
        const confirm = await alert.confirm({
            title: "Validasi",
            subtitle: "Yakin ingin menolak data ini?",
            confirmText: "Ya, Tolak",
            confirmClassName: "btn-primary"
        })

        if (!confirm) return;
        
        const response = await reject(item);
        await getData();
    }

    return (
        <>
            {!isOwnPage && (
                <DataTable
                    title="Daftar Presensi Karyawan"
                    data={allData}
                    columns={columns}
                    loading={loadingTable}
                    sort={false}
                    meta={meta}
                    onPageChange={(page) =>
                        setCurrentPageAllData(page)
                    }
                    onPageSizeChange={(size) => {
                        setPerPage(size);
                        setCurrentPageAllData(1);
                    }}
                    searchActions={
                        <SearchInput
                            placeholder="Cari NIP atau Nama Karyawan..."
                            value={filterData}
                            onChange={setFilterData}
                            onSearch={() => {
                                setCurrentPageAllData(1);
                                getData();
                            }}
                        />
                    }
                    headerActions={
                        <div className="flex flex-wrap align-items-center gap-2">
                            <Button variant="primary" size="sm" onClick={() => setShowCreateModal(true)}>Presensi</Button>
                            <FormInput 
                                type="date"
                                placeholder="Tanggal Masuk"
                                value={filterDate}
                                onChange={(e) =>
                                    setFilterDate(
                                        e.target.value
                                    )
                                }
                                wrapperClassName=""
                            />
                        </div>
                    }
                />
            )}

            {isOwnPage && (
                <DataTable
                    title="Presensi Saya"
                    data={myData}
                    columns={columns}
                    loading={loadingTable}
                    sort={false}
                    meta={meta}
                    onPageChange={(page) =>
                        setCurrentPageAllData(page)
                    }
                    onPageSizeChange={(size) => {
                        setPerPage(size);
                        setCurrentPageAllData(1);
                    }}
                    headerActions={
                        <FormInput 
                            type="date"
                            placeholder="Tanggal Masuk"
                            value={filterDate}
                            onChange={(e) =>
                                setFilterDate(
                                    e.target.value
                                )
                            }
                            wrapperClassName=""
                        />
                    }
                />
            )}

            {/* CREATE MODAL */}
            {
                showCreateModal && (
                    <CreatePresensiKaryawanModal isOpen={showCreateModal} onClose={() => {
                        setShowCreateModal(false);
                    }} onSuccess={() => {
                        setShowCreateModal(false);
                        getData();
                    }} />
                )
            }

            {/* EDIT MODAL */}
            {
                showManageModal && (
                    <CreatePresensiKaryawanModal
                        isOpen={showManageModal}
                        editingData={selectedData}
                        canUpdate={true}
                        onClose={() => {
                            setShowManageModal(false);
                            setSelectedData(null);
                        }}
                        onSuccess={() => {
                            setShowManageModal(false);
                            setSelectedData(null);
                            getData();
                        }}
                    />
                )
            }
        </>
    );
}

export default DaftarPresensiKaryawan;