import { useCallback, useEffect, useState } from "react";
import DataTable from "../../components/ui/DataTable.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import FormTextarea from "../../components/ui/FormTextarea.jsx";
import Modal from "../../components/ui/Modal.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import { DetailModal, StatusBadge, formatDate } from "../../components/kesiswaan/ActorModuleUi.jsx";
import { deleteHasilWawancara, getDataWawancara, saveHasilWawancara } from "../../api/kesiswaan/wawancara-api.js";
import { useAlert } from "../../hooks/useAlert.js";

const displayValue = (value) => (
    value === null || value === undefined || value === "" ? "-" : value
);

const formatCurrency = (value) => {
    if (value === null || value === undefined || value === "") return "-";

    const numericValue = Number(value);

    if (Number.isNaN(numericValue)) return value;

    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(numericValue);
};

const formatPrestasi = (item) => {
    const jenis = String(item?.JENIS_PRESTASI || "").trim();
    const nama = String(item?.NAMA_PRESTASI || "").trim();
    return [jenis, nama].filter(Boolean).join(" - ") || "-";
};

const getPenerimaanStatus = (status) => ({
    TERKIRIM: "MENUNGGU",
    DITERIMA_DRAFT: "DITERIMA",
    TIDAK_DITERIMA_DRAFT: "TIDAK DITERIMA",
    DITERIMA: "DITERIMA",
    TIDAK_DITERIMA: "TIDAK DITERIMA",
}[status] || status || "-");

