import { useCallback, useEffect, useState } from "react";
import AkademikStep from "../../components/kesiswaan/calon-siswa-pendaftaran/AkademikStep.jsx";
import DataDiriStep from "../../components/kesiswaan/calon-siswa-pendaftaran/DataDiriStep.jsx";
import DokumenStep from "../../components/kesiswaan/calon-siswa-pendaftaran/DokumenStep.jsx";
import OrangTuaStep from "../../components/kesiswaan/calon-siswa-pendaftaran/OrangTuaStep.jsx";
import PendaftaranStepper, { PENDAFTARAN_STEPS } from "../../components/kesiswaan/calon-siswa-pendaftaran/PendaftaranStepper.jsx";
import ReviewSubmitStep from "../../components/kesiswaan/calon-siswa-pendaftaran/ReviewSubmitStep.jsx";
import {
    getCalonSiswaJalurPendaftaran,
    getCalonSiswaKecamatan,
    getCalonSiswaKelurahan,
    getCalonSiswaKotaKabupaten,
    getCalonSiswaPendaftaran,
    getCalonSiswaProgramKeahlian,
    getCalonSiswaProvinsi,
    previewCalonSiswaDokumen,
    saveDraftCalonSiswaPendaftaran,
    submitCalonSiswaPendaftaran,
} from "../../api/kesiswaan/calon-siswa-auth-api.js";
import { useAlert } from "../../hooks/useAlert.js";

const steps = PENDAFTARAN_STEPS;

const initialForm = {
    JALUR_PENDAF: "",
    NAMA_CALON: "",
    EMAIL_CALON_SISWA: "",
    NISN_CALON: "",
    NIK_CALON: "",
    TEMPAT_LAHIR_CALON: "",
    TGL_LAHIR_CALON: "",
    GENDER_CALON: "",
    AGAMA_CALON: "",
    GOLDAR_CALON: "",
    NO_HP_CALON: "",
    ALAMAT_JALAN_CALON: "",
    RT_CALON: "",
    RW_CALON: "",
    KELURAHAN_CALON: "",
    KECAMATAN_CALON: "",
    KOTA_KAB_CALON: "",
    PROVINSI_CALON: "",
    KODE_POS_CALON: "",
    STATUS_TINGGAL: "",
    JARAK_RUMAH: "",
    JENIS_TRANSPORTASI: "",
    NAMA_AYAH: "",
    PEKERJAAN_AYAH: "",
    PENGHASILAN_AYAH: "",
    NAMA_IBU: "",
    PEKERJAAN_IBU: "",
    PENGHASILAN_IBU: "",
    NAMA_WALI: "",
    PEKERJAAN_WALI: "",
    ALAMAT_WALI: "",
    JUMLAH_PENGHASILAN_ORTU: "",
    BAYAR_SPS: "",
    ASAL_SEKOLAH: "",
    ALAMAT_ASAL_SEKOLAH: "",
    STATUS_ASAL_SEKOLAH: "",
    NILAI_BHS_INDO: "",
    NILAI_BHS_ING: "",
    NILAI_MTK: "",
    NILAI_IPA: "",
    PILIHAN_PRODI: "",
    UKURAN_BAJU: "",
    SUMBER_INFO: "",
    ALASAN_DAFTAR: "",
    ALASAN_PRODI: "",
    HOBI: "",
    CITA_CITA: "",
    ORGANISASI_DIIKUTI: "",
    ORANG_DIHORMATI: "",
};

const emptyDokumen = {
    id_dokumen: null,
    NAMA_DOKUMEN: "",
    JENIS_DOKUMEN: "",
    FILE_DOKUMEN: null,
    LINK_DOKUMEN_CALON_EXISTING: "",
    status_verif_dokumen: "",
};

const REQUIRED_DOKUMENS = [
    { NAMA_DOKUMEN: "Ijazah SMP", JENIS_DOKUMEN: "Ijazah SMP", required: true },
    { NAMA_DOKUMEN: "Rapot Semester 1", JENIS_DOKUMEN: "Rapot (2 semester akhir)", required: true },
    { NAMA_DOKUMEN: "Kartu Keluarga", JENIS_DOKUMEN: "Kartu Keluarga", required: true },
    { NAMA_DOKUMEN: "Akta Kelahiran", JENIS_DOKUMEN: "Akta Kelahiran", required: true },
    { NAMA_DOKUMEN: "Pas Foto", JENIS_DOKUMEN: "Pas Foto", required: true },
];

const OPTIONAL_RAPOT_DOKUMEN = {
    NAMA_DOKUMEN: "Rapot Semester 2",
    JENIS_DOKUMEN: "Rapot (2 semester akhir)",
    required: false,
};

const emptyPrestasi = {
    JENIS_PRESTASI: "",
    NAMA_PRESTASI: "",
};

const selectOptions = {
    GENDER_CALON: ["Laki-laki", "Perempuan"],
    AGAMA_CALON: ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu"],
    GOLDAR_CALON: ["A", "B", "AB", "O"],
    STATUS_ASAL_SEKOLAH: ["A", "B", "C", "Belum Terakreditasi"],
    UKURAN_BAJU: ["S", "M", "L", "XL", "XXL"],
    JENIS_DOKUMEN: ["Ijazah SMP", "Rapot (2 semester akhir)", "Kartu Keluarga", "Akta Kelahiran", "Pas Foto"],
    JENIS_PRESTASI: ["Akademik", "Non-akademik"],
};

const DOCUMENT_TYPE_LIMITS = {
    "Ijazah SMP": 1,
    "Rapot (2 semester akhir)": 2,
    "Kartu Keluarga": 1,
    "Akta Kelahiran": 1,
    "Pas Foto": 1,
};

