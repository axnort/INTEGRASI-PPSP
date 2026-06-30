/* eslint-disable react-hooks/preserve-manual-memoization, react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from "react";
import DataTable from "../../components/ui/DataTable.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import { ButtonExportPdf } from "../../components/ui/Buttons.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import {
    DetailModal,
    StatusBadge,
    actorMenuNames,
    formatDate,
} from "../../components/kesiswaan/ActorModuleUi.jsx";
import {
    acceptCalonSiswa,
    bulkAcceptCalonSiswa,
    downloadPpdbExport,
    getDetailDokumenCalon,
    getJalurPendaftaran,
    getManajemenCalonSiswa,
    getTahunAjaran,
    openPpdbPreview,
    previewDokumenUrl,
    previewPembayaranUrl,
    publishPengumuman,
    rejectCalonSiswa,
} from "../../api/kesiswaan/ppdb-api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";

const STATUS_OPTIONS = [
    { value: "all", label: "Semua status" },
    { value: "pending", label: "Menunggu" },
    { value: "accepted", label: "Diterima" },
    { value: "rejected", label: "Tidak Diterima" },
];

const statusLabel = (status) => {
    const labels = {
        TERKIRIM: "Menunggu",
        DITERIMA_DRAFT: "Diterima Draft",
        TIDAK_DITERIMA_DRAFT: "Tidak Diterima Draft",
        DITERIMA: "Diterima",
        TIDAK_DITERIMA: "Tidak Diterima",
    };
    return labels[status] || status || "-";
};

const formatTahunAjaran = (tahun) => {
    if (!tahun) return "-";
    return [
        tahun.ta || tahun.TA,
        tahun.semester || tahun.SEMESTER,
    ].filter(Boolean).join(" - ") || tahun.kode_ta || tahun.KODE_TA || "-";
};

const getJalurKodeTa = (item) => String(item.kode_ta || item.KODE_TA || item.tahun_ajaran?.kode_ta || item.tahun_ajaran?.KODE_TA || "");
const normalizeJalurName = (value) => String(value || "").trim().replace(/\s+/g, " ");
const buildJalurOptions = (items = [], kodeTa = "") => {
    const names = new Map();

    items
        .filter((item) => !kodeTa || getJalurKodeTa(item) === String(kodeTa))
        .forEach((item) => {
            const name = normalizeJalurName(item.nama_jalur);
            if (name) {
                const key = name.toLocaleLowerCase("id-ID");
                if (!names.has(key)) names.set(key, name);
            }
        });

    return [...names.values()].map((name) => ({ value: name, label: name }));
};

const documentStatus = (documents = []) => {
    if (!documents.length) return "BELUM UPLOAD";
    const statuses = documents.map((doc) => String(doc.STATUS_VERIF_DOKUMEN || doc.status_verif_dokumen || "").toUpperCase());
    if (statuses.every((value) => value === "TERVERIFIKASI")) return "TERVERIFIKASI";
    if (statuses.some((value) => !value || value === "MENUNGGU_VERIFIKASI" || value === "MENUNGGU VERIFIKASI")) return "MENUNGGU VERIFIKASI";
    if (statuses.some((value) => value === "DITOLAK")) return "DITOLAK";
    return "MENUNGGU VERIFIKASI";
};

const PenerimaanCalonSiswaPage = () => {
    const { user } = useAuth();
    const menus = actorMenuNames(user);
    const alert = useAlert();
    const [rows, setRows] = useState([]);
    const [meta, setMeta] = useState(null);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [input, setInput] = useState("");
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("all");
    const [jalur, setJalur] = useState("");
    const [kodeTa, setKodeTa] = useState("");
    const [jalurRows, setJalurRows] = useState([]);
    const [tahunOptions, setTahunOptions] = useState([]);
    const [selectedIds, setSelectedIds] = useState([]);
    const [loading, setLoading] = useState(false);
    const [detail, setDetail] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [publishing, setPublishing] = useState(false);

    const canUpdate = menus.includes("penerimaan_calon_siswa_update");
    const canCreate = menus.includes("penerimaan_calon_siswa_create");
    const canExport = menus.includes("penerimaan_calon_siswa_export");
    const jalurOptions = useMemo(() => buildJalurOptions(jalurRows, kodeTa), [jalurRows, kodeTa]);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const response = await getManajemenCalonSiswa({
                page,
                per_page: perPage,
                search,
                search_scope: "penerimaan",
                jalur,
                kode_ta: kodeTa,
                status_hasil: status,
                penerimaan_only: 1,
            });
            setRows(response.data);
            setMeta(response.meta);
            setSelectedIds((current) => current.filter(
                (id) => response.data.some((item) => item.id_pendaftaran === id),
            ));
        } catch (error) {
            alert.error(error.message);
        } finally {
            setLoading(false);
        }
    }, [alert, jalur, kodeTa, page, perPage, search, status]);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        Promise.all([
            getJalurPendaftaran({ page: 1, per_page: 100 }),
            getTahunAjaran(),
        ]).then(([jalurResponse, tahunResponse]) => {
            setJalurRows(jalurResponse.data || []);
            setTahunOptions((tahunResponse.data || []).map((item) => ({
                value: String(item.kode_ta),
                label: formatTahunAjaran(item),
            })));
        }).catch((error) => alert.error(error.message));
    }, [alert]);
    useEffect(() => {
        if (jalur && !jalurOptions.some((option) => option.value === jalur)) {
            setJalur("");
        }
    }, [jalur, jalurOptions]);

    const currentPageIds = useMemo(
        () => rows.map((item) => item.id_pendaftaran),
        [rows],
    );
    const allSelected = currentPageIds.length > 0
        && currentPageIds.every((id) => selectedIds.includes(id));

    const toggleAll = () => {
        setSelectedIds((current) => allSelected
            ? current.filter((id) => !currentPageIds.includes(id))
            : [...new Set([...current, ...currentPageIds])]);
    };

    const toggleRow = (id) => {
        setSelectedIds((current) => current.includes(id)
            ? current.filter((item) => item !== id)
            : [...current, id]);
    };

    const decide = async (item, accepted) => {
        const confirmed = await alert.confirm({
            title: accepted ? "Tetapkan Diterima" : "Tetapkan Tidak Diterima",
            message: `${item.calon_siswa?.nama_calon || "Calon siswa"} akan ditetapkan ${accepted ? "diterima" : "tidak diterima"} dan menunggu publikasi.`,
            confirmText: accepted ? "Tetapkan Diterima" : "Tetapkan Tidak Diterima",
            confirmClassName: accepted ? "btn-success" : "btn-danger",
        });
        if (!confirmed) return;

        try {
            const response = accepted
                ? await acceptCalonSiswa(item.id_pendaftaran)
                : await rejectCalonSiswa(item.id_pendaftaran);
            alert.success(response.message);
            load();
        } catch (error) {
            alert.error(error.message);
        }
    };

    const bulkAccept = async () => {
        if (!selectedIds.length) return;
        const confirmed = await alert.confirm({
            title: "Penerimaan Massal",
            message: `${selectedIds.length} calon siswa akan ditetapkan diterima dan menunggu publikasi.`,
            confirmText: "Tetapkan Diterima",
            confirmClassName: "btn-success",
        });
        if (!confirmed) return;

        try {
            const response = await bulkAcceptCalonSiswa(selectedIds);
            alert.success(response.message);
            setSelectedIds([]);
            load();
        } catch (error) {
            alert.error(error.message);
        }
    };

    const publish = async () => {
        const statusName = STATUS_OPTIONS.find((item) => item.value === status)?.label || "Semua status";
        const jalurName = jalurOptions.find((item) => item.value === jalur)?.label || "Semua jalur";
        const tahunName = tahunOptions.find((item) => item.value === kodeTa)?.label || "Semua tahun ajaran";
        const confirmed = await alert.confirm({
            title: "Publikasikan Pengumuman",
            message: `Publikasikan hasil dengan filter: ${statusName}, ${jalurName}, ${tahunName}. Calon yang diterima akan dibuat menjadi siswa.`,
            confirmText: "Publikasikan",
            confirmClassName: "btn-primary",
        });
        if (!confirmed) return;

        setPublishing(true);
        try {
            const response = await publishPengumuman({
                status_hasil: status,
                jalur,
                kode_ta: kodeTa,
            });
            alert.success(response.message);
            load();
        } catch (error) {
            alert.error(error.message);
        } finally {
            setPublishing(false);
        }
    };

    const exportPdf = async () => {
        setExporting(true);
        try {
            await downloadPpdbExport({
                search,
                jalur,
                kode_ta: kodeTa,
                penerimaan_only: 1,
                status_hasil: status,
                export_status: status,
            });
            alert.success("PDF hasil seleksi berhasil dibuat.");
        } catch (error) {
            alert.error(error.message);
        } finally {
            setExporting(false);
        }
    };

    const showDetail = async (item) => {
        setDetailLoading(true);
        try {
            const response = await getDetailDokumenCalon(item.id_pendaftaran);
            setDetail(response.data);
        } catch (error) {
            alert.error(error.message);
        } finally {
            setDetailLoading(false);
        }
    };

    const preview = async (path) => {
        try {
            await openPpdbPreview(path);
        } catch (error) {
            alert.error(error.message);
        }
    };

    const registration = detail?.pendaftaran;
    const candidate = detail?.calon_siswa;
    const documents = detail?.dokumen || [];
    const interviews = detail?.wawancaras || [];
    const interview = interviews[0];
    const achievements = detail?.prestasis || [];

    return <>
        <DataTable
            title="Penerimaan Calon Siswa"
            data={rows}
            loading={loading}
            meta={meta}
            emptyText="Data calon siswa untuk penetapan tidak ditemukan."
            columns={[
                {
                    key: "selection",
                    label: <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Pilih semua data halaman ini" />,
                    align: "center",
                    sortable: false,
                    render: (_, item) => (
                        <input
                            type="checkbox"
                            checked={selectedIds.includes(item.id_pendaftaran)}
                            onChange={() => toggleRow(item.id_pendaftaran)}
                            aria-label={`Pilih ${item.calon_siswa?.nama_calon || "calon siswa"}`}
                        />
                    ),
                },
                {
                    key: "number",
                    label: "#",
                    align: "center",
                    sortable: false,
                    render: (_, __, index) => ((meta?.current_page || 1) - 1) * (meta?.per_page || 10) + index + 1,
                },
                {
                    key: "no_pendaftaran",
                    label: "No. Pendaftaran",
                    render: (value) => value || "-",
                },
                {
                    key: "calon_siswa",
                    label: "Calon Siswa",
                    render: (value) => <>
                        <div className="fw-semibold">{value?.nama_calon || "-"}</div>
                        <small className="text-muted">NISN {value?.nisn_calon || "-"}</small>
                    </>,
                },
                {
                    key: "tahun_ajaran",
                    label: "Tahun Ajaran",
                    render: (value, item) => formatTahunAjaran(value) || item.kode_ta || "-",
                },
                {
                    key: "jalur_pendaftaran",
                    label: "Jalur",
                    render: (value) => value?.nama_jalur || "-",
                },
                {
                    key: "status_pendaf",
                    label: "Status",
                    align: "center",
                    render: (value) => <StatusBadge value={statusLabel(value)} />,
                },
                {
                    key: "actions",
                    label: "Aksi",
                    sortable: false,
                    align: "center",
                    render: (_, item) => <ActionMenu actions={[
                        { label: "Lihat Detail", onClick: () => showDetail(item), color: "var(--brand-primary-500)" },
                        ...(canUpdate ? [
                            { label: "Tetapkan Diterima", color: "var(--text-positive)", onClick: () => decide(item, true) },
                            { label: "Tetapkan Tidak Diterima", color: "var(--error)", onClick: () => decide(item, false) },
                        ] : []),
                    ]} />,
                },
            ]}
            searchActions={
                <SearchInput
                    value={input}
                    placeholder="Cari nomor pendaftaran atau nama calon..."
                    onChange={(value) => {
                        setInput(value);
                        if (!value) {
                            setSearch("");
                            setPage(1);
                        }
                    }}
                    onSearch={() => {
                        setSearch(input.trim());
                        setPage(1);
                    }}
                />
            }
            headerActions={<>
                <FormSelect
                    value={jalur}
                    placeholder={null}
                    wrapperClassName="mb-0"
                    className="form-select-sm"
                    style={{ width: "12rem" }}
                    options={[{ value: "", label: "Semua jalur" }, ...jalurOptions]}
                    onChange={(event) => {
                        setJalur(event.target.value);
                        setPage(1);
                    }}
                />
                <FormSelect
                    value={kodeTa}
                    placeholder={null}
                    wrapperClassName="mb-0"
                    className="form-select-sm"
                    style={{ width: "13rem" }}
                    options={[{ value: "", label: "Semua tahun ajaran" }, ...tahunOptions]}
                    onChange={(event) => {
                        setKodeTa(event.target.value);
                        setPage(1);
                    }}
                />
                <FormSelect
                    value={status}
                    placeholder={null}
                    wrapperClassName="mb-0"
                    className="form-select-sm"
                    style={{ width: "10rem" }}
                    options={STATUS_OPTIONS}
                    onChange={(event) => {
                        setStatus(event.target.value);
                        setPage(1);
                    }}
                />
                {canUpdate && (
                    <button className="btn btn-sm btn-success" disabled={!selectedIds.length} onClick={bulkAccept}>
                        <i className="bi bi-check2-all me-1" />
                        Terima Terpilih ({selectedIds.length})
                    </button>
                )}
                {selectedIds.length > 0 && (
                    <button className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedIds([])}>
                        Batalkan Pilihan
                    </button>
                )}
            </>}
            exportActions={<>
                {canExport && (
                    <ButtonExportPdf
                        label={exporting ? "Mengekspor..." : "Export Hasil"}
                        onClick={exportPdf}
                        disabled={exporting}
                    />
                )}
                {canCreate && (
                    <button className="btn btn-sm btn-primary" onClick={publish} disabled={publishing}>
                        <i className="bi bi-megaphone me-1" />
                        {publishing ? "Memublikasikan..." : "Publikasikan"}
                    </button>
                )}
            </>}
            onPageChange={setPage}
            onPageSizeChange={(value) => {
                setPerPage(value);
                setPage(1);
            }}
        />

        <DetailModal
            show={Boolean(detail) || detailLoading}
            onClose={() => setDetail(null)}
            title="Detail Calon Siswa"
            sections={detailLoading ? [{
                title: "Memuat Data",
                items: [{ label: "Status", value: "Memuat detail calon siswa..." }],
            }] : [
                {
                    title: "Data Pendaftaran",
                    items: [
                        { label: "No. Pendaftaran", value: registration?.no_pendaftaran },
                        { label: "Nama Calon", value: candidate?.NAMA_CALON || registration?.calon_siswa?.nama_calon },
                        { label: "NISN", value: candidate?.NISN_CALON || registration?.calon_siswa?.nisn_calon },
                        { label: "Tahun Ajaran", value: formatTahunAjaran(registration?.tahun_ajaran || detail?.tahun_ajaran) },
                        { label: "Jalur", value: detail?.jalur_pendaftaran?.NAMA_JALUR || registration?.jalur_pendaftaran?.nama_jalur },
                        { label: "Program Keahlian", value: registration?.pilihan_prodi },
                    ],
                },
                {
                    title: "Status Seleksi",
                    items: [
                        { label: "Hasil", value: <StatusBadge value={statusLabel(registration?.status_pendaf)} /> },
                        { label: "Pembayaran", value: <StatusBadge value={registration?.status_verif_bayar} /> },
                        {
                            label: "Dokumen",
                            value: <StatusBadge value={documentStatus(documents)} />,
                        },
                        {
                            label: "Bukti Pembayaran",
                            value: registration?.bukti_bayar
                                ? <button className="btn btn-sm btn-outline-primary" onClick={() => preview(previewPembayaranUrl(registration.id_pendaftaran))}>
                                    <i className="bi bi-eye me-1" />Lihat Bukti
                                </button>
                                : "Belum tersedia",
                        },
                    ],
                },
                {
                    title: "Wawancara",
                    items: [
                        { label: "Tanggal", value: formatDate(interview?.TGL_WAWANCARA || interview?.tgl_wawancara) },
                        { label: "Waktu", value: String(interview?.WAKTU_WAWANCARA || interview?.waktu_wawancara || "-").slice(0, 5) },
                        { label: "Tempat", value: interview?.TEMPAT_WAWANCARA || interview?.tempat_wawancara },
                        { label: "Hasil Wawancara", value: interview?.HASIL_WAWANCARA || interview?.hasil_wawancara || "-" },
                    ],
                },
                {
                    title: "Akademik",
                    items: [
                        { label: "Asal Sekolah", value: candidate?.ASAL_SEKOLAH || registration?.calon_siswa?.asal_sekolah },
                        { label: "Nilai Bahasa Indonesia", value: registration?.nilai_bhs_indo },
                        { label: "Nilai Bahasa Inggris", value: registration?.nilai_bhs_ing },
                        { label: "Nilai Matematika", value: registration?.nilai_mtk },
                        { label: "Nilai IPA", value: registration?.nilai_ipa },
                        { label: "Alasan Memilih Prodi", value: registration?.alasan_prodi },
                    ],
                },
                {
                    title: "Prestasi",
                    items: achievements.length ? achievements.map((achievement, index) => ({
                        label: `Prestasi ${index + 1}`,
                        value: [
                            achievement.JENIS_PRESTASI || achievement.jenis_prestasi,
                            achievement.NAMA_PRESTASI || achievement.nama_prestasi,
                        ].filter(Boolean).join(" - ") || "-",
                    })) : [{ label: "Prestasi", value: "-" }],
                },
                {
                    title: "Dokumen Pendaftaran",
                    items: documents.length ? documents.map((doc, index) => ({
                        label: doc.NAMA_DOKUMEN || doc.nama_dokumen || `Dokumen ${index + 1}`,
                        value: <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => preview(previewDokumenUrl(doc.ID_DOKUMEN || doc.id_dokumen))}
                        >
                            <i className="bi bi-eye me-1" />Lihat Dokumen
                        </button>,
                    })) : [{ label: "Dokumen", value: "Belum tersedia" }],
                },
            ]}
        />
    </>;
};

export default PenerimaanCalonSiswaPage;
