/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from "react";
import DataTable from "../../components/ui/DataTable.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import { ButtonExportExcel } from "../../components/ui/Buttons.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import { DetailModal, StatusBadge } from "../../components/kesiswaan/ActorModuleUi.jsx";
import { downloadAlumniExcel, getAlumni, getDetailAlumni } from "../../api/kesiswaan/tracer-api.js";
import { useAlert } from "../../hooks/useAlert.js";
import { splitTracerActivityAnswer } from "../../utils/kesiswaan/tracerQuestions.js";

const formatTahunAjaran = (item) => (
    item?.tahun_ajaran
        ? [item.tahun_ajaran.TA, item.tahun_ajaran.SEMESTER].filter(Boolean).join(" - ")
        : item?.KODE_TA
) || "-";

const displayValue = (value) => (
    value === null || value === undefined || value === "" ? "-" : value
);

const getTracerAnswer = (answers, questionId) => (
    displayValue(answers.find((item) => Number(item.ID_MST_PERTANYAAN) === questionId)?.JAWABAN_PERTANYAAN)
);

const firstFilledAnswer = (answers, questionIds) => {
    for (const questionId of questionIds) {
        const answer = String(getTracerAnswer(answers, questionId) || "").trim();

        if (answer && answer !== "-") return answer;
    }

    return "-";
};

const joinFilled = (values) => values.filter((value) => value && value !== "-").join(", ") || "-";

const getTracerStatuses = (answers) => {
    const activities = splitTracerActivityAnswer(getTracerAnswer(answers, 6));
    const activity = activities.join(", ").toLowerCase().replace(/\s+/g, " ");
    const activityWithoutNegativeWork = activity.replace(/belum bekerja|belum kerja|tidak bekerja|tidak kerja/g, "");
    const statuses = [];

    if (activity.includes("kuliah") || activity.includes("studi")) statuses.push("Kuliah");
    if (activityWithoutNegativeWork.includes("bekerja") || activityWithoutNegativeWork.includes("kerja")) statuses.push("Bekerja");
    if (activity.includes("wirausaha") || activity.includes("bisnis") || activity.includes("usaha")) statuses.push("Wirausaha");
    if (activity.includes("belum bekerja") || activity.includes("belum kerja") || activity.includes("tidak bekerja") || activity.includes("tidak kerja")) statuses.push("Tidak Bekerja");
    if (activity.includes("lain")) statuses.push("Lainnya");
    if (!statuses.length && getTracerAnswer(answers, 11) !== "-") statuses.push("Bekerja");

    return [...new Set(statuses)];
};

const formatLinearitas = (answers) => {
    const rawValue = String(firstFilledAnswer(answers, [15, 21, 26])).toLowerCase();

    if (!rawValue || rawValue === "-") return "-";
    if (rawValue.includes("ya") || rawValue.includes("linear") || rawValue.includes("sesuai")) return "Linear";

    return "Tidak Linear";
};