const createPresetDokumen = (preset, existing = {}) => ({
    ...emptyDokumen,
    ...existing,
    NAMA_DOKUMEN: existing.NAMA_DOKUMEN || "",
    JENIS_DOKUMEN: preset.JENIS_DOKUMEN,
    isRequiredPreset: preset.required,
    isPresetDokumen: true,
});

const getDocumentTypeLimitMessage = (dokumens, currentIndex, type) => {
    const limit = DOCUMENT_TYPE_LIMITS[type];
    if (!limit) return "";

    const usedCount = dokumens.filter((dokumen, index) => (
        index !== currentIndex && dokumen.JENIS_DOKUMEN === type
    )).length;

    return usedCount >= limit
        ? `${type} maksimal dapat dipilih ${limit} kali.`
        : "";
};

const getMissingDocumentTypes = (dokumens) => {
    const uploadedTypes = new Set(
        dokumens
            .filter((dokumen) => (
                dokumen.FILE_DOKUMEN
                || dokumen.LINK_DOKUMEN_CALON_EXISTING
                || dokumen.id_dokumen
            ))
            .map((dokumen) => dokumen.JENIS_DOKUMEN)
            .filter(Boolean),
    );

    return selectOptions.JENIS_DOKUMEN.filter((type) => !uploadedTypes.has(type));
};

const requiredFieldsByStep = {
    0: [
        ["NAMA_CALON", "Nama Calon"],
        ["NISN_CALON", "NISN"],
        ["NIK_CALON", "NIK"],
        ["EMAIL_CALON_SISWA", "Email"],
        ["TEMPAT_LAHIR_CALON", "Tempat Lahir"],
        ["TGL_LAHIR_CALON", "Tanggal Lahir"],
        ["GENDER_CALON", "Jenis Kelamin"],
        ["AGAMA_CALON", "Agama"],
        ["NO_HP_CALON", "Nomor HP"],
        ["ALAMAT_JALAN_CALON", "Alamat Jalan"],
        ["RT_CALON", "RT"],
        ["RW_CALON", "RW"],
        ["PROVINSI_CALON", "Provinsi"],
        ["KOTA_KAB_CALON", "Kota/Kabupaten"],
        ["KECAMATAN_CALON", "Kecamatan"],
        ["KELURAHAN_CALON", "Kelurahan"],
        ["KODE_POS_CALON", "Kode Pos"],
        ["STATUS_TINGGAL", "Status Tinggal"],
        ["JARAK_RUMAH", "Jarak Rumah"],
    ],
    1: [
        ["NAMA_AYAH", "Nama Ayah"],
        ["PEKERJAAN_AYAH", "Pekerjaan Ayah"],
        ["PENGHASILAN_AYAH", "Penghasilan Ayah"],
        ["NAMA_IBU", "Nama Ibu"],
        ["PEKERJAAN_IBU", "Pekerjaan Ibu"],
        ["PENGHASILAN_IBU", "Penghasilan Ibu"],
        ["JUMLAH_PENGHASILAN_ORTU", "Jumlah Penghasilan Orang Tua"],
        ["BAYAR_SPS", "Bayar SPS"],
    ],
    2: [
        ["JALUR_PENDAF", "Jalur Pendaftaran"],
        ["ASAL_SEKOLAH", "Asal Sekolah"],
        ["ALAMAT_ASAL_SEKOLAH", "Alamat Asal Sekolah"],
        ["STATUS_ASAL_SEKOLAH", "Akreditasi Sekolah Asal"],
        ["NILAI_BHS_INDO", "Nilai Bahasa Indonesia"],
        ["NILAI_BHS_ING", "Nilai Bahasa Inggris"],
        ["NILAI_MTK", "Nilai Matematika"],
        ["NILAI_IPA", "Nilai IPA"],
        ["PILIHAN_PRODI", "Program Keahlian"],
        ["UKURAN_BAJU", "Ukuran Baju"],
        ["ALASAN_PRODI", "Alasan Memilih Prodi"],
        ["HOBI", "Hobi"],
        ["CITA_CITA", "Cita-cita"],
        ["SUMBER_INFO", "Sumber Info"],
        ["ALASAN_DAFTAR", "Alasan Daftar"],
    ],
};

const optionList = (items) => items.map((item) => ({ value: item, label: item }));

const latestPendaftaran = (profile) => {
    if (!Array.isArray(profile?.pendaftarans) || profile.pendaftarans.length === 0) {
        return null;
    }

    return [...profile.pendaftarans].sort(
        (left, right) => Number(right.id_pendaftaran || 0) - Number(left.id_pendaftaran || 0),
    )[0];
};

const normalizedStatus = (value) => String(value || "").trim().toUpperCase();

const getDokumenRows = (pendaftaran) => (
    pendaftaran?.dokumen_calon_siswas || pendaftaran?.dokumenCalonSiswas || []
);

const isDokumenDitolak = (dokumen) => (
    normalizedStatus(dokumen?.status_verif_dokumen || dokumen?.STATUS_VERIF_DOKUMEN) === "DITOLAK"
);

const hasRejectedDocument = (pendaftaran) => (
    getDokumenRows(pendaftaran).some(isDokumenDitolak)
);

const isPendaftaranLocked = (pendaftaran) => {
    const status = normalizedStatus(pendaftaran?.status_pendaf || pendaftaran?.STATUS_PENDAF);

    if (["DITERIMA", "TIDAK_DITERIMA"].includes(status)) {
        return true;
    }

    if (status === "TERKIRIM") {
        return !hasRejectedDocument(pendaftaran);
    }

    return false;
};

const getError = (errors, key) => errors?.[key]?.[0] || "";

const getFirstErrorMessage = (errors) => (
    Object.values(errors || {})
        .flat()
        .find((message) => typeof message === "string")
    || ""
);

const isEmptyValue = (value) => value === null || value === undefined || String(value).trim() === "";

const onlyDigits = (value) => String(value ?? "").replace(/\D/g, "");

