/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState } from "react";
import DataTable from "../../components/ui/DataTable.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import { ButtonAdd } from "../../components/ui/Buttons.jsx";
import { DetailModal, StatusBadge, actorMenuNames, formatDate, formatNumber } from "../../components/kesiswaan/ActorModuleUi.jsx";
import DataCalonSiswaFormModal from "../../components/kesiswaan/DataCalonSiswaFormModal.jsx";
import {
    deleteDataCalonSiswa,
    getDataCalonSiswa,
    getDetailCalonSiswa,
    getJalurPendaftaran,
    getTahunAjaran,
    openPpdbPreview,
    previewDataCalonDokumenUrl,
    previewDataCalonPembayaranUrl,
} from "../../api/kesiswaan/ppdb-api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";

const getLatestPendaftaran = (pendaftarans = []) => (
    [...pendaftarans].sort((a, b) => Number(b.id_pendaftaran) - Number(a.id_pendaftaran))[0] || null
);

const formatCurrency = (value) => value != null && value !== "" ? `Rp ${formatNumber(value)}` : "-";
const formatTahunAjaran = (item) => [item.ta || item.TA, item.semester || item.SEMESTER].filter(Boolean).join(" - ") || item.kode_ta || item.KODE_TA || "-";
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

const DataCalonSiswaPage = () => {
    const { user } = useAuth(); const alert = useAlert();
    const [rows, setRows] = useState([]); const [meta, setMeta] = useState(null);
    const [page, setPage] = useState(1); const [perPage, setPerPage] = useState(10);
    const [input, setInput] = useState(""); const [search, setSearch] = useState("");
    const [jalur, setJalur] = useState(""); const [kodeTa, setKodeTa] = useState("");
    const [jalurRows, setJalurRows] = useState([]); const [tahunOptions, setTahunOptions] = useState([]);
    const [loading, setLoading] = useState(false); const [detail, setDetail] = useState(null);
    const [formOpen, setFormOpen] = useState(false); const [selected, setSelected] = useState(null);
    const menus = actorMenuNames(user);
    const jalurOptions = useMemo(() => buildJalurOptions(jalurRows, kodeTa), [jalurRows, kodeTa]);
    const load = useCallback(async () => {
        setLoading(true); try { const response = await getDataCalonSiswa({ page, per_page: perPage, search, jalur, kode_ta: kodeTa }); setRows(response.data); setMeta(response.meta); }
        catch (error) { alert.error(error.message); } finally { setLoading(false); }
    }, [alert, jalur, kodeTa, page, perPage, search]);
    useEffect(() => { load(); }, [load]);
    useEffect(() => {
        let active = true;
        Promise.all([getJalurPendaftaran(), getTahunAjaran()])
            .then(([jalurResponse, tahunResponse]) => {
                if (!active) return;
                setJalurRows(jalurResponse.data || []);
                setTahunOptions((tahunResponse.data || []).map((item) => ({
                    value: String(item.kode_ta || item.KODE_TA),
                    label: formatTahunAjaran(item),
                })));
            })
            .catch((error) => alert.error(error.message || "Filter data calon siswa gagal dimuat."));

        return () => { active = false; };
    }, [alert]);
    useEffect(() => {
        if (jalur && !jalurOptions.some((option) => option.value === jalur)) {
            setJalur("");
        }
    }, [jalur, jalurOptions]);

    const show = async (item) => { try { const response = await getDetailCalonSiswa(item.kode_calon); setDetail(response.data); } catch (error) { alert.error(error.message); } };
    const edit = async (item) => {
        try {
            const response = await getDetailCalonSiswa(item.kode_calon);
            setSelected(response.data);
            setFormOpen(true);
        } catch (error) {
            alert.error(error.message);
        }
    };
    const remove = async (item) => {
        if (!await alert.confirm({ title: "Hapus Data Calon", message: `Hapus data ${item.nama_calon}?`, confirmText: "Ya, hapus", confirmClassName: "btn-danger" })) return;
        try { const response = await deleteDataCalonSiswa(item.kode_calon); alert.success(response.message); load(); } catch (error) { alert.error(error.message); }
    };
    const registration = getLatestPendaftaran(detail?.pendaftarans);
    const documents = registration?.dokumen_calon_siswas || [];
    const prestasis = detail?.prestasis || [];
    const preview = async (path) => {
        try {
            await openPpdbPreview(path);
        } catch (error) {
            alert.error(error.message);
        }
    };
    return <>
        <DataTable title="Data Calon Siswa" data={rows} loading={loading} meta={meta}
            columns={[
                { key: "number", label: "#", align: "center", sortable: false, render: (_, __, i) => ((meta?.current_page || 1) - 1) * (meta?.per_page || 10) + i + 1 },
                {
                    key: "pendaftarans",
                    label: "No. Pendaftaran",
                    render: (value) => getLatestPendaftaran(value)?.no_pendaftaran || "-",
                },
                { key: "nama_calon", label: "Calon Siswa", render: (value) => <div className="fw-semibold">{value}</div> },
                {
                    key: "jalur",
                    label: "Jalur",
                    render: (_, row) => getLatestPendaftaran(row.pendaftarans)?.jalur_pendaftaran?.nama_jalur || "-",
                },
                { key: "asal_sekolah", label: "Asal Sekolah", render: (value) => value || "-" },
                {
                    key: "tahun_ajaran",
                    label: "Tahun Ajaran",
                    render: (value) => [value?.ta, value?.semester].filter(Boolean).join(" - ") || "-",
                },
                { key: "actions", label: "Aksi", sortable: false, align: "center", render: (_, item) => <ActionMenu actions={[
                    { label: "Lihat Detail", onClick: () => show(item), color: "var(--brand-primary-500)" },
                    ...(menus.includes("data_calon_siswa_update") ? [{ label: "Ubah", onClick: () => edit(item), color: "var(--brand-secondary-500)" }] : []),
                    ...(menus.includes("data_calon_siswa_delete") ? [{ label: "Hapus", color: "var(--error)", onClick: () => remove(item) }] : []),
                ]} /> },
            ]}
            headerActions={<div className="d-flex flex-wrap align-items-center gap-2">
                {menus.includes("data_calon_siswa_create") && (
                    <ButtonAdd label="Tambah Calon Siswa" onClick={() => { setSelected(null); setFormOpen(true); }} />
                )}
                <FormSelect value={jalur} placeholder={null} wrapperClassName="mb-0" className="form-select-sm" style={{ width: "12rem" }} options={[{ value: "", label: "Semua jalur" }, ...jalurOptions]}
                    onChange={(e) => { setJalur(e.target.value); setPage(1); }} />
                <FormSelect value={kodeTa} placeholder={null} wrapperClassName="mb-0" className="form-select-sm" style={{ width: "13rem" }} options={[{ value: "", label: "Semua tahun ajaran" }, ...tahunOptions]}
                    onChange={(e) => { setKodeTa(e.target.value); setPage(1); }} />
            </div>}
            searchActions={<SearchInput value={input} placeholder="Cari nama calon atau email..." onChange={(value) => { setInput(value); if (!value) setSearch(""); }} onSearch={() => { setPage(1); setSearch(input); }} />}
            onPageChange={setPage} onPageSizeChange={(value) => { setPerPage(value); setPage(1); }} />
        <DataCalonSiswaFormModal
            show={formOpen}
            initialData={selected}
            onClose={() => setFormOpen(false)}
            onSuccess={(message) => {
                setFormOpen(false);
                setSelected(null);
                alert.success(message);
                load();
            }}
        />
        <DetailModal show={Boolean(detail)} onClose={() => setDetail(null)} title="Detail Calon Siswa" sections={[
            { title: "Data Diri", items: [
                { label: "Kode Calon", value: detail?.kode_calon },
                { label: "Jalur Pendaftaran", value: registration?.jalur_pendaftaran?.nama_jalur },
                { label: "Tahun Ajaran", value: [detail?.tahun_ajaran?.ta, detail?.tahun_ajaran?.semester].filter(Boolean).join(" - ") },
                { label: "Nama Calon", value: detail?.nama_calon },
                { label: "NISN", value: detail?.nisn_calon },
                { label: "NIK", value: detail?.nik_calon },
                { label: "Email", value: detail?.email_calon_siswa },
                { label: "Tempat Lahir", value: detail?.tempat_lahir_calon },
                { label: "Tanggal Lahir", value: formatDate(detail?.tgl_lahir_calon) },
                { label: "Jenis Kelamin", value: detail?.gender_calon }, { label: "Agama", value: detail?.agama_calon },
                { label: "Golongan Darah", value: detail?.goldar_calon },
                { label: "Nomor HP", value: detail?.no_hp_calon },
                { label: "Alamat Jalan", value: detail?.alamat_jalan_calon }, { label: "RT", value: detail?.rt_calon }, { label: "RW", value: detail?.rw_calon },
                { label: "Provinsi", value: detail?.provinsi_calon },
                { label: "Kota/Kabupaten", value: detail?.kota_kab_calon },
                { label: "Kecamatan", value: detail?.kecamatan_calon },
                { label: "Kelurahan", value: detail?.kelurahan_calon },
                { label: "Kode Pos", value: detail?.kode_pos_calon }, { label: "Status Tinggal", value: detail?.status_tinggal },
                { label: "Jarak Rumah", value: detail?.jarak_rumah }, { label: "Jenis Transportasi", value: detail?.jenis_transportasi },
            ]},
            { title: "Orang Tua / Wali", items: [
                { label: "Nama Ayah", value: detail?.nama_ayah }, { label: "Pekerjaan Ayah", value: detail?.pekerjaan_ayah },
                { label: "Penghasilan Ayah", value: formatCurrency(detail?.penghasilan_ayah) },
                { label: "Nama Ibu", value: detail?.nama_ibu }, { label: "Pekerjaan Ibu", value: detail?.pekerjaan_ibu },
                { label: "Penghasilan Ibu", value: formatCurrency(detail?.penghasilan_ibu) },
                { label: "Nama Wali", value: detail?.nama_wali }, { label: "Pekerjaan Wali", value: detail?.pekerjaan_wali },
                { label: "Alamat Wali", value: detail?.alamat_wali },
                { label: "Jumlah Penghasilan Orang Tua", value: formatCurrency(detail?.jumlah_penghasilan_ortu) },
                { label: "Bayar SPS", value: formatCurrency(registration?.bayar_sps) },
            ]},
            { title: "Data Akademik", items: [
                { label: "Asal Sekolah", value: detail?.asal_sekolah },
                { label: "Alamat Asal Sekolah", value: detail?.alamat_asal_sekolah },
                { label: "Akreditasi Sekolah Asal", value: detail?.status_asal_sekolah },
                { label: "Nilai Bahasa Indonesia", value: registration?.nilai_bhs_indo },
                { label: "Nilai Bahasa Inggris", value: registration?.nilai_bhs_ing },
                { label: "Nilai Matematika", value: registration?.nilai_mtk },
                { label: "Nilai IPA", value: registration?.nilai_ipa },
                { label: "Pilihan Prodi", value: registration?.pilihan_prodi },
                { label: "Ukuran Baju", value: registration?.ukuran_baju },
                { label: "Alasan Memilih Prodi", value: registration?.alasan_prodi },
                { label: "Hobi", value: registration?.hobi },
                { label: "Cita-cita", value: registration?.cita_cita },
                { label: "Organisasi Diikuti", value: registration?.organisasi_diikuti },
                { label: "Sumber Info", value: registration?.sumber_info },
                { label: "Alasan Daftar", value: registration?.alasan_daftar },
                { label: "Orang yang Dihormati", value: registration?.orang_dihormati },
            ]},
            { title: "Bukti Pembayaran", items: [
                { label: "Status Bukti Bayar", value: <StatusBadge value={registration?.status_verif_bayar} /> },
                {
                    label: "Link Bukti Bayar",
                    value: registration?.bukti_bayar ? (
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => preview(previewDataCalonPembayaranUrl(registration.id_pendaftaran))}>
                            <i className="bi bi-eye me-1" />Lihat Bukti Pembayaran
                        </button>
                    ) : "-",
                },
            ]},
            { title: "Prestasi", items: prestasis.length
                ? prestasis.map((item, index) => ({
                    label: `Prestasi ${index + 1}`,
                    value: [item.jenis_prestasi, item.nama_prestasi].filter(Boolean).join(" - ") || "-",
                }))
                : [{ label: "Prestasi", value: "-" }] },
            { title: "Dokumen Pendukung", columns: 4, items: documents.length ? documents.flatMap((document, index) => ([
                { label: `Dokumen ${index + 1} - Nama Dokumen`, value: document.nama_dokumen },
                { label: `Dokumen ${index + 1} - Jenis Dokumen`, value: document.jenis_dokumen },
                {
                    label: `Dokumen ${index + 1} - Lihat Dokumen`,
                    value: (
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => preview(previewDataCalonDokumenUrl(document.id_dokumen))}>
                            <i className="bi bi-eye me-1" />Lihat Dokumen
                        </button>
                    ),
                },
                { label: `Dokumen ${index + 1} - Status Dokumen`, value: <StatusBadge value={document.status_verif_dokumen} /> },
            ])) : [{ label: "Dokumen Pendukung", value: "Belum tersedia" }]},
        ]} />
    </>;
};

export default DataCalonSiswaPage;
