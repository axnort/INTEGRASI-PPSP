import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { ArrowLeft, Pencil, Plus, RefreshCw, Save, Trash2 } from "lucide-react";
import {
    fetchKelolaNilaiSiswa,
    saveDraftKelolaNilai,
} from "../../../api/kurikulum/apiRaport.js";
import { fetchRekapPresensiSiswaKelas } from "../../../api/kurikulum/apiPresensiSiswa.js";
import { requestKurikulumBase } from "../../../api/kurikulum/api.js";
import { useAlert } from "../../../hooks/useAlert.js";
import Button from "../../../components/ui/Button.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import FormTextarea from "../../../components/ui/FormTextarea.jsx";

const DEFAULT_KARAKTER = {
    Integritas: "",
    Religius: "",
    Nasionalis: "",
    Mandiri: "",
    "Gotong Royong": "",
};

const DEFAULT_KEHADIRAN = {
    sakit: 0,
    izin: 0,
    tanpaKeterangan: 0,
};

const formatStudentData = (payload) => {
    const data = payload?.data ?? {};
    const siswaKelas = data?.siswa_kelas ?? {};
    const siswa = data?.siswa ?? {};
    const kelas = data?.kelas ?? {};
    const tahunAjaran = data?.tahun_ajaran ?? {};
    const namaKelas = kelas?.KODE_KELAS || kelas?.NAMA_KELAS || "";

    const alamat = [
        siswa?.ALAMAT_JALAN_SISWA,
        siswa?.RT_SISWA ? `RT ${siswa.RT_SISWA}` : "",
        siswa?.RW_SISWA ? `RW ${siswa.RW_SISWA}` : "",
        siswa?.KELURAHAN_SISWA,
        siswa?.KECAMATAN_SISWA,
        siswa?.KOTA_KAB_SISWA,
    ].filter(Boolean).join(", ");

    return {
        idSiswaKelas: siswaKelas?.ID_SISWA_KELAS ?? "-",
        namaSiswa: siswa?.NAMA_SISWA_TETAP || siswa?.NAMA_SISWA || "-",
        nisn: siswa?.NISN_SISWA || "-",
        kelas: kelas?.KODE_KELAS || kelas?.NAMA_KELAS || "-",
        fase: namaKelas.startsWith("X") || namaKelas === "X" ? "E" : "F",
        tahunAjaran: tahunAjaran?.TA || data?.kode_ta || "-",
        semester: data?.semester || tahunAjaran?.SEMESTER || "-",
        namaSekolah: "SMK BOPKRI 2 Yogyakarta",
        alamat: alamat || "-",
    };
};

const formatNilaiRows = (payload) => {
    const rows = Array.isArray(payload?.data?.nilai) ? payload.data.nilai : [];

    return rows.map((item, index) => ({
        id: item?.ID_TR_RAPOR || `${item?.KODE_MAPEL || "mapel"}-${index}`,
        namaMapel: item?.NAMA_MAPEL || item?.KODE_MAPEL || "-",
        kelompok: item?.KELOMPOK_MAPEL || "Umum",
        nilaiAkhir: item?.NILAI_AKHIR_MAPEL ?? "-",
        capaian: item?.CAPAIAN_KOMPETENSI || "Capaian belum tersedia",
        raw: item,
    }));
};

const normalizeDraftWaliKelas = (draft = {}) => ({
    prestasi: Array.isArray(draft?.prestasi)
        ? draft.prestasi.map((item) => ({
            perolehan: item?.perolehan || "",
            keterangan: item?.keterangan || "",
        }))
        : [],
    karakter: {
        ...DEFAULT_KARAKTER,
        ...(draft?.karakter || {}),
    },
    catatanPerkembanganKarakter: draft?.catatan_perkembangan_karakter || "",
    kehadiran: {
        sakit: Number(draft?.kehadiran?.sakit ?? 0),
        izin: Number(draft?.kehadiran?.izin ?? 0),
        tanpaKeterangan: Number(
            draft?.kehadiran?.tanpa_keterangan ??
            draft?.kehadiran?.tanpaKeterangan ??
            0,
        ),
    },
    kenaikanKelas: draft?.kenaikan_kelas || "Naik",
    isVerified: Boolean(draft?.is_verified),
    verifiedAt: draft?.verified_at || null,
    updatedAt: draft?.updated_at || null,
});