const appendIfFilled = (formData, key, value) => {
    if (value !== null && value !== undefined && value !== "") {
        formData.append(key, value);
    }
};

const openBlob = (blob) => {
    const url = window.URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => window.URL.revokeObjectURL(url), 60_000);
};

const mapFromProfile = (profile) => {
    const latest = latestPendaftaran(profile);
    return {
        ...initialForm,
        JALUR_PENDAF: latest?.jalur_pendaf ?? "",
        NAMA_CALON: profile?.nama_calon || "",
        EMAIL_CALON_SISWA: profile?.email_calon_siswa || "",
        NISN_CALON: profile?.nisn_calon || "",
        NIK_CALON: profile?.nik_calon || "",
        TEMPAT_LAHIR_CALON: profile?.tempat_lahir_calon || "",
        TGL_LAHIR_CALON: profile?.tgl_lahir_calon || "",
        GENDER_CALON: profile?.gender_calon || "",
        AGAMA_CALON: profile?.agama_calon || "",
        GOLDAR_CALON: profile?.goldar_calon || "",
        NO_HP_CALON: profile?.no_hp_calon || "",
        ALAMAT_JALAN_CALON: profile?.alamat_jalan_calon || "",
        RT_CALON: profile?.rt_calon || "",
        RW_CALON: profile?.rw_calon || "",
        KELURAHAN_CALON: profile?.kelurahan_calon || "",
        KECAMATAN_CALON: profile?.kecamatan_calon || "",
        KOTA_KAB_CALON: profile?.kota_kab_calon || "",
        PROVINSI_CALON: profile?.provinsi_calon || "",
        KODE_POS_CALON: profile?.kode_pos_calon || "",
        STATUS_TINGGAL: profile?.status_tinggal || "",
        JARAK_RUMAH: profile?.jarak_rumah || "",
        JENIS_TRANSPORTASI: profile?.jenis_transportasi || "",
        NAMA_AYAH: profile?.nama_ayah || "",
        PEKERJAAN_AYAH: profile?.pekerjaan_ayah || "",
        PENGHASILAN_AYAH: profile?.penghasilan_ayah ?? "",
        NAMA_IBU: profile?.nama_ibu || "",
        PEKERJAAN_IBU: profile?.pekerjaan_ibu || "",
        PENGHASILAN_IBU: profile?.penghasilan_ibu ?? "",
        NAMA_WALI: profile?.nama_wali || "",
        PEKERJAAN_WALI: profile?.pekerjaan_wali || "",
        ALAMAT_WALI: profile?.alamat_wali || "",
        JUMLAH_PENGHASILAN_ORTU: profile?.jumlah_penghasilan_ortu ?? "",
        BAYAR_SPS: latest?.bayar_sps ?? "",
        ASAL_SEKOLAH: profile?.asal_sekolah || "",
        ALAMAT_ASAL_SEKOLAH: profile?.alamat_asal_sekolah || "",
        STATUS_ASAL_SEKOLAH: profile?.status_asal_sekolah || "",
        NILAI_BHS_INDO: latest?.nilai_bhs_indo ?? "",
        NILAI_BHS_ING: latest?.nilai_bhs_ing ?? "",
        NILAI_MTK: latest?.nilai_mtk ?? "",
        NILAI_IPA: latest?.nilai_ipa ?? "",
        PILIHAN_PRODI: latest?.pilihan_prodi || "",
        UKURAN_BAJU: latest?.ukuran_baju || "",
        SUMBER_INFO: latest?.sumber_info || "",
        ALASAN_DAFTAR: latest?.alasan_daftar || "",
        ALASAN_PRODI: latest?.alasan_prodi || "",
        HOBI: latest?.hobi || "",
        CITA_CITA: latest?.cita_cita || "",
        ORGANISASI_DIIKUTI: latest?.organisasi_diikuti || "",
        ORANG_DIHORMATI: latest?.orang_dihormati || "",
    };
};

const mapDokumen = (latest) => {
    const rows = latest?.dokumen_calon_siswas || [];
    const mappedRows = rows.map((item) => ({
        id_dokumen: item.id_dokumen,
        NAMA_DOKUMEN: item.nama_dokumen || "",
        JENIS_DOKUMEN: item.jenis_dokumen || "",
        FILE_DOKUMEN: null,
        LINK_DOKUMEN_CALON_EXISTING: item.link_dokumen_calon || "",
        status_verif_dokumen: item.status_verif_dokumen || "",
    }));

    const usedIndexes = new Set();
    const findExisting = (predicate) => {
        const index = mappedRows.findIndex((item, itemIndex) => !usedIndexes.has(itemIndex) && predicate(item));
        if (index === -1) return null;
        usedIndexes.add(index);
        return mappedRows[index];
    };

    const requiredRows = REQUIRED_DOKUMENS.map((preset) => {
        const existing = findExisting((item) => {
            if (item.JENIS_DOKUMEN !== preset.JENIS_DOKUMEN) return false;
            if (preset.JENIS_DOKUMEN !== "Rapot (2 semester akhir)") return true;

            return /semester\s*1/i.test(item.NAMA_DOKUMEN) || !/semester\s*2/i.test(item.NAMA_DOKUMEN);
        });

        return createPresetDokumen(preset, existing || {});
    });

    const optionalRapot = findExisting((item) => (
        item.JENIS_DOKUMEN === OPTIONAL_RAPOT_DOKUMEN.JENIS_DOKUMEN
    ));

    return optionalRapot
        ? [...requiredRows, createPresetDokumen(OPTIONAL_RAPOT_DOKUMEN, optionalRapot)]
        : requiredRows;
};

const hasDocumentValue = (dokumen) => (
    !isEmptyValue(dokumen.NAMA_DOKUMEN)
    || !isEmptyValue(dokumen.JENIS_DOKUMEN)
    || Boolean(dokumen.FILE_DOKUMEN)
    || !isEmptyValue(dokumen.LINK_DOKUMEN_CALON_EXISTING)
    || Boolean(dokumen.id_dokumen)
);

