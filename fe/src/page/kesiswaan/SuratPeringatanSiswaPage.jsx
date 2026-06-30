import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router";
import ActionMenu from "../../components/ActionMenu.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import {
    deleteSuratPeringatanSiswa,
    exportSuratPeringatanSiswaPdf,
    getSuratPeringatanSiswa,
    getSuratPeringatanSiswaDetail,
    updateSuratPeringatanSiswa,
} from "../../api/kesiswaan/surat-peringatan-siswa-api.js";
import SuratPeringatanSiswaFormModal from "../../components/kesiswaan/SuratPeringatanSiswaFormModal.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Button from "../../components/ui/Button.jsx";
import telephoneIconUrl from "../../assets/kesiswaan/telephone_black.png";
import mailIconUrl from "../../assets/kesiswaan/mail_black.png";
import webIconUrl from "../../assets/kesiswaan/web_black.png";
import signatureImageUrl from "../../assets/kesiswaan/TTD.png";

const STATUS_LABELS = {
    DRAFT: "Draft",
    "BELUM CETAK": "Belum Cetak",
    "BERHASIL CETAK": "Berhasil Cetak",
};

const statusBadgeClass = (status) => {
    if (status === "BERHASIL CETAK") return "badge text-bg-success";
    if (status === "BELUM CETAK") return "badge text-bg-warning";
    return "badge text-bg-secondary";
};

const formatDate = (value) => {
    if (!value) return "-";

    return new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(new Date(value));
};

const formatTanggalSurat = (value) => {
    const date = value ? new Date(value) : new Date();
    return new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    }).format(date);
};

const isFinalWarningLevel = (level) => {
    const numericLevel = Number.parseInt(level, 10);
    return Number.isFinite(numericLevel) && numericLevel >= 3;
};

const resolveNextLevel = (level) => {
    const numericLevel = Number.parseInt(level, 10);
    if (!Number.isFinite(numericLevel)) return "II";
    return String(numericLevel + 1);
};