function SectionCard({ title, subtitle, actions, children }) {
    return (
        <div className="card shadow-sm border-0 mb-3" style={{ borderRadius: "8px", overflow: "hidden" }}>
            <div className="card-header bg-white d-flex flex-wrap align-items-start justify-content-between gap-3 px-3 py-3">
                <div className="flex flex-col min-w-0">
                    <h3 className="card-title mb-1" style={{ fontWeight: 700, fontSize: "18px", lineHeight: 1.25 }}>
                        {title}
                    </h3>
                    {subtitle ? <div className="text-muted small">{subtitle}</div> : null}
                </div>
                {actions ? <div className="d-flex flex-wrap gap-2">{actions}</div> : null}
            </div>
            <div className="card-body px-3 py-3">
                {children}
            </div>
        </div>
    );
}

function InfoItem({ label, value }) {
    return (
        <div className="row g-2 small mb-2">
            <div className="col-5 col-md-4 fw-semibold text-body">{label}</div>
            <div className="col text-body">: {value || "-"}</div>
        </div>
    );
}

function KelolaNilaiPage() {
    const alert = useAlert();
    const navigate = useNavigate();
    const location = useLocation();
    const { idSiswaKelas } = useParams();
    const [searchParams] = useSearchParams();

    const [studentInfo, setStudentInfo] = useState(null);
    const [nilaiRows, setNilaiRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [actionMessage, setActionMessage] = useState("");
    const [resolvedKodeTa, setResolvedKodeTa] = useState(searchParams.get("KODE_TA") || location.state?.KODE_TA || "");
    const [savingDraft, setSavingDraft] = useState(false);

    const semester = searchParams.get("SEMESTER") || location.state?.SEMESTER || "1";

    useEffect(() => {
        const header = document.querySelector(".app-content-header");
        if (header) {
            header.style.display = "none";
        }
        return () => {
            if (header) {
                header.style.display = "";
            }
        };
    }, []);

    const [prestasiForm, setPrestasiForm] = useState({
        perolehan: "",
        keterangan: "",
    });
    const [prestasiList, setPrestasiList] = useState([]);
    const [editingPrestasiIndex, setEditingPrestasiIndex] = useState(null);
    const [karakterMap, setKarakterMap] = useState(DEFAULT_KARAKTER);
    const [catatanKarakter, setCatatanKarakter] = useState("");
    const [rekapAbsensi, setRekapAbsensi] = useState(DEFAULT_KEHADIRAN);
    const [kenaikanKelas, setKenaikanKelas] = useState("Naik");

    const applyDraftToState = (draft = {}) => {
        const normalized = normalizeDraftWaliKelas(draft);

        setPrestasiList(normalized.prestasi);
        setKarakterMap(normalized.karakter);
        setCatatanKarakter(normalized.catatanPerkembanganKarakter);
        setRekapAbsensi(normalized.kehadiran);
        setKenaikanKelas(normalized.kenaikanKelas);
    };

    useEffect(() => {
        let isMounted = true;

        const resolveActiveTa = async () => {
            if (resolvedKodeTa) return;

            try {
                const response = await requestKurikulumBase("", "/ta/active");
                const activeTa = response?.data ?? {};

                if (isMounted) {
                    setResolvedKodeTa(activeTa?.KODE_TA ? String(activeTa.KODE_TA) : "");
                }
            } catch (error) {
                if (isMounted) {
                    setErrorMessage(error?.response?.data?.message || error?.message || "Gagal mengambil tahun ajaran aktif.");
                    setLoading(false);
                }
            }
        };

        resolveActiveTa();

        return () => {
            isMounted = false;
        };
    }, [resolvedKodeTa]);

    const loadData = useCallback(async () => {
        if (!idSiswaKelas || !resolvedKodeTa || !semester) return;

        setLoading(true);
        setErrorMessage("");
        setActionMessage("");

        try {
            const result = await fetchKelolaNilaiSiswa(idSiswaKelas, {
                KODE_TA: resolvedKodeTa,
                SEMESTER: semester,
            });

            setStudentInfo(formatStudentData(result));
            setNilaiRows(formatNilaiRows(result));
            applyDraftToState(result?.data?.draft_wali_kelas || {});

            const presensi = await fetchRekapPresensiSiswaKelas(idSiswaKelas, {
                SEMESTER: semester,
            });
            const rekap = presensi?.data ?? {};

            setRekapAbsensi({
                sakit: Number(rekap.sakit ?? 0),
                izin: Number(rekap.izin ?? 0),
                tanpaKeterangan: Number(rekap.tanpa_keterangan ?? rekap.alpha ?? 0),
            });
        } catch (error) {
            setErrorMessage(error?.response?.data?.message || error?.message || "Gagal memuat halaman kelola nilai.");
        } finally {
            setLoading(false);
        }
    }, [idSiswaKelas, resolvedKodeTa, semester]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const buildDraftPayload = () => ({
        KODE_TA: resolvedKodeTa,
        SEMESTER: semester,
        prestasi: prestasiList,
        karakter: karakterMap,
        catatan_perkembangan_karakter: catatanKarakter,
        kehadiran: {
            sakit: Number(rekapAbsensi.sakit || 0),
            izin: Number(rekapAbsensi.izin || 0),
            tanpa_keterangan: Number(rekapAbsensi.tanpaKeterangan || 0),
        },
        kenaikan_kelas: kenaikanKelas,
    });

    const nilaiTableRows = useMemo(
        () => nilaiRows.map((row, index) => ({
            id: row.id || `${row.namaMapel}-${index}`,
            no: index + 1,
            kelompok: row.kelompok || "Umum",
            namaMapel: row.namaMapel || "-",
            nilaiAkhir: row.nilaiAkhir ?? "-",
            capaian: row.capaian || "-",
            raw: row.raw,
        })),
        [nilaiRows],
    );

    const nilaiTableColumns = [
        { key: "no", label: "No", align: "center", sortable: false },
        { key: "kelompok", label: "Kelompok", sortable: true, render: (value) => value || "-" },
        { key: "namaMapel", label: "Mata Pelajaran", sortable: true, render: (value) => value || "-" },
        { key: "nilaiAkhir", label: "Nilai Akhir", align: "center", sortable: true },
        { key: "capaian", label: "Capaian Kompetensi", sortable: false, render: (value) => value || "-" },
    ];

    const prestasiTableRows = useMemo(
        () => prestasiList.map((row, index) => ({
            id: `${row.perolehan || "prestasi"}-${index}`,
            no: index + 1,
            perolehan: row.perolehan || "-",
            keterangan: row.keterangan || "-",
            raw: row,
            index,
        })),
        [prestasiList],
    );

    const prestasiTableColumns = [
        { key: "no", label: "No", align: "center", sortable: false },
        { key: "perolehan", label: "Perolehan", sortable: true, render: (value) => value || "-" },
        { key: "keterangan", label: "Keterangan", sortable: false, render: (value) => value || "-" },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            sortable: false,
            render: (_, row) => (
                <div className="d-flex justify-content-center gap-2">
                    <Button type="button" size="sm" variant="" className="btn-primary" onClick={() => handleEditPrestasi(row.index)}>
                        <Pencil size={14} />
                    </Button>
                    <Button type="button" size="sm" variant="danger" onClick={() => handleDeletePrestasi(row.index)}>
                        <Trash2 size={14} />
                    </Button>
                </div>
            ),
        },
    ];

    const handleSubmitPrestasi = () => {
        if (!prestasiForm.perolehan.trim() && !prestasiForm.keterangan.trim()) {
            alert.error("Isi perolehan atau keterangan prestasi terlebih dahulu.");
            return;
        }

        if (editingPrestasiIndex !== null) {
            setPrestasiList((prev) =>
                prev.map((item, index) =>
                    index === editingPrestasiIndex ? { ...prestasiForm } : item,
                ),
            );
            setEditingPrestasiIndex(null);
        } else {
            setPrestasiList((prev) => [...prev, { ...prestasiForm }]);
        }

        setPrestasiForm({ perolehan: "", keterangan: "" });
    };

    const handleEditPrestasi = (index) => {
        setPrestasiForm(prestasiList[index] || { perolehan: "", keterangan: "" });
        setEditingPrestasiIndex(index);
    };

    const handleDeletePrestasi = (index) => {
        setPrestasiList((prev) => prev.filter((_, idx) => idx !== index));
        if (editingPrestasiIndex === index) {
            setEditingPrestasiIndex(null);
            setPrestasiForm({ perolehan: "", keterangan: "" });
        }
    };

    const handleSaveDraft = async () => {
        setSavingDraft(true);
        setActionMessage("");
        setErrorMessage("");

        try {
            const result = await saveDraftKelolaNilai(idSiswaKelas, buildDraftPayload());
            applyDraftToState(result?.data?.draft_wali_kelas || {});
            setActionMessage(result?.message || "Draft berhasil disimpan.");
            alert.success(result?.message || "Draft berhasil disimpan.");
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal menyimpan data rapor.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setSavingDraft(false);
        }
    };

    const isActionLoading = savingDraft;

    if (loading) {
        return <div className="p-8 text-center text-muted">Memuat data kelola nilai...</div>;
    }

    return (
        <div className="p-3 p-lg-4">
            <div className="mx-auto" style={{ maxWidth: "1440px" }}>
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                    <div>
                        <h2 className="mb-1" style={{ fontSize: "24px", fontWeight: 700 }}>
                            Kelola Nilai
                        </h2>
                        <div className="text-muted small">
                            {studentInfo?.namaSiswa || "Kelola catatan rapor wali kelas"}
                        </div>
                    </div>
                    <div className="d-flex flex-wrap gap-2">
                        <Button type="button" variant="outline" onClick={() => navigate(-1)}>
                            <div className="flex items-center">
                                <ArrowLeft size={16} className="me-2" />
                                Kembali
                            </div>
                        </Button>
                        <Button type="button" variant="primary" onClick={handleSaveDraft} disabled={isActionLoading}>
                            <div className="flex items-center">
                                <Save size={16} className="me-2" />
                                {savingDraft ? "Menyimpan..." : "Simpan"}
                            </div>
                        </Button>
                    </div>
                </div>

                <DataTable
                    columns={nilaiTableColumns}
                    data={nilaiTableRows}
                    loading={loading}
                    title="Nilai Akademik"
                    emptyText="Belum ada data nilai untuk siswa ini."
                />

                {actionMessage ? (
                    <div className="alert alert-success mt-3 mb-0" role="alert">
                        {actionMessage}
                    </div>
                ) : null}

                {errorMessage ? (
                    <div className="alert alert-danger mt-3 mb-0" role="alert">
                        {errorMessage}
                    </div>
                ) : null}

                <div className="row g-3 align-items-start mt-1">
                    <div className="col-12 col-lg-6">
                        <SectionCard
                            title="Informasi Siswa"
                            subtitle="Ringkasan data siswa dan konteks rapor"
                        >
                            <div className="row g-3 align-items-start">
                                <div className="col-12 col-md-6">
                                    <InfoItem label="Nama Siswa" value={studentInfo?.namaSiswa} />
                                    <InfoItem label="NISN" value={studentInfo?.nisn} />
                                    <InfoItem label="Nama Sekolah" value={studentInfo?.namaSekolah} />
                                    <InfoItem label="Alamat" value={studentInfo?.alamat} />
                                </div>
                                <div className="col-12 col-md-6">
                                    <InfoItem label="Kelas" value={studentInfo?.kelas} />
                                    <InfoItem label="Fase" value={studentInfo?.fase} />
                                    <InfoItem label="Tahun Ajaran" value={studentInfo?.tahunAjaran || resolvedKodeTa} />
                                    <InfoItem label="Semester" value={studentInfo?.semester || semester} />
                                </div>
                            </div>
                        </SectionCard>
                    </div>

                    <div className="col-12 col-lg-6">
                        <SectionCard title="Rekap Kehadiran dan Kenaikan Kelas">
                            <div className="row g-3 align-items-end">
                                <div className="col-12 col-md-4">
                                    <FormInput
                                        label="Sakit"
                                        type="number"
                                        min="0"
                                        value={rekapAbsensi.sakit}
                                        onChange={() => {}}
                                        disabled
                                    />
                                </div>
                                <div className="col-12 col-md-4">
                                    <FormInput
                                        label="Izin"
                                        type="number"
                                        min="0"
                                        value={rekapAbsensi.izin}
                                        onChange={() => {}}
                                        disabled
                                    />
                                </div>
                                <div className="col-12 col-md-4">
                                    <FormInput
                                        label="Tanpa Keterangan"
                                        type="number"
                                        min="0"
                                        value={rekapAbsensi.tanpaKeterangan}
                                        onChange={() => {}}
                                        disabled
                                    />
                                </div>
                            </div>

                            <div className="d-flex flex-wrap align-items-center gap-3 mt-2">
                                <span className="fw-semibold">Kenaikan Kelas:</span>
                                <div className="btn-group" role="group" aria-label="Kenaikan kelas">
                                    <Button
                                        type="button"
                                        variant={kenaikanKelas === "Naik" ? "primary" : "outline"}
                                        onClick={() => setKenaikanKelas("Naik")}
                                    >
                                        Naik
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={kenaikanKelas === "Tidak Naik" ? "primary" : "outline"}
                                        onClick={() => setKenaikanKelas("Tidak Naik")}
                                    >
                                        Tidak Naik
                                    </Button>
                                </div>
                            </div>
                        </SectionCard>
                    </div>
                </div>

                <div className="row g-3 align-items-start">
                    <div className="col-12 col-lg-6">
                        <SectionCard title="Prestasi Juara" subtitle="Tambahkan prestasi yang akan tampil di draft rapor">
                            <div className="row g-3">
                                <div className="col-12">
                                    <FormInput
                                        label="Perolehan"
                                        value={prestasiForm.perolehan}
                                        onChange={(event) => setPrestasiForm((prev) => ({ ...prev, perolehan: event.target.value }))}
                                        placeholder="Perolehan juara"
                                    />
                                    <FormTextarea
                                        label="Keterangan"
                                        value={prestasiForm.keterangan}
                                        onChange={(event) => setPrestasiForm((prev) => ({ ...prev, keterangan: event.target.value }))}
                                        placeholder="Deskripsi perlombaan"
                                        rows={4}
                                    />
                                    <Button 
                                        type="button" 
                                        variant="primary" 
                                        className="w-100 d-flex align-items-center justify-content-center" 
                                        onClick={handleSubmitPrestasi}
                                    >
                                        <Plus size={16} className="me-2" />
                                        {editingPrestasiIndex !== null ? "Ubah Prestasi" : "Tambah Prestasi"}
                                    </Button>
                                </div>
                                <div className="col-12">
                                    <DataTable
                                        columns={prestasiTableColumns}
                                        data={prestasiTableRows}
                                        title="Daftar Prestasi"
                                        emptyText="Belum ada prestasi juara."
                                    />
                                </div>
                            </div>
                        </SectionCard>
                    </div>

                    <div className="col-12 col-lg-6">
                        <SectionCard title="Karakter" subtitle="Deskripsi karakter yang dibangun">
                            <div className="row g-3">
                                {Object.keys(karakterMap).map((key) => (
                                    <div className="col-6 col-md-6" key={key}>
                                        <FormInput
                                            label={key}
                                            value={karakterMap[key]}
                                            onChange={(event) => setKarakterMap((prev) => ({ ...prev, [key]: event.target.value }))}
                                            placeholder="Deskripsi karakter"
                                        />
                                    </div>
                                ))}
                            </div>
                        </SectionCard>
                    </div>
                </div>

                <SectionCard
                    title="Catatan Perkembangan Siswa"
                    subtitle="Catatan wali kelas untuk perkembangan karakter siswa"
                >
                    <FormTextarea
                        value={catatanKarakter}
                        onChange={(event) => setCatatanKarakter(event.target.value)}
                        placeholder="Tulis catatan di sini..."
                        rows={5}
                    />
                </SectionCard>
            </div>
        </div>
    );
}

export default KelolaNilaiPage;