const hasDraftDocumentValue = (dokumen) => (
    !isEmptyValue(dokumen.NAMA_DOKUMEN)
    || Boolean(dokumen.FILE_DOKUMEN)
    || !isEmptyValue(dokumen.LINK_DOKUMEN_CALON_EXISTING)
    || Boolean(dokumen.id_dokumen)
);

const hasPrestasiValue = (prestasi) => (
    !isEmptyValue(prestasi.JENIS_PRESTASI) || !isEmptyValue(prestasi.NAMA_PRESTASI)
);

const buildFormData = (form, dokumens, prestasis, options = {}) => {
    const { includeEmptyValues = false } = options;
    const formData = new FormData();
    Object.entries(form).forEach(([key, value]) => {
        if (includeEmptyValues) {
            formData.append(key, value ?? "");
            return;
        }

        appendIfFilled(formData, key, value);
    });

    dokumens.forEach((item, index) => {
        if (includeEmptyValues) {
            if (!hasDraftDocumentValue(item)) return;

            formData.append(`dokumen[${index}][NAMA_DOKUMEN]`, item.NAMA_DOKUMEN ?? "");
            formData.append(`dokumen[${index}][JENIS_DOKUMEN]`, item.JENIS_DOKUMEN ?? "");
        } else {
            if (!hasDocumentValue(item)) return;

            appendIfFilled(formData, `dokumen[${index}][NAMA_DOKUMEN]`, item.NAMA_DOKUMEN);
            appendIfFilled(formData, `dokumen[${index}][JENIS_DOKUMEN]`, item.JENIS_DOKUMEN);
        }

        appendIfFilled(formData, `dokumen[${index}][LINK_DOKUMEN_CALON_EXISTING]`, item.LINK_DOKUMEN_CALON_EXISTING);
        if (item.FILE_DOKUMEN) formData.append(`dokumen[${index}][FILE_DOKUMEN]`, item.FILE_DOKUMEN);
    });

    prestasis.forEach((item, index) => {
        if (!hasPrestasiValue(item)) return;

        if (includeEmptyValues) {
            formData.append(`prestasi[${index}][JENIS_PRESTASI]`, item.JENIS_PRESTASI ?? "");
            formData.append(`prestasi[${index}][NAMA_PRESTASI]`, item.NAMA_PRESTASI ?? "");
            return;
        }

        appendIfFilled(formData, `prestasi[${index}][JENIS_PRESTASI]`, item.JENIS_PRESTASI);
        appendIfFilled(formData, `prestasi[${index}][NAMA_PRESTASI]`, item.NAMA_PRESTASI);
    });

    return formData;
};

