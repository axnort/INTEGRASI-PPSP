/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from "react";
import DataTable from "../../components/ui/DataTable.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import JadwalWawancaraFormModal from "../../components/kesiswaan/JadwalWawancaraFormModal.jsx";
import { DetailModal } from "../../components/kesiswaan/ActorModuleUi.jsx";
import { getCalonUntukJadwal } from "../../api/kesiswaan/wawancara-api.js";
import { useAlert } from "../../hooks/useAlert.js";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const TambahJadwalWawancaraPage = () => {
    const alert = useAlert();
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [input, setInput] = useState("");
    const [search, setSearch] = useState("");
    const [detail, setDetail] = useState(null);
    const [selectedCandidate, setSelectedCandidate] = useState(null);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const data = await getCalonUntukJadwal({ keyword: search });
            setRows(data);
        } catch (error) {
            alert.error(error.message);
        } finally {
            setLoading(false);
        }
    }, [alert, search]);

    useEffect(() => {
        load();
    }, [load]);

    const lastPage = Math.max(1, Math.ceil(rows.length / perPage));
    const visibleRows = useMemo(() => {
        const start = (page - 1) * perPage;
        return rows.slice(start, start + perPage);
    }, [page, perPage, rows]);

    useEffect(() => {
        if (page > lastPage) {
            setPage(lastPage);
        }
    }, [lastPage, page]);

    const meta = {
        current_page: page,
        per_page: perPage,
        last_page: lastPage,
        total: rows.length,
    };

    return <>
        <DataTable
            title="Calon Siswa Siap Dijadwalkan"
            data={visibleRows}
            loading={loading}
            emptyText="Tidak ada calon siswa yang siap dijadwalkan."
            meta={meta}
            columns={[
                {
                    key: "number",
                    label: "#",
                    align: "center",
                    sortable: false,
                    render: (_, __, index) => ((page - 1) * perPage) + index + 1,
                },
                {
                    key: "no_pendaftaran",
                    label: "No. Pendaftaran",
                    render: (value) => value || "-",
                },
    {
        key: "nama_calon",
        label: "Calon Siswa",
        render: (value) => <div className="fw-semibold">{value || "-"}</div>,
    },
                {
                    key: "jalur_pendaftaran",
                    label: "Jalur",
                    render: (value) => value || "-",
                },
                {
                    key: "asal_sekolah",
                    label: "Asal Sekolah",
                    render: (value) => value || "-",
                },
                {
                    key: "pilihan_prodi",
                    label: "Program Keahlian",
                    render: (value) => value || "-",
                },
                {
                    key: "actions",
                    label: "Aksi",
                    align: "center",
                    sortable: false,
                    render: (_, item) => <ActionMenu actions={[
                        { label: "Lihat Detail", onClick: () => setDetail(item), color: "var(--brand-primary-500)" },
                        { label: "Tambah Jadwal", onClick: () => setSelectedCandidate(item), color: "var(--brand-secondary-500)" },
                    ]} />,
                },
            ]}
            searchActions={
                <SearchInput
                    value={input}
                    placeholder="Cari nomor pendaftaran, nama calon, atau program keahlian..."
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
            onPageChange={setPage}
            onPageSizeChange={(value) => {
                setPerPage(PAGE_SIZE_OPTIONS.includes(value) ? value : 10);
                setPage(1);
            }}
        />

        <DetailModal
            show={Boolean(detail)}
            onClose={() => setDetail(null)}
            title="Detail Calon Siswa"
            sections={[
                {
                    title: "Ringkasan Calon Siswa",
                    items: [
                        { label: "No. Pendaftaran", value: detail?.no_pendaftaran },
                        { label: "Nama Lengkap", value: detail?.nama_calon },
                        { label: "Jalur Pendaftaran", value: detail?.jalur_pendaftaran },
                        { label: "Program Keahlian", value: detail?.pilihan_prodi },
                        { label: "Asal Sekolah", value: detail?.asal_sekolah },
                        { label: "Nomor Telepon", value: detail?.no_hp_calon },
                    ],
                },
                {
                    title: "Informasi Akademik",
                    items: [
                        { label: "Nilai Matematika", value: detail?.nilai_mtk },
                        { label: "Nilai Bahasa Indonesia", value: detail?.nilai_bhs_indo },
                        { label: "Nilai Bahasa Inggris", value: detail?.nilai_bhs_ing },
                        { label: "Nilai IPA", value: detail?.nilai_ipa },
                        ...(detail?.prestasi?.length
                            ? detail.prestasi.map((item, index) => ({
                                label: `Prestasi ${index + 1}`,
                                value: [item.jenis_prestasi, item.nama_prestasi].filter(Boolean).join(" - "),
                            }))
                            : [{ label: "Prestasi", value: "-" }]),
                    ],
                },
                {
                    title: "Fokus Wawancara",
                    items: [
                        { label: "Alasan Memilih Program Keahlian", value: detail?.alasan_prodi },
                        { label: "Alasan Mendaftar", value: detail?.alasan_daftar },
                        { label: "Cita-cita", value: detail?.cita_cita },
                        { label: "Hobi", value: detail?.hobi },
                        { label: "Organisasi Diikuti", value: detail?.organisasi_diikuti },
                        { label: "Orang yang Dihormati", value: detail?.orang_dihormati },
                    ],
                },
            ]}
        />

        <JadwalWawancaraFormModal
            show={Boolean(selectedCandidate)}
            candidate={selectedCandidate}
            onClose={() => setSelectedCandidate(null)}
            onSuccess={(message) => {
                setSelectedCandidate(null);
                alert.success(message);
                load();
            }}
        />
    </>;
};

export default TambahJadwalWawancaraPage;