const DataCalonWawancaraPage = () => {
    const alert = useAlert();
    const [rows, setRows] = useState([]); const [meta, setMeta] = useState(null);
    const [page, setPage] = useState(1); const [perPage, setPerPage] = useState(10);
    const [input, setInput] = useState(""); const [search, setSearch] = useState("");
    const [status, setStatus] = useState(""); const [loading, setLoading] = useState(false);
    const [detail, setDetail] = useState(null); const [resultItem, setResultItem] = useState(null); const [result, setResult] = useState("");
    const load = useCallback(async () => {
        setLoading(true); try { const response = await getDataWawancara({ page, per_page: perPage, search, status }); setRows(response.data); setMeta(response.meta); }
        catch (error) { alert.error(error.message); } finally { setLoading(false); }
    }, [alert, page, perPage, search, status]);
    useEffect(() => { load(); }, [load]);

    const save = async () => {
        try { const response = await saveHasilWawancara(resultItem.ID_PENDAFTARAN, result); alert.success(response.message); setResultItem(null); load(); }
        catch (error) { alert.error(error.message); }
    };
    const remove = async (item) => {
        if (!item.ID_WAWANCARA) return;

        const confirmed = await alert.confirm({
            title: "Hapus Hasil Wawancara",
            message: `Hapus hasil wawancara ${item.NAMA_CALON || "calon siswa"}?`,
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });

        if (!confirmed) return;

        try { const response = await deleteHasilWawancara(item.ID_WAWANCARA); alert.success(response.message); load(); } catch (error) { alert.error(error.message); }
    };
    const detailSections = [
        {
            title: "Ringkasan Calon",
            items: [
                { label: "No. Pendaftaran", value: displayValue(detail?.NO_PENDAFTARAN) },
                { label: "Nama Calon", value: displayValue(detail?.NAMA_CALON) },
                { label: "Tahun Ajaran", value: displayValue(detail?.TAHUN_AJARAN || detail?.KODE_TA) },
                { label: "Tanggal Daftar", value: formatDate(detail?.TGL_DAFTAR) },
                { label: "Email", value: displayValue(detail?.EMAIL_CALON_SISWA) },
                { label: "Nomor Telepon", value: displayValue(detail?.NO_HP_CALON || detail?.NO_HP) },
                { label: "Jalur Pendaftaran", value: displayValue(detail?.JALUR_PENDAFTARAN || detail?.NAMA_GELOMBANG) },
                { label: "Program Keahlian", value: displayValue(detail?.PILIHAN_PRODI) },
                { label: "Asal Sekolah", value: displayValue(detail?.ASAL_SEKOLAH) },
            ],
        },
        {
            title: "Orang Tua / Wali",
            items: [
                { label: "Nama Ayah", value: displayValue(detail?.NAMA_AYAH) },
                { label: "Pekerjaan Ayah", value: displayValue(detail?.PEKERJAAN_AYAH) },
                { label: "Penghasilan Ayah", value: formatCurrency(detail?.PENGHASILAN_AYAH) },
                { label: "Nama Ibu", value: displayValue(detail?.NAMA_IBU) },
                { label: "Pekerjaan Ibu", value: displayValue(detail?.PEKERJAAN_IBU) },
                { label: "Penghasilan Ibu", value: formatCurrency(detail?.PENGHASILAN_IBU) },
                { label: "Nama Wali", value: displayValue(detail?.NAMA_WALI) },
                { label: "Pekerjaan Wali", value: displayValue(detail?.PEKERJAAN_WALI) },
                { label: "Jumlah Penghasilan Orang Tua", value: formatCurrency(detail?.JUMLAH_PENGHASILAN_ORTU) },
            ],
        },
        {
            title: "Informasi Akademik",
            items: [
                { label: "Nilai Bahasa Indonesia", value: displayValue(detail?.NILAI_BHS_INDO) },
                { label: "Nilai Bahasa Inggris", value: displayValue(detail?.NILAI_BHS_ING) },
                { label: "Nilai Matematika", value: displayValue(detail?.NILAI_MTK) },
                { label: "Nilai IPA", value: displayValue(detail?.NILAI_IPA) },
                ...(detail?.PRESTASI?.length
                ? detail.PRESTASI.map((item, index) => ({
                    label: `Prestasi ${index + 1}`,
                    value: formatPrestasi(item),
                }))
                : [{ label: "Prestasi", value: "-" }]),
            ],
        },
        {
            title: "Konteks Wawancara",
            items: [
                { label: "Alasan Memilih Prodi", value: displayValue(detail?.ALASAN_PRODI) },
                { label: "Alasan Daftar", value: displayValue(detail?.ALASAN_DAFTAR) },
                { label: "Hobi", value: displayValue(detail?.HOBI) },
                { label: "Cita-cita", value: displayValue(detail?.CITA_CITA) },
                { label: "Organisasi Diikuti", value: displayValue(detail?.ORGANISASI_DIIKUTI) },
                { label: "Orang yang Dihormati", value: displayValue(detail?.ORANG_DIHORMATI) },
                { label: "Sumber Info", value: displayValue(detail?.SUMBER_INFO) },
            ],
        },
        {
            title: "Jadwal dan Hasil",
            items: [
                { label: "Pewawancara", value: displayValue(detail?.NAMA_KARYAWAN) },
                { label: "Tanggal Wawancara", value: formatDate(detail?.TGL_WAWANCARA) },
                { label: "Waktu Wawancara", value: String(detail?.WAKTU_WAWANCARA || "-").slice(0, 5) },
                { label: "Lokasi / Link Meet", value: displayValue(detail?.TEMPAT_WAWANCARA) },
                { label: "Status Penerimaan", value: <StatusBadge value={getPenerimaanStatus(detail?.STATUS_PENDAF)} /> },
                { label: "Hasil Wawancara", value: displayValue(detail?.HASIL_WAWANCARA) },
            ],
        },
    ];

    return <>
        <DataTable title="Data Calon Wawancara" data={rows} loading={loading} meta={meta}
            columns={[
                { key: "number", label: "#", align: "center", sortable: false, render: (_, __, i) => ((meta?.current_page || 1) - 1) * (meta?.per_page || 10) + i + 1 },
                { key: "NO_PENDAFTARAN", label: "No. Pendaftaran", render: (value) => value || "-" },
                { key: "NAMA_CALON", label: "Nama Calon", render: (value) => <div className="fw-semibold">{value || "-"}</div> },
                { key: "JALUR_PENDAFTARAN", label: "Jalur", render: (value, row) => value || row.NAMA_GELOMBANG || "-" },
                { key: "PILIHAN_PRODI", label: "Program Keahlian", render: (value) => value || "-" },
                { key: "TGL_WAWANCARA", label: "Jadwal", render: (value, row) => `${formatDate(value)} ${String(row.WAKTU_WAWANCARA || "").slice(0, 5)}` },
                { key: "TEMPAT_WAWANCARA", label: "Lokasi", render: (value) => value || "-" },
                { key: "HASIL_WAWANCARA", label: "Hasil Wawancara", align: "center", render: (value) => <StatusBadge value={value ? "Sudah Ada Hasil" : "Belum Ada Hasil"} /> },
                { key: "actions", label: "Aksi", sortable: false, align: "center", render: (_, item) => <ActionMenu actions={[
                    { label: "Lihat Detail", onClick: () => setDetail(item), color: "var(--brand-primary-500)" },
                    { label: item.HASIL_WAWANCARA ? "Ubah Hasil" : "Isi Hasil", onClick: () => { setResultItem(item); setResult(item.HASIL_WAWANCARA || ""); }, color: "var(--brand-secondary-500)" },
                    ...(item.HASIL_WAWANCARA ? [{ label: "Hapus Hasil", color: "var(--error)", onClick: () => remove(item) }] : []),
                ]} /> },
            ]}
            searchActions={<SearchInput value={input} placeholder="Cari nomor pendaftaran atau nama calon..." onChange={(value) => { setInput(value); if (!value) setSearch(""); }} onSearch={() => { setPage(1); setSearch(input); }} />}
            headerActions={<FormSelect value={status} placeholder={null} wrapperClassName="mb-0"
                className="form-select-sm" style={{ width: "12rem" }} options={[
                { value: "", label: "Semua status" }, { value: "belum_ada_hasil", label: "Belum ada hasil" }, { value: "sudah_ada_hasil", label: "Sudah ada hasil" },
            ]} onChange={(e) => { setStatus(e.target.value); setPage(1); }} />}
            onPageChange={setPage} onPageSizeChange={(value) => { setPerPage(value); setPage(1); }} />
        <DetailModal show={Boolean(detail)} onClose={() => setDetail(null)} title="Detail Calon Wawancara" sections={detailSections} />
        <Modal show={Boolean(resultItem)} onClose={() => setResultItem(null)} title="Hasil Wawancara"
            footer={<><button className="btn btn-sm btn-warning text-white" onClick={() => setResultItem(null)}>Batal</button><button className="btn btn-sm btn-primary" onClick={save}>Simpan</button></>}>
            <FormTextarea label="Hasil Wawancara" value={result} onChange={(e) => setResult(e.target.value)}
                placeholder="Tuliskan hasil wawancara calon siswa" required rows={7} />
        </Modal>
    </>;
};

export default DataCalonWawancaraPage;