const CalonSiswaPendaftaranPage = () => {
    const alert = useAlert();
    const [step, setStep] = useState(0);
    const [profile, setProfile] = useState(null);
    const [form, setForm] = useState(initialForm);
    const [dokumens, setDokumens] = useState(() => REQUIRED_DOKUMENS.map((preset) => createPresetDokumen(preset)));
    const [prestasis, setPrestasis] = useState([{ ...emptyPrestasi }]);
    const [jalurOptions, setJalurOptions] = useState([]);
    const [programOptions, setProgramOptions] = useState([]);
    const [provinsi, setProvinsi] = useState([]);
    const [kota, setKota] = useState([]);
    const [kecamatan, setKecamatan] = useState([]);
    const [kelurahan, setKelurahan] = useState([]);
    const [wilayahIds, setWilayahIds] = useState({
        provinsi: "",
        kota: "",
        kecamatan: "",
        kelurahan: "",
    });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [agree, setAgree] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [profileResponse, jalurResponse, programResponse, provinsiResponse] = await Promise.all([
                getCalonSiswaPendaftaran(),
                getCalonSiswaJalurPendaftaran(),
                getCalonSiswaProgramKeahlian(),
                getCalonSiswaProvinsi(),
            ]);

            const nextProfile = profileResponse.data;
            const latest = latestPendaftaran(nextProfile);
            setProfile(nextProfile);
            if (hasRejectedDocument(latest) || isPendaftaranLocked(latest)) {
                setStep(4);
            }
            setForm(mapFromProfile(nextProfile));
            setWilayahIds({ provinsi: "", kota: "", kecamatan: "", kelurahan: "" });
            setDokumens(mapDokumen(latest));
            setPrestasis(
                Array.isArray(nextProfile?.prestasis) && nextProfile.prestasis.length
                    ? nextProfile.prestasis.map((item) => ({
                        JENIS_PRESTASI: item.jenis_prestasi || "",
                        NAMA_PRESTASI: item.nama_prestasi || "",
                    }))
                    : [{ ...emptyPrestasi }],
            );
            setJalurOptions((jalurResponse.data || []).map((item) => ({
                value: item.id_jalur_pendaftaran,
                label: item.nama_jalur,
            })));
            setProgramOptions((programResponse.data || []).map((item) => ({
                value: item.NAMA_PROG_KEAHLIAN,
                label: item.NAMA_PROG_KEAHLIAN,
            })));
            setProvinsi(provinsiResponse.data || []);
        } catch (error) {
            alert.error(error.message || "Data pendaftaran gagal dimuat.");
        } finally {
            setLoading(false);
        }
    }, [alert]);

    useEffect(() => { load(); }, [load]);

    useEffect(() => {
        if (!form.PROVINSI_CALON || !provinsi.length || wilayahIds.provinsi) return;
        const selected = provinsi.find((item) => item.nama_prov === form.PROVINSI_CALON);
        if (selected) {
            setWilayahIds((current) => ({
                ...current,
                provinsi: String(selected.id_provinsi),
            }));
        }
    }, [form.PROVINSI_CALON, provinsi, wilayahIds.provinsi]);

    useEffect(() => {
        if (!wilayahIds.provinsi) {
            setKota([]);
            return;
        }

        getCalonSiswaKotaKabupaten(wilayahIds.provinsi)
            .then((response) => setKota(response.data || []))
            .catch((error) => {
                setKota([]);
                alert.error(error.message || "Data kota/kabupaten gagal dimuat.");
            });
    }, [alert, wilayahIds.provinsi]);

    useEffect(() => {
        if (!form.KOTA_KAB_CALON || !kota.length || wilayahIds.kota) return;
        const selected = kota.find((item) => item.nama_kota_kab === form.KOTA_KAB_CALON);
        if (selected) {
            setWilayahIds((current) => ({
                ...current,
                kota: String(selected.id_kota_kab),
            }));
        }
    }, [form.KOTA_KAB_CALON, kota, wilayahIds.kota]);

    useEffect(() => {
        if (!wilayahIds.kota) {
            setKecamatan([]);
            return;
        }

        getCalonSiswaKecamatan(wilayahIds.kota)
            .then((response) => setKecamatan(response.data || []))
            .catch((error) => {
                setKecamatan([]);
                alert.error(error.message || "Data kecamatan gagal dimuat.");
            });
    }, [alert, wilayahIds.kota]);

    useEffect(() => {
        if (!form.KECAMATAN_CALON || !kecamatan.length || wilayahIds.kecamatan) return;
        const selected = kecamatan.find((item) => item.nama_kec === form.KECAMATAN_CALON);
        if (selected) {
            setWilayahIds((current) => ({
                ...current,
                kecamatan: String(selected.id_kecamatan),
            }));
        }
    }, [form.KECAMATAN_CALON, kecamatan, wilayahIds.kecamatan]);

    useEffect(() => {
        if (!wilayahIds.kecamatan) {
            setKelurahan([]);
            return;
        }

        getCalonSiswaKelurahan(wilayahIds.kecamatan)
            .then((response) => setKelurahan(response.data || []))
            .catch((error) => {
                setKelurahan([]);
                alert.error(error.message || "Data kelurahan gagal dimuat.");
            });
    }, [alert, wilayahIds.kecamatan]);

    useEffect(() => {
        if (!form.KELURAHAN_CALON || !kelurahan.length || wilayahIds.kelurahan) return;
        const selected = kelurahan.find((item) => item.nama_kel === form.KELURAHAN_CALON);
        if (selected) {
            setWilayahIds((current) => ({
                ...current,
                kelurahan: String(selected.id_kelurahan),
            }));
        }
    }, [form.KELURAHAN_CALON, kelurahan, wilayahIds.kelurahan]);

    const latest = latestPendaftaran(profile);
    const documentRejected = hasRejectedDocument(latest);
    const rejectedDokumens = dokumens.filter(isDokumenDitolak);
    const unresolvedRejectedDokumens = rejectedDokumens.filter((dokumen) => !dokumen.FILE_DOKUMEN);
    const locked = isPendaftaranLocked(latest);
    const canSubmit = latest?.status_verif_bayar === "TERVERIFIKASI"
        && unresolvedRejectedDokumens.length === 0
        && !locked;

    const updateForm = (key, value) => {
        setForm((current) => ({ ...current, [key]: value }));
        setErrors((current) => {
            const next = { ...current };
            delete next[key];
            return next;
        });
    };

    const clearErrors = (...keys) => {
        setErrors((current) => {
            const next = { ...current };
            keys.forEach((key) => delete next[key]);
            return next;
        });
    };

    const selectProvinsi = (event) => {
        const value = event.target.value;
        const selected = provinsi.find((item) => String(item.id_provinsi) === value);
        setWilayahIds({ provinsi: value, kota: "", kecamatan: "", kelurahan: "" });
        setForm((current) => ({
            ...current,
            PROVINSI_CALON: selected?.nama_prov || "",
            KOTA_KAB_CALON: "",
            KECAMATAN_CALON: "",
            KELURAHAN_CALON: "",
        }));
        clearErrors("PROVINSI_CALON", "KOTA_KAB_CALON", "KECAMATAN_CALON", "KELURAHAN_CALON");
    };

    const selectKota = (event) => {
        const value = event.target.value;
        const selected = kota.find((item) => String(item.id_kota_kab) === value);
        setWilayahIds((current) => ({
            ...current,
            kota: value,
            kecamatan: "",
            kelurahan: "",
        }));
        setForm((current) => ({
            ...current,
            KOTA_KAB_CALON: selected?.nama_kota_kab || "",
            KECAMATAN_CALON: "",
            KELURAHAN_CALON: "",
        }));
        clearErrors("KOTA_KAB_CALON", "KECAMATAN_CALON", "KELURAHAN_CALON");
    };

    const selectKecamatan = (event) => {
        const value = event.target.value;
        const selected = kecamatan.find((item) => String(item.id_kecamatan) === value);
        setWilayahIds((current) => ({
            ...current,
            kecamatan: value,
            kelurahan: "",
        }));
        setForm((current) => ({
            ...current,
            KECAMATAN_CALON: selected?.nama_kec || "",
            KELURAHAN_CALON: "",
        }));
        clearErrors("KECAMATAN_CALON", "KELURAHAN_CALON");
    };

    const selectKelurahan = (event) => {
        const value = event.target.value;
        const selected = kelurahan.find((item) => String(item.id_kelurahan) === value);
        setWilayahIds((current) => ({ ...current, kelurahan: value }));
        setForm((current) => ({
            ...current,
            KELURAHAN_CALON: selected?.nama_kel || "",
        }));
        clearErrors("KELURAHAN_CALON");
    };

    const updatePrestasi = (index, key, value) => {
        setPrestasis((current) => current.map((item, itemIndex) => (
            itemIndex === index ? { ...item, [key]: value } : item
        )));
        clearErrors(`prestasi.${index}.${key}`);
    };

    const addPrestasi = () => {
        if (prestasis.length === 0) {
            setPrestasis([{ ...emptyPrestasi }]);
            return;
        }

        const lastIndex = prestasis.length - 1;
        const lastPrestasi = prestasis[lastIndex] || emptyPrestasi;
        const nextErrors = {};

        if (isEmptyValue(lastPrestasi.JENIS_PRESTASI)) {
            nextErrors[`prestasi.${lastIndex}.JENIS_PRESTASI`] = ["Jenis prestasi wajib diisi."];
        }

        if (isEmptyValue(lastPrestasi.NAMA_PRESTASI)) {
            nextErrors[`prestasi.${lastIndex}.NAMA_PRESTASI`] = ["Nama prestasi wajib diisi."];
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors((current) => ({ ...current, ...nextErrors }));
            alert.error("Lengkapi prestasi terakhir sebelum menambah prestasi baru.");
            return;
        }

        setPrestasis((current) => [...current, { ...emptyPrestasi }]);
    };

    const removePrestasi = (index) => {
        setPrestasis((current) => (
            current.length === 1
                ? [{ ...emptyPrestasi }]
                : current.filter((_, itemIndex) => itemIndex !== index)
        ));
        setErrors((current) => {
            const next = {};
            Object.entries(current).forEach(([key, value]) => {
                if (!key.startsWith("prestasi.")) next[key] = value;
            });
            return next;
        });
    };

    const updateDokumen = (index, key, value) => {
        if (key === "JENIS_DOKUMEN" && dokumens[index]?.isPresetDokumen) {
            return;
        }

        if (key === "JENIS_DOKUMEN" && value) {
            const limitMessage = getDocumentTypeLimitMessage(dokumens, index, value);

            if (limitMessage) {
                setErrors((current) => ({
                    ...current,
                    [`dokumen.${index}.JENIS_DOKUMEN`]: [limitMessage],
                }));
                alert.error(limitMessage);
                return;
            }
        }

        setDokumens((current) => current.map((item, itemIndex) => (
            itemIndex === index
                ? {
                    ...item,
                    [key]: value,
                    ...(key === "JENIS_DOKUMEN" ? { FILE_DOKUMEN: null } : {}),
                }
                : item
        )));
        clearErrors(`dokumen.${index}.${key}`);
    };

    const addDokumen = () => {
        if (dokumens.some((dokumen) => !dokumen.isRequiredPreset && dokumen.JENIS_DOKUMEN === OPTIONAL_RAPOT_DOKUMEN.JENIS_DOKUMEN)) {
            alert.error("Rapot Semester 2 sudah ditambahkan.");
            return;
        }

        if (dokumens.length === 0) {
            setDokumens(REQUIRED_DOKUMENS.map((preset) => createPresetDokumen(preset)));
            return;
        }

        setDokumens((current) => [...current, createPresetDokumen(OPTIONAL_RAPOT_DOKUMEN)]);
    };

    const removeDokumen = (index) => {
        if (dokumens[index]?.isRequiredPreset) {
            alert.error("Dokumen wajib tidak dapat dihapus.");
            return;
        }

        setDokumens((current) => current.filter((_, itemIndex) => itemIndex !== index));
        setErrors((current) => {
            const next = {};
            Object.entries(current).forEach(([key, value]) => {
                if (!key.startsWith("dokumen.")) next[key] = value;
            });
            return next;
        });
    };

    const handleSave = async (submit = false) => {
        setSaving(true);
        setErrors({});

        if (submit) {
            if (unresolvedRejectedDokumens.length > 0) {
                const names = unresolvedRejectedDokumens
                    .map((dokumen) => dokumen.NAMA_DOKUMEN || dokumen.JENIS_DOKUMEN || "Dokumen")
                    .join(", ");
                const message = `Dokumen yang ditolak wajib diunggah ulang sebelum dikirim: ${names}`;
                setErrors({ dokumen: [message] });
                setStep(3);
                alert.error(message);
                setSaving(false);
                return;
            }

            const missingDocumentTypes = getMissingDocumentTypes(dokumens);

            if (missingDocumentTypes.length > 0) {
                const message = `Jenis dokumen yang belum diunggah: ${missingDocumentTypes.join(", ")}`;
                setErrors({ dokumen: [message] });
                setStep(3);
                alert.error(message);
                setSaving(false);
                return;
            }
        }

        try {
            const payload = buildFormData(form, dokumens, prestasis, {
                includeEmptyValues: !submit,
            });
            const response = submit
                ? await submitCalonSiswaPendaftaran(payload)
                : await saveDraftCalonSiswaPendaftaran(payload);
            alert.success(response.message || (submit ? "Pendaftaran berhasil dikirim." : "Draft berhasil disimpan."));
            await load();
            if (submit) setStep(4);
        } catch (error) {
            setErrors(error.data?.errors || {});
            alert.error(error.message || "Pendaftaran gagal disimpan.");
        } finally {
            setSaving(false);
        }
    };

    const validateCurrentStep = () => {
        const nextErrors = {};

        (requiredFieldsByStep[step] || []).forEach(([key, label]) => {
            if (isEmptyValue(form[key])) {
                nextErrors[key] = [`${label} wajib diisi.`];
            }
        });

        if (
            step === 0
            && !isEmptyValue(form.EMAIL_CALON_SISWA)
            && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(form.EMAIL_CALON_SISWA).trim())
        ) {
            nextErrors.EMAIL_CALON_SISWA = ["Format email tidak valid."];
        }

        if (step === 0) {
            const nisn = onlyDigits(form.NISN_CALON);
            const nik = onlyDigits(form.NIK_CALON);
            const nomorHp = onlyDigits(form.NO_HP_CALON);
            const rt = onlyDigits(form.RT_CALON);
            const rw = onlyDigits(form.RW_CALON);
            const kodePos = onlyDigits(form.KODE_POS_CALON);

            if (nisn && nisn.length !== 10) {
                nextErrors.NISN_CALON = ["NISN harus 10 digit."];
            }

            if (nik && nik.length !== 16) {
                nextErrors.NIK_CALON = ["NIK harus 16 digit."];
            }

            if (nomorHp && (nomorHp.length < 10 || nomorHp.length > 15)) {
                nextErrors.NO_HP_CALON = ["Nomor HP harus 10 sampai 15 digit."];
            }

            if (rt && rt.length > 3) {
                nextErrors.RT_CALON = ["RT maksimal 3 digit."];
            }

            if (rw && rw.length > 3) {
                nextErrors.RW_CALON = ["RW maksimal 3 digit."];
            }

            if (kodePos && kodePos.length !== 5) {
                nextErrors.KODE_POS_CALON = ["Kode pos harus 5 digit."];
            }
        }

        if (step === 1) {
            [
                ["PENGHASILAN_AYAH", "Penghasilan Ayah"],
                ["PENGHASILAN_IBU", "Penghasilan Ibu"],
                ["JUMLAH_PENGHASILAN_ORTU", "Jumlah Penghasilan Orang Tua"],
                ["BAYAR_SPS", "Bayar SPS"],
            ].forEach(([key, label]) => {
                if (!isEmptyValue(form[key]) && (Number.isNaN(Number(form[key])) || Number(form[key]) < 0)) {
                    nextErrors[key] = [`${label} harus berupa angka minimal 0.`];
                }
            });
        }

        if (step === 2) {
            [
                ["NILAI_BHS_INDO", "Nilai Bahasa Indonesia"],
                ["NILAI_BHS_ING", "Nilai Bahasa Inggris"],
                ["NILAI_MTK", "Nilai Matematika"],
                ["NILAI_IPA", "Nilai IPA"],
            ].forEach(([key, label]) => {
                if (!isEmptyValue(form[key]) && (Number.isNaN(Number(form[key])) || Number(form[key]) < 0 || Number(form[key]) > 100)) {
                    nextErrors[key] = [`${label} harus di antara 0 sampai 100.`];
                }
            });

            prestasis.forEach((prestasi, index) => {
                const hasValue = !isEmptyValue(prestasi.JENIS_PRESTASI) || !isEmptyValue(prestasi.NAMA_PRESTASI);
                if (!hasValue) return;

                if (isEmptyValue(prestasi.JENIS_PRESTASI)) {
                    nextErrors[`prestasi.${index}.JENIS_PRESTASI`] = ["Jenis prestasi wajib diisi."];
                }

                if (isEmptyValue(prestasi.NAMA_PRESTASI)) {
                    nextErrors[`prestasi.${index}.NAMA_PRESTASI`] = ["Nama prestasi wajib diisi."];
                }
            });
        }

        if (step === 3) {
            dokumens.forEach((dokumen, index) => {
                if (isEmptyValue(dokumen.NAMA_DOKUMEN)) {
                    nextErrors[`dokumen.${index}.NAMA_DOKUMEN`] = ["Nama dokumen wajib diisi."];
                }

                if (isEmptyValue(dokumen.JENIS_DOKUMEN)) {
                    nextErrors[`dokumen.${index}.JENIS_DOKUMEN`] = ["Jenis dokumen wajib dipilih."];
                }

                if (!dokumen.FILE_DOKUMEN && !dokumen.LINK_DOKUMEN_CALON_EXISTING && !dokumen.id_dokumen) {
                    nextErrors[`dokumen.${index}.FILE_DOKUMEN`] = ["File dokumen wajib diunggah."];
                }

                if (isDokumenDitolak(dokumen) && !dokumen.FILE_DOKUMEN) {
                    nextErrors[`dokumen.${index}.FILE_DOKUMEN`] = ["Dokumen yang ditolak wajib diunggah ulang."];
                }

                const limitMessage = getDocumentTypeLimitMessage(
                    dokumens,
                    index,
                    dokumen.JENIS_DOKUMEN,
                );

                if (limitMessage) {
                    nextErrors[`dokumen.${index}.JENIS_DOKUMEN`] = [limitMessage];
                }
            });

            const missingDocumentTypes = getMissingDocumentTypes(dokumens);

            if (missingDocumentTypes.length > 0) {
                nextErrors.dokumen = [`Jenis dokumen yang belum diunggah: ${missingDocumentTypes.join(", ")}`];
            }
        }

        setErrors((current) => {
            const cleanErrors = { ...current };

            (requiredFieldsByStep[step] || []).forEach(([key]) => {
                delete cleanErrors[key];
            });

            if (step === 3) {
                delete cleanErrors.dokumen;
                dokumens.forEach((_, index) => {
                    delete cleanErrors[`dokumen.${index}.NAMA_DOKUMEN`];
                    delete cleanErrors[`dokumen.${index}.JENIS_DOKUMEN`];
                    delete cleanErrors[`dokumen.${index}.FILE_DOKUMEN`];
                });
            }

            if (step === 2) {
                prestasis.forEach((_, index) => {
                    delete cleanErrors[`prestasi.${index}.JENIS_PRESTASI`];
                    delete cleanErrors[`prestasi.${index}.NAMA_PRESTASI`];
                });
            }

            return {
                ...cleanErrors,
                ...nextErrors,
            };
        });

        return Object.keys(nextErrors).length === 0;
    };

    const handleNext = async () => {
        if (step >= steps.length - 1 || saving) return;

        if (locked) {
            setStep((value) => Math.min(steps.length - 1, value + 1));
            return;
        }

        if (!validateCurrentStep()) {
            alert.error("Periksa kembali data pada bagian ini.");
            return;
        }

        if (step === 3) {
            setSaving(true);
            setErrors({});

            try {
                const payload = buildFormData(form, dokumens, prestasis, {
                    includeEmptyValues: true,
                });
                const response = await saveDraftCalonSiswaPendaftaran(payload);
                setDokumens(mapDokumen(response.data));
                await load();
            } catch (error) {
                const nextErrors = error.data?.errors || {};
                const errorMessage = getFirstErrorMessage(nextErrors) || error.message || "Dokumen gagal diperiksa.";
                setErrors(nextErrors);
                alert.error(errorMessage);
                return;
            } finally {
                setSaving(false);
            }
        }

        setStep((value) => Math.min(steps.length - 1, value + 1));
    };

    const previewDokumen = async (dokumen) => {
        try {
            if (dokumen.FILE_DOKUMEN) {
                openBlob(dokumen.FILE_DOKUMEN);
                return;
            }
            if (!dokumen.id_dokumen) return;
            const blob = await previewCalonSiswaDokumen(dokumen.id_dokumen);
            openBlob(blob);
        } catch (error) {
            alert.error(error.message || "Dokumen gagal dibuka.");
        }
    };

    const commonStepProps = { form, errors, getError, updateForm, locked };
    const content = [
        <DataDiriStep
            key="data-diri"
            {...commonStepProps}
            loading={loading}
            optionList={optionList}
            selectOptions={selectOptions}
            wilayahIds={wilayahIds}
            provinsi={provinsi}
            kota={kota}
            kecamatan={kecamatan}
            kelurahan={kelurahan}
            selectProvinsi={selectProvinsi}
            selectKota={selectKota}
            selectKecamatan={selectKecamatan}
            selectKelurahan={selectKelurahan}
        />,
        <OrangTuaStep key="orang-tua" {...commonStepProps} />,
        <AkademikStep
            key="akademik"
            {...commonStepProps}
            optionList={optionList}
            selectOptions={selectOptions}
            jalurOptions={jalurOptions}
            programOptions={programOptions}
            prestasis={prestasis}
            updatePrestasi={updatePrestasi}
            removePrestasi={removePrestasi}
            addPrestasi={addPrestasi}
        />,
        <DokumenStep
            key="dokumen"
            dokumens={dokumens}
            errors={errors}
            getError={getError}
            locked={locked}
            documentRejected={documentRejected}
            isDokumenDitolak={isDokumenDitolak}
            optionList={optionList}
            selectOptions={selectOptions}
            updateDokumen={updateDokumen}
            removeDokumen={removeDokumen}
            addDokumen={addDokumen}
            previewDokumen={previewDokumen}
        />,
        <ReviewSubmitStep
            key="review"
            form={form}
            dokumens={dokumens}
            prestasis={prestasis}
            jalurOptions={jalurOptions}
            locked={locked}
            agree={agree}
            setAgree={setAgree}
            setStep={setStep}
            previewDokumen={previewDokumen}
            isEmptyValue={isEmptyValue}
            hasPrestasiValue={hasPrestasiValue}
            hasDocumentValue={hasDocumentValue}
        />,
    ][step];

    return (
        <div className="d-flex flex-column gap-3">
            <PendaftaranStepper step={step} completed={locked} />

            <div className="card shadow-sm border-0" style={{ borderRadius: 8 }}>
                <div className="card-body calon-siswa-form-content-card">
                    <div className="d-flex flex-column flex-lg-row justify-content-between gap-3 mb-4">
                        <div>
                            <h5 className="fw-bold mb-1">{steps[step]}</h5>
                            <p className="text-muted mb-0">Lengkapi data pendaftaran sesuai bagian yang sedang aktif.</p>
                        </div>
                    </div>

                    {documentRejected && !loading && (
                        <div className="alert alert-danger py-2 mb-3">
                            <div className="fw-semibold">Dokumen ditolak. Silakan unggah ulang dokumen yang benar, lalu kirim kembali pendaftaran.</div>
                            {rejectedDokumens.length > 0 && (
                                <ul className="mb-0 mt-2 ps-3">
                                    {rejectedDokumens.map((dokumen, index) => (
                                        <li key={`${dokumen.id_dokumen || dokumen.NAMA_DOKUMEN || "dokumen"}-${index}`}>
                                            <span className="fw-semibold">{dokumen.NAMA_DOKUMEN || `Dokumen ${index + 1}`}</span>
                                            {dokumen.JENIS_DOKUMEN ? <span> - {dokumen.JENIS_DOKUMEN}</span> : null}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}

                    {loading ? <div className="text-muted">Memuat data pendaftaran...</div> : content}

                    <div className="d-flex flex-column flex-md-row justify-content-between gap-3 border-top pt-3 mt-4">
                        <div className="d-flex gap-2">
                            <button type="button" className="btn btn-outline-secondary" disabled={step === 0 || saving} onClick={() => setStep((value) => Math.max(0, value - 1))}>Sebelumnya</button>
                            <button type="button" className="btn btn-primary" disabled={step === steps.length - 1 || saving} onClick={handleNext}>
                                {saving && step === 3 ? "Memeriksa..." : "Berikutnya"}
                            </button>
                        </div>
                        {!locked && (
                            <div className="d-flex gap-2">
                                <button type="button" className="btn btn-outline-primary" disabled={saving} onClick={() => handleSave(false)}>{saving ? "Menyimpan..." : "Simpan Draft"}</button>
                                <button type="button" className="btn btn-success" disabled={saving || !canSubmit || !agree} onClick={() => handleSave(true)}>{saving ? "Mengirim..." : "Kirim Pendaftaran"}</button>
                            </div>
                        )}
                    </div>

                    {!canSubmit && !locked && (
                        <div className="alert alert-warning py-2 mt-3 mb-0">
                            {unresolvedRejectedDokumens.length > 0
                                ? "Formulir belum bisa dikirim karena masih ada dokumen ditolak yang belum diunggah ulang."
                                : "Formulir hanya bisa dikirim setelah bukti pembayaran berstatus terverifikasi."}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CalonSiswaPendaftaranPage;