const DataAlumniPage = () => {
    const alert = useAlert();
    const [rows, setRows] = useState([]); const [meta, setMeta] = useState(null);
    const [filters, setFilters] = useState({});
    const [page, setPage] = useState(1); const [perPage, setPerPage] = useState(10);
    const [input, setInput] = useState(""); const [search, setSearch] = useState("");
    const [kodeTa, setKodeTa] = useState(""); const [loading, setLoading] = useState(false); const [detail, setDetail] = useState(null);
    const load = useCallback(async () => {
        setLoading(true); try { const response = await getAlumni({ page, per_page: perPage, search, kode_ta: kodeTa }); setRows(response.data); setMeta(response.meta); setFilters(response.filters || {}); }
        catch (error) { alert.error(error.message); } finally { setLoading(false); }
    }, [alert, kodeTa, page, perPage, search]);
    useEffect(() => { load(); }, [load]);
    const tahunAjaranOptions = (filters.tahun_ajaran || []).map((item) => ({
        value: item.KODE_TA,
        label: [item.TA, item.SEMESTER].filter(Boolean).join(" - ") || item.KODE_TA,
    }));
    const show = async (item) => { try { const response = await getDetailAlumni(item.ID_SISWA_TETAP); setDetail(response.data); } catch (error) { alert.error(error.message); } };
    const answers = detail?.tracers || [];
    const tracerStatuses = getTracerStatuses(answers);
    const hasTracer = answers.some((item) => String(item.JAWABAN_PERTANYAAN || "").trim() !== "");
    const aktivitasUtama = getTracerAnswer(answers, 6);
    const tujuanTracer = (
        tracerStatuses.includes("Bekerja") && getTracerAnswer(answers, 11) !== "-"
            ? getTracerAnswer(answers, 11)
            : tracerStatuses.includes("Kuliah") && getTracerAnswer(answers, 24) !== "-"
                ? getTracerAnswer(answers, 24)
                : tracerStatuses.includes("Wirausaha") && getTracerAnswer(answers, 22) !== "-"
                    ? getTracerAnswer(answers, 22)
                    : aktivitasUtama
    );
    const detailSections = [
        { title: "Identitas Alumni", items: [
            { label: "Nama Alumni", value: detail?.NAMA_SISWA_TETAP },
            { label: "NISN", value: detail?.NISN_SISWA },
            { label: "Tahun Ajaran", value: formatTahunAjaran(detail) },
            { label: "Program Keahlian", value: detail?.program_keahlian?.NAMA_PROG_KEAHLIAN },
            { label: "Tahun Lulus", value: detail?.TAHUN_LULUS },
            { label: "Status Tracer", value: <StatusBadge value={hasTracer ? "Sudah Mengisi" : "Belum Mengisi"} /> },
            { label: "Email", value: detail?.EMAIL_SISWA },
            { label: "No. HP", value: detail?.NO_HP_SISWA },
            { label: "Jenis Kelamin", value: detail?.GENDER_SISWA },
            { label: "Alamat", value: detail?.ALAMAT_JALAN_SISWA },
        ]},
        { title: "Ringkasan Tracer", items: [
            { label: "Aktivitas Utama", value: aktivitasUtama },
            { label: "Tujuan", value: tujuanTracer },
            { label: "Linearitas", value: formatLinearitas(answers) },
            { label: "Status Pernikahan", value: getTracerAnswer(answers, 1) },
            { label: "Provinsi Domisili", value: getTracerAnswer(answers, 2) },
            { label: "Kota/Kabupaten Domisili", value: getTracerAnswer(answers, 3) },
        ]},
        ...(tracerStatuses.includes("Bekerja") ? [{
            title: "Detail Pekerjaan",
            items: [
                { label: "Perusahaan", value: getTracerAnswer(answers, 11) },
                { label: "Jabatan", value: getTracerAnswer(answers, 10) },
                { label: "Lokasi Kerja", value: joinFilled([getTracerAnswer(answers, 13), getTracerAnswer(answers, 12), getTracerAnswer(answers, 14)]) },
                { label: "Masa Tunggu", value: getTracerAnswer(answers, 8) },
                { label: "Pendapatan", value: firstFilledAnswer(answers, [28, 27]) },
                { label: "Sertifikat Kompetensi", value: getTracerAnswer(answers, 9) },
            ],
        }] : []),
        ...(tracerStatuses.includes("Kuliah") ? [{
            title: "Detail Studi Lanjut",
            items: [
                { label: "Kampus", value: getTracerAnswer(answers, 24) },
                { label: "Program Studi / Jenjang", value: joinFilled([getTracerAnswer(answers, 23), getTracerAnswer(answers, 25)]) },
                { label: "Linearitas", value: formatLinearitas(answers) },
                { label: "Pendapatan Sambil Kuliah", value: firstFilledAnswer(answers, [32, 31, 34, 33]) },
            ],
        }] : []),
        ...(tracerStatuses.includes("Wirausaha") ? [{
            title: "Detail Wirausaha",
            items: [
                { label: "Bidang / Produk Usaha", value: firstFilledAnswer(answers, [22, 19]) },
                { label: "Lokasi Usaha", value: joinFilled([getTracerAnswer(answers, 17), getTracerAnswer(answers, 16), getTracerAnswer(answers, 18)]) },
                { label: "Pendapatan", value: firstFilledAnswer(answers, [30, 29]) },
            ],
        }] : []),
        { title: "Jawaban Tracer Lengkap", items: answers.map((item) => ({
            label: item.pertanyaan_tracer?.PERTANYAAN_TRACER || `Pertanyaan ${item.ID_MST_PERTANYAAN}`,
            value: item.JAWABAN_PERTANYAAN,
        })) },
    ];

    return <>
        <DataTable title="Data Alumni" data={rows} loading={loading} meta={meta}
            columns={[
                { key: "number", label: "#", align: "center", sortable: false, render: (_, __, i) => ((meta?.current_page || 1) - 1) * (meta?.per_page || 10) + i + 1 },
                { key: "NAMA_SISWA_TETAP", label: "Alumni", render: (value, row) => <><div className="fw-semibold">{value}</div><small className="text-muted">NISN {row.NISN_SISWA || "-"}</small></> },
                { key: "program_keahlian", label: "Program Keahlian", render: (value) => value?.NAMA_PROG_KEAHLIAN || "-" },
                { key: "tahun_ajaran", label: "Tahun Ajaran", render: (_, row) => formatTahunAjaran(row) },
                { key: "TAHUN_LULUS", label: "Tahun Lulus", align: "center" },
                { key: "tracers_count", label: "Status Tracer", align: "center", render: (value) => <StatusBadge value={value > 0 ? "Sudah Mengisi" : "Belum Mengisi"} /> },
                { key: "actions", label: "Aksi", sortable: false, align: "center", render: (_, item) => <ActionMenu actions={[{ label: "Lihat Detail", onClick: () => show(item), color: "var(--brand-primary-500)" }]} /> },
            ]}
            searchActions={<SearchInput value={input} placeholder="Cari nama alumni atau NISN..." onChange={(value) => { setInput(value); if (!value) setSearch(""); }} onSearch={() => { setPage(1); setSearch(input); }} />}
            headerActions={<FormSelect value={kodeTa} placeholder={null} wrapperClassName="mb-0" className="form-select-sm" style={{ width: "13rem" }} options={[{ value: "", label: "Semua tahun ajaran" }, ...tahunAjaranOptions]}
                onChange={(e) => { setKodeTa(e.target.value); setPage(1); }} />}
            exportActions={<ButtonExportExcel label="Export Alumni" onClick={() => downloadAlumniExcel({ search, kode_ta: kodeTa })} />}
            onPageChange={setPage} onPageSizeChange={(value) => { setPerPage(value); setPage(1); }} />
        <DetailModal show={Boolean(detail)} onClose={() => setDetail(null)} title="Detail Alumni" sections={detailSections} />
    </>;
};

export default DataAlumniPage;