const SuratPeringatanSiswaPage = () => {
    const { user, loading } = useAuth();
    const alert = useAlert();

    const [rows, setRows] = useState([]);
    const [filters, setFilters] = useState({});
    const [isLoading, setIsLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [status, setStatus] = useState("");
    const [tingkatSurat, setTingkatSurat] = useState("");
    const [kodeKelas, setKodeKelas] = useState("");
    const [meta, setMeta] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [selectedDetail, setSelectedDetail] = useState(null);
    const [isDetailLoading, setIsDetailLoading] = useState(false);
    const [previewItem, setPreviewItem] = useState(null);
    const [isPrinting, setIsPrinting] = useState(false);

    const userMenus = user && Array.isArray(user.menus) ? user.menus.map((menu) => menu.nama_menu) : [];
    const canCreate = userMenus.includes("surat_peringatan_siswa_create");
    const canUpdate = userMenus.includes("surat_peringatan_siswa_update");
    const canDelete = userMenus.includes("surat_peringatan_siswa_delete");
    const canExport = userMenus.includes("surat_peringatan_siswa_export");

    const fetchData = useCallback(async () => {
        setIsLoading(true);

        try {
            const response = await getSuratPeringatanSiswa({
                page,
                per_page: perPage,
                search: searchQuery,
                status,
                tingkat_surat: tingkatSurat,
                kode_kelas: kodeKelas,
            });

            setRows(response.data);
            setMeta(response.meta);
            setFilters(response.filters);
        } catch (error) {
            alert.error(error.message || "Gagal memuat surat peringatan siswa.");
        } finally {
            setIsLoading(false);
        }
    }, [alert, kodeKelas, page, perPage, searchQuery, status, tingkatSurat]);

    useEffect(() => {
        if (user) {
            fetchData();
        }
    }, [fetchData, user]);

    const sortedRows = useMemo(() => {
        if (!sortConfig.key) return rows;

        return [...rows].sort((a, b) => {
            const sortValue = {
                row_number: (item) => rows.indexOf(item),
                siswa: (item) => item.siswa?.NAMA_SISWA_TETAP || "",
                kelas: (item) => item.kelas?.KODE_KELAS || "",
                tahun_ajaran: (item) => `${item.tahun_ajaran?.TA || ""} ${item.tahun_ajaran?.SEMESTER || ""}`,
            }[sortConfig.key];

            let aValue = sortValue ? sortValue(a) : a[sortConfig.key];
            let bValue = sortValue ? sortValue(b) : b[sortConfig.key];

            if (aValue === null || aValue === undefined) aValue = "";
            if (bValue === null || bValue === undefined) bValue = "";
            if (typeof aValue === "string") aValue = aValue.toLowerCase();
            if (typeof bValue === "string") bValue = bValue.toLowerCase();

            if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
            if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
            return 0;
        });
    }, [rows, sortConfig]);

    const statusOptions = (filters.status || []).map((item) => ({
        value: item.value,
        label: item.label,
    }));
    const tingkatOptions = (filters.tingkat_surat || []).map((item) => ({
        value: item.value,
        label: item.label,
    }));
    const kelasOptions = (filters.kelas || []).map((item) => ({
        value: item.value,
        label: item.label,
    }));

    const getRowNumber = (index) => {
        const currentPage = meta?.current_page || page;
        const rowsPerPage = meta?.per_page || perPage;
        return ((currentPage - 1) * rowsPerPage) + index + 1;
    };

    const handleSearch = () => {
        setPage(1);
        setSearchQuery(filterInput);
    };

    const handleOpenForm = (item) => {
        setSelectedItem(item);
        setIsFormOpen(true);
    };

    const handleOpenPreview = (item) => {
        if (!item.NOMOR_SURAT) {
            handleOpenForm(item);
            return;
        }

        setPreviewItem(item);
    };

    const handleOpenDetail = async (item) => {
        setSelectedDetail(item);
        setIsDetailOpen(true);
        setIsDetailLoading(true);

        try {
            const response = await getSuratPeringatanSiswaDetail(item.ID_SURAT_PERINGATAN);
            setSelectedDetail(response.data?.data || item);
        } catch (error) {
            alert.error(error.message || "Gagal memuat detail surat peringatan.");
        } finally {
            setIsDetailLoading(false);
        }
    };

    const handleFormSuccess = (message, preparedItem = null) => {
        setIsFormOpen(false);
        setSelectedItem(null);
        setPreviewItem(preparedItem);
        alert.success(message);
        fetchData();
    };

    const handleDelete = async (item) => {
        const confirmed = await alert.confirm({
            title: "Hapus Surat Peringatan",
            message: `Apakah Anda yakin ingin menghapus surat "${item.NOMOR_SURAT}"?`,
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });

        if (!confirmed) return;

        try {
            const response = await deleteSuratPeringatanSiswa(item.ID_SURAT_PERINGATAN);
            alert.success(response.message || "Surat peringatan berhasil dihapus.");
            fetchData();
        } catch (error) {
            alert.error(error.message || "Gagal menghapus surat peringatan.");
        }
    };

    const handlePrintPreview = async () => {
        if (!previewItem?.NOMOR_SURAT) {
            alert.error("Nomor surat belum tersedia.");
            return;
        }

        setIsPrinting(true);

        try {
            await exportSuratPeringatanSiswaPdf(previewItem.ID_SISWA_TETAP || previewItem.siswa?.ID_SISWA_TETAP, {
                nomor_surat: previewItem.NOMOR_SURAT,
            });

            if (previewItem.ID_SURAT_PERINGATAN > 0 && previewItem.STATUS_SURAT !== "BERHASIL CETAK") {
                await updateSuratPeringatanSiswa(previewItem.ID_SURAT_PERINGATAN, {
                    STATUS_SURAT: "BERHASIL CETAK",
                });
            }

            setPreviewItem(null);
            alert.success("Surat peringatan berhasil dicetak.");
            fetchData();
        } catch (error) {
            alert.error(error.message || "Gagal mencetak surat peringatan.");
        } finally {
            setIsPrinting(false);
        }
    };

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    const columns = [
        {
            key: "row_number",
            label: "#",
            align: "center",
            render: (_, __, index) => getRowNumber(index),
        },
        {
            key: "siswa",
            label: "Siswa",
            render: (value, item) => (
                <div>
                    <div className="fw-semibold">{value?.NAMA_SISWA_TETAP || "-"}</div>
                    <div className="small text-muted">NISN {value?.NISN_SISWA || "-"}</div>
                </div>
            ),
        },
        {
            key: "kelas",
            label: "Kelas",
            align: "center",
            render: (value) => value?.KODE_KELAS || "-",
        },
        {
            key: "TINGKAT_SURAT",
            label: "Tingkat",
            align: "center",
            render: (value) => <span className="badge text-bg-danger">SP {value || "-"}</span>,
        },
        {
            key: "NOMOR_SURAT",
            label: "Nomor Surat",
            render: (value) => value || "-",
        },
        {
            key: "TANGGAL_SURAT",
            label: "Tanggal",
            render: (value) => formatDate(value),
        },
        {
            key: "poin_sp",
            label: "Poin SP",
            align: "center",
            render: (value) => <span className="badge text-bg-warning">{value || 0}</span>,
        },
        {
            key: "STATUS_SURAT",
            label: "Status",
            align: "center",
            render: (value) => <span className={statusBadgeClass(value)}>{STATUS_LABELS[value] || value || "-"}</span>,
        },
        {
            key: "actions",
            label: "Aksi",
            sortable: false,
            align: "center",
            render: (_, item) => (
                <div onClick={(event) => event.stopPropagation()}>
                    <ActionMenu
                        actions={[
                            { label: "Lihat Detail", onClick: () => handleOpenDetail(item), color: "var(--brand-primary-500)" },
                            ...(canExport && (item.NOMOR_SURAT || (item.is_virtual ? canCreate : canUpdate))
                                ? [{ label: "Preview Surat", onClick: () => handleOpenPreview(item), color: "var(--brand-primary-500)" }]
                                : []),
                            ...(!item.is_virtual && canDelete ? [{ label: "Hapus", onClick: () => handleDelete(item), color: "var(--error)" }] : []),
                        ]}
                    />
                </div>
            ),
        },
    ];

    return (
        <>
            <DataTable
                columns={columns}
                data={sortedRows}
                loading={isLoading}
                emptyText="Data surat peringatan siswa tidak ditemukan."
                title="Surat Peringatan Siswa"
                headerActions={(
                    <div className="d-flex flex-wrap align-items-center gap-2">
                        <FormSelect
                            value={status}
                            onChange={(event) => {
                                setStatus(event.target.value);
                                setPage(1);
                            }}
                            options={statusOptions}
                            placeholder="Semua status"
                            wrapperClassName="mb-0"
                            className="form-select-sm"
                            style={{ width: "12rem" }}
                        />
                        <FormSelect
                            value={tingkatSurat}
                            onChange={(event) => {
                                setTingkatSurat(event.target.value);
                                setPage(1);
                            }}
                            options={tingkatOptions}
                            placeholder="Semua tingkat"
                            wrapperClassName="mb-0"
                            className="form-select-sm"
                            style={{ width: "11rem" }}
                        />
                        <FormSelect
                            value={kodeKelas}
                            onChange={(event) => {
                                setKodeKelas(event.target.value);
                                setPage(1);
                            }}
                            options={kelasOptions}
                            placeholder="Semua kelas"
                            wrapperClassName="mb-0"
                            className="form-select-sm"
                            style={{ width: "10rem" }}
                        />
                    </div>
                )}
                searchActions={(
                    <SearchInput
                        placeholder="Cari nomor surat, nama siswa, atau NISN..."
                        value={filterInput}
                        onChange={(value) => {
                            setFilterInput(value);
                            if (value === "") {
                                setPage(1);
                                setSearchQuery("");
                            }
                        }}
                        onSearch={handleSearch}
                    />
                )}
                meta={meta}
                onPageChange={setPage}
                onPageSizeChange={(nextSize) => {
                    setPerPage(nextSize);
                    setPage(1);
                }}
                onSort={(key, direction) => setSortConfig({ key, direction })}
                sort={{ key: sortConfig.key, dir: sortConfig.direction }}
            />

            <SuratPeringatanSiswaFormModal
                isOpen={isFormOpen}
                onClose={() => {
                    setIsFormOpen(false);
                    setSelectedItem(null);
                }}
                onSuccess={handleFormSuccess}
                initialData={selectedItem}
            />

            <Modal
                isOpen={previewItem !== null}
                onClose={isPrinting ? undefined : () => setPreviewItem(null)}
                title="Preview Surat Peringatan"
                size="xl"
                footer={(
                    <>
                        <Button
                            variant="secondary"
                            onClick={() => setPreviewItem(null)}
                            disabled={isPrinting}
                        >
                            Tutup
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handlePrintPreview}
                            disabled={isPrinting}
                        >
                            {isPrinting ? "Mencetak..." : "Cetak PDF"}
                        </Button>
                    </>
                )}
            >
                {previewItem && (
                    <div className="bg-light p-3">
                        <div
                            className="mx-auto bg-white shadow-sm position-relative"
                            style={{
                                maxWidth: "794px",
                                minHeight: "1123px",
                                padding: "24px 64px",
                                fontFamily: '"Times New Roman", Times, serif',
                                color: "#111827",
                                fontSize: "16px",
                                lineHeight: 1.5,
                            }}
                        >
                            <div
                                className="position-relative text-center text-black pb-3 pt-2 mb-4"
                                style={{ borderBottom: "3px solid #EDA60F", lineHeight: 1.15 }}
                            >
                                <img
                                    src="/logo_school.png"
                                    alt="Logo sekolah"
                                    className="position-absolute object-fit-contain"
                                    style={{ left: "14px", top: "8px", width: "68px", height: "68px" }}
                                />
                                <p
                                    className="position-absolute text-center fst-italic mb-0"
                                    style={{ left: "4px", top: "80px", width: "90px", fontSize: "10px", lineHeight: 1 }}
                                >
                                    Develop Your Talents
                                </p>
                                <div style={{ paddingLeft: "80px", paddingRight: "80px" }}>
                                    <p className="mb-1" style={{ fontSize: "13px" }}>YAYASAN BOPKRI YOGYAKARTA</p>
                                    <p className="mb-1 fw-bold text-uppercase" style={{ fontSize: "15px", color: "#2f68a7", whiteSpace: "nowrap" }}>
                                        SEKOLAH MENENGAH KEJURUAN BOPKRI 2 YOGYAKARTA
                                    </p>
                                    <p className="mb-1" style={{ fontSize: "12px" }}>
                                        Jalan Kapten Laut Samadikun 6 Wirogunan Mergangsan Yogyakarta 55151
                                    </p>
                                    <div className="d-flex align-items-center justify-content-center gap-2" style={{ fontSize: "12px" }}>
                                        <span className="d-inline-flex align-items-center gap-1">
                                            <img src={telephoneIconUrl} alt="" style={{ width: "11px", height: "11px" }} />
                                            <span>(0274) 376563</span>
                                        </span>
                                        <span>|</span>
                                        <span className="d-inline-flex align-items-center gap-1">
                                            <img src={mailIconUrl} alt="" style={{ width: "11px", height: "11px" }} />
                                            <span>bopkri2smk@gmail.com</span>
                                        </span>
                                        <span>|</span>
                                        <span className="d-inline-flex align-items-center gap-1">
                                            <img src={webIconUrl} alt="" style={{ width: "11px", height: "11px" }} />
                                            <span>smkbopkri2yogya.sch.id</span>
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="text-center fw-bold mb-4" style={{ lineHeight: 1.5 }}>
                                <div>SURAT PERINGATAN {previewItem.TINGKAT_SURAT || "I"}</div>
                                <div className="fw-normal">---------------------------------------------</div>
                                <div className="fw-normal">Nomor : {previewItem.NOMOR_SURAT || "-"}</div>
                            </div>

                            <div style={{ marginLeft: "29px", marginRight: "29px" }}>
                                <p>Yang bertandatangan di bawah ini;</p>
                                <div className="mb-3" style={{ display: "grid", gridTemplateColumns: "150px 12px 1fr", rowGap: "2px" }}>
                                    <span>Nama</span><span>:</span><span>Visa Veronica, M.Pd.</span>
                                    <span>Jabatan</span><span>:</span><span>Kepala Sekolah</span>
                                    <span>Satuan Kerja</span><span>:</span><span>SMK BOPKRI 2 Yogyakarta</span>
                                    <span>NPSN</span><span>:</span><span>20403168</span>
                                </div>

                                <p>
                                    Memberikan <strong><em>SURAT PERINGATAN {previewItem.TINGKAT_SURAT || "I"}</em></strong> kepada;
                                </p>
                                <div className="mb-3" style={{ display: "grid", gridTemplateColumns: "150px 12px 1fr", rowGap: "2px" }}>
                                    <span>Nama</span><span>:</span><span>{previewItem.siswa?.NAMA_SISWA_TETAP || "-"}</span>
                                    <span>Nomor induk siswa</span><span>:</span><span>{previewItem.siswa?.NISN_SISWA || "-"}</span>
                                    <span>Kelas</span><span>:</span><span>{previewItem.kelas?.KODE_KELAS || "-"}</span>
                                    <span>Konsentrasi keahlian</span><span>:</span><span>{previewItem.siswa?.JURUSAN || previewItem.siswa?.program_keahlian?.NAMA_PROGRAM_KEAHLIAN || "-"}</span>
                                </div>

                                <p className="text-justify">
                                    karena sikap, perilaku oleh siswa tersebut di atas selama mengikuti pelajaran di sekolah.
                                </p>
                                <p className="text-justify" style={{ maxWidth: "645px" }}>
                                    {isFinalWarningLevel(previewItem.TINGKAT_SURAT) ? (
                                        <>
                                            Apabila dalam kurun waktu tertentu (7 hari kerja) siswa tersebut masih melakukan kesalahan
                                            yang sama atau kesalahan lain dan berulang-ulang, maka peserta didik
                                            <strong><em> mengundurkan diri diketahui orang tua atau dikembalikan kepada orang tua.</em></strong>
                                        </>
                                    ) : (
                                        <>
                                            Apabila dalam kurun waktu tertentu (7 hari kerja) siswa tersebut masih melakukan kesalahan
                                            yang sama atau kesalahan lain dan berulang-ulang akan diberikan dan diterbitkan
                                            <strong><em> SURAT PERINGATAN {resolveNextLevel(previewItem.TINGKAT_SURAT)}.</em></strong>
                                        </>
                                    )}
                                </p>
                                <p className="text-justify" style={{ maxWidth: "645px" }}>
                                    <strong><em>SURAT PERINGATAN</em></strong> ini diberikan untuk dapat dijadikan pedoman dan motivasi perbaikan
                                    sikap, perilaku dan kedisiplinan siswa yang bersangkutan.
                                </p>
                            </div>

                            <div className="ms-auto text-center mt-5" style={{ width: "256px", marginRight: "16px", lineHeight: 1.35 }}>
                                <p className="mb-0">Yogyakarta, {formatTanggalSurat(previewItem.TANGGAL_SURAT)}</p>
                                <p className="mb-0">Kepala Sekolah</p>
                                <img src={signatureImageUrl} alt="Tanda tangan kepala sekolah" className="object-fit-contain" style={{ width: "160px", height: "96px", marginTop: "-8px", marginBottom: "-8px" }} />
                                <p className="mb-0">Visa Veronica, M.Pd.</p>
                                <p className="mb-0">NIY. 015820570</p>
                            </div>

                            <div
                                className="position-absolute text-center fst-italic"
                                style={{ left: "64px", right: "64px", bottom: "88px", fontSize: "11px", lineHeight: 1 }}
                            >
                                <p className="mb-0">Kasih - Integritas - Pelayanan Yang Tulus</p>
                                <div className="position-relative my-2" style={{ height: "7px" }}>
                                    <div className="position-absolute start-0 end-0" style={{ top: "2px", height: "2px", background: "#EDA60F" }} />
                                    <div className="position-absolute start-50 translate-middle-x" style={{ top: 0, height: "7px", width: "260px", background: "#EDA60F" }} />
                                </div>
                                <p className="mb-0">Being Good Being Smarts</p>
                            </div>
                        </div>
                    </div>
                )}
            </Modal>

            <Modal
                isOpen={isDetailOpen}
                onClose={() => {
                    setIsDetailOpen(false);
                    setSelectedDetail(null);
                }}
                title="Detail Surat Peringatan"
                size="lg"
                footer={(
                    <Button
                        variant="secondary"
                        onClick={() => {
                            setIsDetailOpen(false);
                            setSelectedDetail(null);
                        }}
                    >
                        Tutup
                    </Button>
                )}
            >
                {isDetailLoading ? (
                    <div className="text-muted">Memuat detail...</div>
                ) : (
                    <>
                        <div className="mb-3">
                            <h6 className="fw-bold mb-2">Identitas Siswa</h6>
                            <div className="border rounded bg-light p-3">
                                <div className="kesiswaan-detail-grid">
                                    <div>
                                        <div className="small text-muted">Nama Siswa</div>
                                        <div className="fw-semibold">{selectedDetail?.siswa?.NAMA_SISWA_TETAP || "-"}</div>
                                    </div>
                                    <div>
                                        <div className="small text-muted">NISN</div>
                                        <div className="fw-semibold">{selectedDetail?.siswa?.NISN_SISWA || "-"}</div>
                                    </div>
                                    <div>
                                        <div className="small text-muted">Kelas</div>
                                        <div className="fw-semibold">{selectedDetail?.kelas?.KODE_KELAS || "-"}</div>
                                    </div>
                                    <div>
                                        <div className="small text-muted">Tingkat Surat</div>
                                        <div className="fw-semibold">SP {selectedDetail?.TINGKAT_SURAT || "-"}</div>
                                    </div>
                                    <div>
                                        <div className="small text-muted">Poin SP</div>
                                        <div className="fw-semibold">{selectedDetail?.poin_sp || 0}</div>
                                    </div>
                                    <div>
                                        <div className="small text-muted">Nomor Surat</div>
                                        <div className="fw-semibold">{selectedDetail?.NOMOR_SURAT || "-"}</div>
                                    </div>
                                    <div>
                                        <div className="small text-muted">Status</div>
                                        <div>
                                            <span className={statusBadgeClass(selectedDetail?.STATUS_SURAT)}>
                                                {STATUS_LABELS[selectedDetail?.STATUS_SURAT] || selectedDetail?.STATUS_SURAT || "-"}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <style>
                            {`
                                .kesiswaan-detail-grid {
                                    display: grid;
                                    grid-template-columns: repeat(3, minmax(0, 1fr));
                                    gap: 1rem 2rem;
                                }

                                @media (max-width: 767.98px) {
                                    .kesiswaan-detail-grid {
                                        grid-template-columns: 1fr;
                                        gap: 0.75rem;
                                    }
                                }
                            `}
                        </style>
                    </>
                )}
            </Modal>
        </>
    );
};

export default SuratPeringatanSiswaPage;
