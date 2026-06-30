/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState } from "react";
import Modal from "../ui/Modal.jsx";
import FormInput from "../ui/FormInput.jsx";
import FormSelect from "../ui/FormSelect.jsx";
import FormTextarea from "../ui/FormTextarea.jsx";
import FormFileInput from "../ui/FormFileInput.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import {
    createDataCalonSiswa,
    getDataCalonSiswa,
    getJalurPendaftaran,
    getKecamatan,
    getKelurahan,
    getKotaKabupaten,
    getProgramKeahlian,
    getProvinsi,
    getTahunAjaran,
    openPpdbPreview,
    previewDataCalonDokumenUrl,
    previewDataCalonPembayaranUrl,
    updateDataCalonSiswa,
} from "../../api/kesiswaan/ppdb-api.js";

const EMPTY_FORM = {
    KODE_CALON: "",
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
    PROVINSI_CALON: "",
    KOTA_KAB_CALON: "",
    KECAMATAN_CALON: "",
    KELURAHAN_CALON: "",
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
    ALASAN_PRODI: "",
    HOBI: "",
    CITA_CITA: "",
    ORGANISASI_DIIKUTI: "",
    SUMBER_INFO: "",
    ALASAN_DAFTAR: "",
    ORANG_DIHORMATI: "",
};

const EMPTY_DOKUMEN = {
    ID_DOKUMEN: "",
    NAMA_DOKUMEN: "",
    JENIS_DOKUMEN: "",
    LINK_DOKUMEN_CALON_EXISTING: "",
    FILE_DOKUMEN: null,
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

const EMPTY_PRESTASI = { JENIS_PRESTASI: "", NAMA_PRESTASI: "" };

const OPTIONS = {
    gender: ["Laki-laki", "Perempuan"],
    agama: ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu"],
    goldar: ["A", "B", "AB", "O"],
    akreditasi: ["A", "B", "C", "Belum Terakreditasi"],
    ukuran: ["S", "M", "L", "XL", "XXL"],
    dokumen: ["Ijazah SMP", "Rapot (2 semester akhir)", "Kartu Keluarga", "Akta Kelahiran", "Pas Foto"],
    prestasi: ["Akademik", "Non-akademik"],
};

const DOCUMENT_TYPE_LIMITS = {
    "Ijazah SMP": 1,
    "Rapot (2 semester akhir)": 2,
    "Kartu Keluarga": 1,
    "Akta Kelahiran": 1,
    "Pas Foto": 1,
};

const createPresetDokumen = (preset, existing = {}) => ({
    ...EMPTY_DOKUMEN,
    ...existing,
    NAMA_DOKUMEN: existing.NAMA_DOKUMEN || "",
    JENIS_DOKUMEN: preset.JENIS_DOKUMEN,
    isRequiredPreset: preset.required,
    isPresetDokumen: true,
});

const mapDokumensToPresets = (rows = []) => {
    const mappedRows = rows.map((item) => ({
        ID_DOKUMEN: item.id_dokumen || "",
        NAMA_DOKUMEN: item.nama_dokumen || "",
        JENIS_DOKUMEN: item.jenis_dokumen || "",
        LINK_DOKUMEN_CALON_EXISTING: item.link_dokumen_calon || "",
        FILE_DOKUMEN: null,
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

    const optionalRapot = findExisting((item) => item.JENIS_DOKUMEN === OPTIONAL_RAPOT_DOKUMEN.JENIS_DOKUMEN);

    return optionalRapot
        ? [...requiredRows, createPresetDokumen(OPTIONAL_RAPOT_DOKUMEN, optionalRapot)]
        : requiredRows;
};

const INPUT_PLACEHOLDERS = {
    NAMA_CALON: "Masukkan nama lengkap calon siswa",
    EMAIL_CALON_SISWA: "Contoh: nama@email.com",
    NISN_CALON: "Masukkan 10 digit NISN",
    NIK_CALON: "Masukkan 16 digit NIK",
    TEMPAT_LAHIR_CALON: "Contoh: Yogyakarta",
    NO_HP_CALON: "Contoh: 081234567890",
    RT_CALON: "Contoh: 001",
    RW_CALON: "Contoh: 002",
    KODE_POS_CALON: "Masukkan 5 digit kode pos",
    STATUS_TINGGAL: "Contoh: Bersama orang tua",
    JARAK_RUMAH: "Contoh: 5 km",
    JENIS_TRANSPORTASI: "Contoh: Sepeda motor",
    NAMA_AYAH: "Masukkan nama lengkap ayah",
    PEKERJAAN_AYAH: "Contoh: Karyawan swasta",
    PENGHASILAN_AYAH: "Contoh: 5000000",
    NAMA_IBU: "Masukkan nama lengkap ibu",
    PEKERJAAN_IBU: "Contoh: Wiraswasta",
    PENGHASILAN_IBU: "Contoh: 3000000",
    NAMA_WALI: "Masukkan nama lengkap wali",
    PEKERJAAN_WALI: "Contoh: Pegawai negeri sipil",
    JUMLAH_PENGHASILAN_ORTU: "Contoh: 8000000",
    BAYAR_SPS: "Masukkan nominal kesanggupan SPS",
    ASAL_SEKOLAH: "Masukkan nama sekolah asal",
    NILAI_BHS_INDO: "Contoh: 85",
    NILAI_BHS_ING: "Contoh: 85",
    NILAI_MTK: "Contoh: 85",
    NILAI_IPA: "Contoh: 85",
    HOBI: "Contoh: Membaca dan olahraga",
    CITA_CITA: "Contoh: Pengusaha",
    ORGANISASI_DIIKUTI: "Contoh: OSIS, Pramuka",
    SUMBER_INFO: "Contoh: Media sosial sekolah",
    ORANG_DIHORMATI: "Contoh: Orang tua",
};

const SELECT_PLACEHOLDERS = {
    KODE_CALON: "Pilih akun calon siswa",
    GENDER_CALON: "Pilih jenis kelamin",
    AGAMA_CALON: "Pilih agama",
    GOLDAR_CALON: "Pilih golongan darah",
    JALUR_PENDAF: "Pilih jalur pendaftaran",
    STATUS_ASAL_SEKOLAH: "Pilih akreditasi sekolah",
    PILIHAN_PRODI: "Pilih program keahlian",
    UKURAN_BAJU: "Pilih ukuran baju",
};

const asOptions = (items) => items.map((value) => ({ value, label: value }));
const latestPendaftaran = (item) => (
    [...(item?.pendaftarans || [])].sort((a, b) => Number(b.id_pendaftaran) - Number(a.id_pendaftaran))[0] || null
);

const mapInitialForm = (item) => {
    if (!item) return EMPTY_FORM;
    const registration = latestPendaftaran(item);

    return Object.keys(EMPTY_FORM).reduce((result, key) => {
        const snakeKey = key.toLowerCase();
        result[key] = registration?.[snakeKey] ?? item?.[snakeKey] ?? "";
        return result;
    }, {
        ...EMPTY_FORM,
        KODE_CALON: item.kode_calon || "",
        JALUR_PENDAF: registration?.jalur_pendaf || "",
    });
};

const Section = ({ title, children }) => (
    <section className="mb-4">
        <h6 className="fw-bold text-primary border-bottom pb-2 mb-3">{title}</h6>
        <div className="data-calon-form-grid">{children}</div>
    </section>
);

const Field = ({ wide = false, children }) => (
    <div className={wide ? "data-calon-form-field-wide" : "data-calon-form-field"}>{children}</div>
);

const DataCalonSiswaFormModal = ({ show, onClose, initialData, onSuccess }) => {
    const alert = useAlert();
    const isEdit = Boolean(initialData);
    const [form, setForm] = useState(EMPTY_FORM);
    const [accounts, setAccounts] = useState([]);
    const [jalur, setJalur] = useState([]);
    const [programs, setPrograms] = useState([]);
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
    const [buktiBayar, setBuktiBayar] = useState(null);
    const [dokumens, setDokumens] = useState(() => REQUIRED_DOKUMENS.map((preset) => createPresetDokumen(preset)));
    const [prestasis, setPrestasis] = useState([{ ...EMPTY_PRESTASI }]);
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState("");
    const [saving, setSaving] = useState(false);
    const [loadingOptions, setLoadingOptions] = useState(false);

    useEffect(() => {
        if (!show) return;

        const registration = latestPendaftaran(initialData);
        setForm(mapInitialForm(initialData));
        setBuktiBayar(null);
        setDokumens(mapDokumensToPresets(registration?.dokumen_calon_siswas || []));
        setPrestasis(initialData?.prestasis?.length
            ? initialData.prestasis.map((item) => ({
                JENIS_PRESTASI: item.jenis_prestasi || "",
                NAMA_PRESTASI: item.nama_prestasi || "",
            }))
            : [{ ...EMPTY_PRESTASI }]);
        setErrors({});
        setFormError("");
        setWilayahIds({ provinsi: "", kota: "", kecamatan: "", kelurahan: "" });

        let active = true;
        setLoadingOptions(true);
        Promise.all([
            getDataCalonSiswa({ available_accounts: 1 }),
            getTahunAjaran(),
            getProgramKeahlian(),
            getProvinsi(),
        ]).then(async ([accountResponse, tahunResponse, programResponse, provinsiResponse]) => {
            if (!active) return;
            setAccounts(accountResponse.data.filter((item) => !item.pendaftarans?.length));
            const tahunAjaranAktif = (tahunResponse.data || []).find((item) => Number(item.is_current || item.IS_CURRENT) === 1);
            const kodeTaAktif = tahunAjaranAktif ? String(tahunAjaranAktif.kode_ta || tahunAjaranAktif.KODE_TA) : "";
            const jalurResponse = await getJalurPendaftaran({
                page: 1,
                per_page: 100,
                kode_ta: kodeTaAktif || "all",
                active_only: 1,
            });
            if (!active) return;
            setJalur(jalurResponse.data || []);
            setPrograms(programResponse.data || []);
            setProvinsi(provinsiResponse.data || []);
        }).catch((error) => {
            if (active) setFormError(error.message || "Pilihan form gagal dimuat.");
        }).finally(() => {
            if (active) setLoadingOptions(false);
        });

        return () => { active = false; };
    }, [initialData, show]);

    useEffect(() => {
        if (!show || !form.PROVINSI_CALON || !provinsi.length || wilayahIds.provinsi) return;
        const selected = provinsi.find((item) => item.nama_prov === form.PROVINSI_CALON);
        if (selected) setWilayahIds((value) => ({ ...value, provinsi: String(selected.id_provinsi) }));
    }, [form.PROVINSI_CALON, provinsi, show, wilayahIds.provinsi]);

    useEffect(() => {
        if (!wilayahIds.provinsi) {
            setKota([]);
            return;
        }
        getKotaKabupaten(wilayahIds.provinsi)
            .then((response) => setKota(response.data || []))
            .catch((error) => {
                setKota([]);
                setFormError(error.message || "Data kota/kabupaten gagal dimuat.");
            });
    }, [wilayahIds.provinsi]);

    useEffect(() => {
        if (!show || !form.KOTA_KAB_CALON || !kota.length || wilayahIds.kota) return;
        const selected = kota.find((item) => item.nama_kota_kab === form.KOTA_KAB_CALON);
        if (selected) setWilayahIds((value) => ({ ...value, kota: String(selected.id_kota_kab) }));
    }, [form.KOTA_KAB_CALON, kota, show, wilayahIds.kota]);

    useEffect(() => {
        if (!wilayahIds.kota) {
            setKecamatan([]);
            return;
        }
        getKecamatan(wilayahIds.kota)
            .then((response) => setKecamatan(response.data || []))
            .catch((error) => {
                setKecamatan([]);
                setFormError(error.message || "Data kecamatan gagal dimuat.");
            });
    }, [wilayahIds.kota]);

    useEffect(() => {
        if (!show || !form.KECAMATAN_CALON || !kecamatan.length || wilayahIds.kecamatan) return;
        const selected = kecamatan.find((item) => item.nama_kec === form.KECAMATAN_CALON);
        if (selected) setWilayahIds((value) => ({ ...value, kecamatan: String(selected.id_kecamatan) }));
    }, [form.KECAMATAN_CALON, kecamatan, show, wilayahIds.kecamatan]);

    useEffect(() => {
        if (!wilayahIds.kecamatan) {
            setKelurahan([]);
            return;
        }
        getKelurahan(wilayahIds.kecamatan)
            .then((response) => setKelurahan(response.data || []))
            .catch((error) => {
                setKelurahan([]);
                setFormError(error.message || "Data kelurahan gagal dimuat.");
            });
    }, [wilayahIds.kecamatan]);

    useEffect(() => {
        if (!show || !form.KELURAHAN_CALON || !kelurahan.length || wilayahIds.kelurahan) return;
        const selected = kelurahan.find((item) => item.nama_kel === form.KELURAHAN_CALON);
        if (selected) {
            setWilayahIds((value) => ({
                ...value,
                kelurahan: String(selected.id_kelurahan),
            }));
        }
    }, [form.KELURAHAN_CALON, kelurahan, show, wilayahIds.kelurahan]);

    const accountOptions = useMemo(() => accounts.map((item) => ({
        value: item.kode_calon,
        label: `${item.nama_calon} - ${item.email_calon_siswa}`,
    })), [accounts]);
    const jalurOptions = useMemo(() => jalur.map((item) => ({
        value: item.id_jalur_pendaftaran,
        label: item.nama_jalur,
    })), [jalur]);
    const programOptions = useMemo(() => programs.map((item) => ({
        value: item.NAMA_PROG_KEAHLIAN,
        label: item.NAMA_PROG_KEAHLIAN,
    })), [programs]);
    const registration = latestPendaftaran(initialData);
    const canPreviewPayment = isEdit && registration?.id_pendaftaran && registration?.bukti_bayar;

    const change = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
        setErrors((current) => ({ ...current, [name]: undefined }));
    };

    const selectAccount = (event) => {
        const account = accounts.find((item) => String(item.kode_calon) === event.target.value);
        setForm((current) => ({
            ...current,
            KODE_CALON: event.target.value,
            NAMA_CALON: account?.nama_calon || "",
            EMAIL_CALON_SISWA: account?.email_calon_siswa || "",
        }));
    };

    const selectProvinsi = (event) => {
        const item = provinsi.find((option) => String(option.id_provinsi) === event.target.value);
        setWilayahIds({
            provinsi: event.target.value,
            kota: "",
            kecamatan: "",
            kelurahan: "",
        });
        setForm((current) => ({
            ...current,
            PROVINSI_CALON: item?.nama_prov || "",
            KOTA_KAB_CALON: "",
            KECAMATAN_CALON: "",
            KELURAHAN_CALON: "",
        }));
    };

    const selectKota = (event) => {
        const item = kota.find((option) => String(option.id_kota_kab) === event.target.value);
        setWilayahIds((current) => ({
            ...current,
            kota: event.target.value,
            kecamatan: "",
            kelurahan: "",
        }));
        setForm((current) => ({
            ...current,
            KOTA_KAB_CALON: item?.nama_kota_kab || "",
            KECAMATAN_CALON: "",
            KELURAHAN_CALON: "",
        }));
    };

    const selectKecamatan = (event) => {
        const item = kecamatan.find((option) => String(option.id_kecamatan) === event.target.value);
        setWilayahIds((current) => ({
            ...current,
            kecamatan: event.target.value,
            kelurahan: "",
        }));
        setForm((current) => ({
            ...current,
            KECAMATAN_CALON: item?.nama_kec || "",
            KELURAHAN_CALON: "",
        }));
    };

    const selectKelurahan = (event) => {
        const item = kelurahan.find((option) => String(option.id_kelurahan) === event.target.value);
        setWilayahIds((current) => ({ ...current, kelurahan: event.target.value }));
        setForm((current) => ({ ...current, KELURAHAN_CALON: item?.nama_kel || "" }));
    };

    const updateDokumen = (index, key, value) => {
        if (key === "JENIS_DOKUMEN" && dokumens[index]?.isPresetDokumen) {
            return;
        }

        if (key === "JENIS_DOKUMEN" && value) {
            const limit = DOCUMENT_TYPE_LIMITS[value];
            const usedCount = dokumens.filter((item, itemIndex) => (
                itemIndex !== index && item.JENIS_DOKUMEN === value
            )).length;

            if (limit && usedCount >= limit) {
                const message = `${value} maksimal dapat dipilih ${limit} kali.`;
                setErrors((current) => ({
                    ...current,
                    [`dokumen.${index}.JENIS_DOKUMEN`]: [message],
                }));
                alert.error(message, { title: "Jenis dokumen sudah digunakan" });
                return;
            }
        }

        setDokumens((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item));
        setErrors((current) => {
            const next = { ...current };
            delete next[`dokumen.${index}.${key}`];
            return next;
        });
    };

    const updatePrestasi = (index, key, value) => {
        setPrestasis((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item));
        setErrors((current) => {
            const next = { ...current };
            delete next[`prestasi.${index}.${key}`];
            return next;
        });
    };

    const addDokumen = () => {
        if (dokumens.some((dokumen) => !dokumen.isRequiredPreset && dokumen.JENIS_DOKUMEN === OPTIONAL_RAPOT_DOKUMEN.JENIS_DOKUMEN)) {
            alert.error("Rapot Semester 2 sudah ditambahkan.");
            return;
        }

        setDokumens((items) => [...items, createPresetDokumen(OPTIONAL_RAPOT_DOKUMEN)]);
    };

    const addPrestasi = () => {
        const lastIndex = prestasis.length - 1;
        const lastPrestasi = prestasis[lastIndex] || EMPTY_PRESTASI;
        const nextErrors = {};

        if (!String(lastPrestasi.NAMA_PRESTASI || "").trim()) {
            nextErrors[`prestasi.${lastIndex}.NAMA_PRESTASI`] = ["Nama prestasi wajib diisi"];
        }

        if (!String(lastPrestasi.JENIS_PRESTASI || "").trim()) {
            nextErrors[`prestasi.${lastIndex}.JENIS_PRESTASI`] = ["Jenis prestasi wajib diisi"];
        }

        if (Object.keys(nextErrors).length > 0) {
            setErrors((current) => ({ ...current, ...nextErrors }));
            return;
        }

        setPrestasis((items) => [...items, { ...EMPTY_PRESTASI }]);
    };

    const previewFile = async (path) => {
        try {
            await openPpdbPreview(path);
        } catch (error) {
            setFormError(error.message || "File lama tidak bisa dibuka.");
        }
    };

    const previewSelectedFile = (file) => {
        if (!(file instanceof File)) {
            setFormError("Pilih file yang ingin dipratinjau terlebih dahulu.");
            return;
        }

        const objectUrl = URL.createObjectURL(file);
        window.open(objectUrl, "_blank", "noopener,noreferrer");
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    };

    const buildPayload = () => {
        const payload = new FormData();
        Object.entries(form).forEach(([key, value]) => payload.append(key, value ?? ""));
        if (buktiBayar) payload.append("BUKTI_BAYAR", buktiBayar);

        dokumens.forEach((item, index) => {
            payload.append(`dokumen[${index}][NAMA_DOKUMEN]`, item.NAMA_DOKUMEN);
            payload.append(`dokumen[${index}][JENIS_DOKUMEN]`, item.JENIS_DOKUMEN);
            payload.append(`dokumen[${index}][LINK_DOKUMEN_CALON_EXISTING]`, item.LINK_DOKUMEN_CALON_EXISTING || "");
            if (item.FILE_DOKUMEN) payload.append(`dokumen[${index}][FILE_DOKUMEN]`, item.FILE_DOKUMEN);
        });

        prestasis.filter((item) => item.JENIS_PRESTASI || item.NAMA_PRESTASI).forEach((item, index) => {
            payload.append(`prestasi[${index}][JENIS_PRESTASI]`, item.JENIS_PRESTASI);
            payload.append(`prestasi[${index}][NAMA_PRESTASI]`, item.NAMA_PRESTASI);
        });
        return payload;
    };

    const submit = async (event) => {
        event.preventDefault();
        setSaving(true);
        setErrors({});
        setFormError("");
        try {
            const response = isEdit
                ? await updateDataCalonSiswa(initialData.kode_calon, buildPayload())
                : await createDataCalonSiswa(buildPayload());
            onSuccess(response.message);
        } catch (error) {
            const validationErrors = error.data?.errors || {};
            const hasValidationErrors = Object.keys(validationErrors).length > 0;
            const firstValidationMessage = Object.values(validationErrors)
                .flat()
                .find(Boolean);
            const fallbackMessage = error.message || "Data calon siswa gagal disimpan.";

            setErrors(validationErrors);
            setFormError(hasValidationErrors ? "" : fallbackMessage);

            if (hasValidationErrors) {
                alert.error(
                    firstValidationMessage
                        ? `Periksa kembali data yang ditandai merah. ${firstValidationMessage}`
                        : "Periksa kembali data yang ditandai merah.",
                    { title: "Data belum lengkap", duration: 0 },
                );
            } else {
                alert.error(fallbackMessage, { title: "Gagal menyimpan", duration: 0 });
            }
        } finally {
            setSaving(false);
        }
    };

    const input = (name, label, props = {}) => (
        <FormInput name={name} label={label} value={form[name]} onChange={change} error={errors[name]}
            placeholder={props.placeholder ?? INPUT_PLACEHOLDERS[name]} required={props.required} {...props} />
    );
    const select = (name, label, options, props = {}) => (
        <FormSelect name={name} label={label} value={form[name]} onChange={change} options={options} error={errors[name]}
            placeholder={props.placeholder ?? SELECT_PLACEHOLDERS[name]} required={props.required} {...props} />
    );

    return (
        <Modal
            show={show}
            onClose={onClose}
            title={isEdit ? "Edit Data Calon Siswa" : "Tambah Data Calon Siswa"}
            size="lg"
            footer={(
                <>
                    <button type="button" className="btn btn-sm btn-warning text-white" onClick={onClose}>Batal</button>
                    <button type="submit" className="btn btn-sm btn-primary" form="data-calon-siswa-form" disabled={saving || loadingOptions}>
                        {saving ? "Menyimpan..." : "Simpan"}
                    </button>
                </>
            )}
        >
            <style>{`
                .data-calon-form-grid {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 1rem;
                }

                .data-calon-form-field {
                    flex: 0 0 calc(50% - 0.5rem);
                    min-width: 0;
                }

                .data-calon-form-field-wide {
                    flex: 0 0 100%;
                    min-width: 0;
                }

                .data-calon-repeat-row {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 1rem;
                    padding-bottom: 1rem;
                    margin-bottom: 1rem;
                    border-bottom: 1px solid var(--bs-border-color);
                }

                .data-calon-repeat-wide {
                    grid-column: 1 / -1;
                }

                .data-calon-repeat-actions {
                    grid-column: 1 / -1;
                    display: flex;
                    justify-content: flex-end;
                }

                @media (max-width: 767.98px) {
                    .data-calon-form-field {
                        flex-basis: 100%;
                    }

                    .data-calon-repeat-row {
                        grid-template-columns: 1fr;
                    }

                    .data-calon-repeat-wide,
                    .data-calon-repeat-actions {
                        grid-column: auto;
                    }
                }
            `}</style>
            <form id="data-calon-siswa-form" onSubmit={submit}>
                {formError && <div className="alert alert-danger py-2">{formError}</div>}

                <Section title="Data Diri">
                    {!isEdit && <Field>{select("KODE_CALON", "Akun Calon Siswa", accountOptions, { required: true, onChange: selectAccount })}</Field>}
                    <Field>{input("NAMA_CALON", "Nama Calon", { required: true })}</Field>
                    <Field>{input("EMAIL_CALON_SISWA", "Email", { type: "email", required: true, disabled: !isEdit })}</Field>
                    <Field>{input("NISN_CALON", "NISN", { required: true, maxLength: 10, inputMode: "numeric" })}</Field>
                    <Field>{input("NIK_CALON", "NIK", { required: true, maxLength: 16, inputMode: "numeric" })}</Field>
                    <Field>{input("TEMPAT_LAHIR_CALON", "Tempat Lahir", { required: true })}</Field>
                    <Field>{input("TGL_LAHIR_CALON", "Tanggal Lahir", { type: "date", required: true })}</Field>
                    <Field>{select("GENDER_CALON", "Jenis Kelamin", asOptions(OPTIONS.gender), { required: true })}</Field>
                    <Field>{select("AGAMA_CALON", "Agama", asOptions(OPTIONS.agama), { required: true })}</Field>
                    <Field>{select("GOLDAR_CALON", "Golongan Darah", asOptions(OPTIONS.goldar))}</Field>
                    <Field>{input("NO_HP_CALON", "Nomor HP", { required: true, inputMode: "numeric" })}</Field>
                </Section>

                <Section title="Alamat">
                    <Field wide><FormTextarea name="ALAMAT_JALAN_CALON" label="Alamat Jalan" placeholder="Masukkan nama jalan dan nomor rumah" value={form.ALAMAT_JALAN_CALON} onChange={change} error={errors.ALAMAT_JALAN_CALON} required /></Field>
                    <Field>{input("RT_CALON", "RT", { required: true, maxLength: 3 })}</Field>
                    <Field>{input("RW_CALON", "RW", { required: true, maxLength: 3 })}</Field>
                    <Field>
                        <FormSelect label="Provinsi" value={wilayahIds.provinsi} onChange={selectProvinsi}
                            options={provinsi.map((item) => ({ value: item.id_provinsi, label: item.nama_prov }))}
                            placeholder="Pilih provinsi" error={errors.PROVINSI_CALON} required />
                    </Field>
                    <Field>
                        <FormSelect label="Kota/Kabupaten" value={wilayahIds.kota} onChange={selectKota}
                            options={kota.map((item) => ({ value: item.id_kota_kab, label: item.nama_kota_kab }))}
                            placeholder="Pilih kota/kabupaten" error={errors.KOTA_KAB_CALON} required disabled={!wilayahIds.provinsi} />
                    </Field>
                    <Field>
                        <FormSelect label="Kecamatan" value={wilayahIds.kecamatan} onChange={selectKecamatan}
                            options={kecamatan.map((item) => ({ value: item.id_kecamatan, label: item.nama_kec }))}
                            placeholder="Pilih kecamatan" error={errors.KECAMATAN_CALON} required disabled={!wilayahIds.kota} />
                    </Field>
                    <Field>
                        <FormSelect label="Kelurahan" value={wilayahIds.kelurahan} onChange={selectKelurahan}
                            options={kelurahan.map((item) => ({ value: item.id_kelurahan, label: item.nama_kel }))}
                            placeholder="Pilih kelurahan" error={errors.KELURAHAN_CALON} required disabled={!wilayahIds.kecamatan} />
                    </Field>
                    <Field>{input("KODE_POS_CALON", "Kode Pos", { required: true, maxLength: 5 })}</Field>
                    <Field>{input("STATUS_TINGGAL", "Status Tinggal", { required: true })}</Field>
                    <Field>{input("JARAK_RUMAH", "Jarak Rumah", { required: true })}</Field>
                    <Field>{input("JENIS_TRANSPORTASI", "Jenis Transportasi")}</Field>
                </Section>

                <Section title="Orang Tua / Wali">
                    <Field>{input("NAMA_AYAH", "Nama Ayah", { required: true })}</Field>
                    <Field>{input("PEKERJAAN_AYAH", "Pekerjaan Ayah", { required: true })}</Field>
                    <Field>{input("PENGHASILAN_AYAH", "Penghasilan Ayah", { type: "number", min: 0, required: true })}</Field>
                    <Field>{input("NAMA_IBU", "Nama Ibu", { required: true })}</Field>
                    <Field>{input("PEKERJAAN_IBU", "Pekerjaan Ibu", { required: true })}</Field>
                    <Field>{input("PENGHASILAN_IBU", "Penghasilan Ibu", { type: "number", min: 0, required: true })}</Field>
                    <Field>{input("NAMA_WALI", "Nama Wali")}</Field>
                    <Field>{input("PEKERJAAN_WALI", "Pekerjaan Wali")}</Field>
                    <Field wide><FormTextarea name="ALAMAT_WALI" label="Alamat Wali" placeholder="Masukkan alamat lengkap wali" value={form.ALAMAT_WALI} onChange={change} error={errors.ALAMAT_WALI} /></Field>
                    <Field>{input("JUMLAH_PENGHASILAN_ORTU", "Jumlah Penghasilan Orang Tua", { type: "number", min: 0, required: true })}</Field>
                    <Field>{input("BAYAR_SPS", "Bayar SPS", { type: "number", min: 0, required: true })}</Field>
                </Section>

                <Section title="Data Akademik">
                    <Field>{select("JALUR_PENDAF", "Jalur Pendaftaran", jalurOptions, { required: true })}</Field>
                    <Field>{input("ASAL_SEKOLAH", "Asal Sekolah", { required: true })}</Field>
                    <Field wide><FormTextarea name="ALAMAT_ASAL_SEKOLAH" label="Alamat Asal Sekolah" placeholder="Masukkan alamat lengkap sekolah asal" value={form.ALAMAT_ASAL_SEKOLAH} onChange={change} error={errors.ALAMAT_ASAL_SEKOLAH} required /></Field>
                    <Field>{select("STATUS_ASAL_SEKOLAH", "Akreditasi Sekolah Asal", asOptions(OPTIONS.akreditasi), { required: true })}</Field>
                    <Field>{input("NILAI_BHS_INDO", "Nilai Bahasa Indonesia", { type: "number", min: 0, max: 100, step: 0.01, required: true })}</Field>
                    <Field>{input("NILAI_BHS_ING", "Nilai Bahasa Inggris", { type: "number", min: 0, max: 100, step: 0.01, required: true })}</Field>
                    <Field>{input("NILAI_MTK", "Nilai Matematika", { type: "number", min: 0, max: 100, step: 0.01, required: true })}</Field>
                    <Field>{input("NILAI_IPA", "Nilai IPA", { type: "number", min: 0, max: 100, step: 0.01, required: true })}</Field>
                    <Field>{select("PILIHAN_PRODI", "Pilihan Prodi", programOptions, { required: true })}</Field>
                    <Field>{select("UKURAN_BAJU", "Ukuran Baju", asOptions(OPTIONS.ukuran), { required: true })}</Field>
                    <Field wide><FormTextarea name="ALASAN_PRODI" label="Alasan Memilih Prodi" placeholder="Jelaskan alasan memilih program keahlian tersebut" value={form.ALASAN_PRODI} onChange={change} error={errors.ALASAN_PRODI} required /></Field>
                    <Field>{input("HOBI", "Hobi", { required: true })}</Field>
                    <Field>{input("CITA_CITA", "Cita-cita", { required: true })}</Field>
                    <Field>{input("ORGANISASI_DIIKUTI", "Organisasi Diikuti")}</Field>
                    <Field>{input("SUMBER_INFO", "Sumber Info", { required: true })}</Field>
                    <Field wide><FormTextarea name="ALASAN_DAFTAR" label="Alasan Mendaftar" placeholder="Jelaskan alasan mendaftar di sekolah ini" value={form.ALASAN_DAFTAR} onChange={change} error={errors.ALASAN_DAFTAR} required /></Field>
                    <Field>{input("ORANG_DIHORMATI", "Orang yang Dihormati")}</Field>
                </Section>

                <Section title="Prestasi Calon Siswa">
                    <div className="col-12">
                        {prestasis.map((item, index) => (
                            <div className="data-calon-repeat-row" key={index}>
                                <div>
                                    <FormInput label="Nama Prestasi" placeholder="Contoh: Juara 1 Lomba Matematika" value={item.NAMA_PRESTASI}
                                        onChange={(event) => updatePrestasi(index, "NAMA_PRESTASI", event.target.value)}
                                        error={errors[`prestasi.${index}.NAMA_PRESTASI`]} />
                                </div>
                                <div>
                                    <FormSelect label="Jenis Prestasi" placeholder="Pilih jenis prestasi" value={item.JENIS_PRESTASI}
                                        onChange={(event) => updatePrestasi(index, "JENIS_PRESTASI", event.target.value)}
                                        options={asOptions(OPTIONS.prestasi)}
                                        error={errors[`prestasi.${index}.JENIS_PRESTASI`]} />
                                </div>
                                <div className="data-calon-repeat-actions">
                                    <button type="button" className="btn btn-sm btn-danger"
                                        onClick={() => setPrestasis((items) => items.length === 1 ? [{ ...EMPTY_PRESTASI }] : items.filter((_, i) => i !== index))}>
                                        <i className="bi bi-trash me-1" />Hapus
                                    </button>
                                </div>
                            </div>
                        ))}
                        <button type="button" className="btn btn-sm btn-outline-primary" onClick={addPrestasi}>
                            <i className="bi bi-plus-lg me-1" />Tambah Prestasi
                        </button>
                    </div>
                </Section>

                <Section title="Pembayaran dan Dokumen">
                    <Field wide>
                        <FormFileInput label="Bukti Pembayaran" accept="application/pdf,.pdf"
                            onChange={(event) => setBuktiBayar(event.target.files?.[0] || null)}
                            error={errors.BUKTI_BAYAR} required={!isEdit}
                            helperText={isEdit ? "Kosongkan jika bukti pembayaran tidak diganti." : "PDF maksimal 2 MB."} />
                        {canPreviewPayment && (
                            <button type="button" className="btn btn-sm btn-outline-primary mt-2"
                                onClick={() => previewFile(previewDataCalonPembayaranUrl(registration.id_pendaftaran))}>
                                <i className="bi bi-eye me-1" />Lihat Bukti Lama
                            </button>
                        )}
                    </Field>
                    <div className="col-12">
                        {dokumens.map((item, index) => (
                            <div className="data-calon-repeat-row" key={index}>
                                <div>
                                    <FormInput label="Nama Dokumen" placeholder="Contoh: Rapor Semester 1" value={item.NAMA_DOKUMEN}
                                        onChange={(event) => updateDokumen(index, "NAMA_DOKUMEN", event.target.value)}
                                        error={errors[`dokumen.${index}.NAMA_DOKUMEN`]} required />
                                </div>
                                <div>
                                    <FormInput label="Jenis Dokumen" value={item.JENIS_DOKUMEN}
                                        onChange={(event) => updateDokumen(index, "JENIS_DOKUMEN", event.target.value)}
                                        error={errors[`dokumen.${index}.JENIS_DOKUMEN`]} required disabled />
                                </div>
                                <div className="data-calon-repeat-wide">
                                    <FormFileInput label="File" accept={item.JENIS_DOKUMEN === "Pas Foto" ? "image/jpeg,image/png,.jpg,.jpeg,.png" : "application/pdf,.pdf"}
                                        onChange={(event) => updateDokumen(index, "FILE_DOKUMEN", event.target.files?.[0] || null)}
                                        error={errors[`dokumen.${index}.FILE_DOKUMEN`]} required={!item.LINK_DOKUMEN_CALON_EXISTING}
                                        helperText={item.LINK_DOKUMEN_CALON_EXISTING ? "File lama akan dipertahankan." : "Maksimal 2 MB."} />
                                    {item.FILE_DOKUMEN && (
                                        <button type="button" className="btn btn-sm btn-outline-primary mt-2 me-2"
                                            onClick={() => previewSelectedFile(item.FILE_DOKUMEN)}>
                                            <i className="bi bi-eye me-1" />Lihat Dokumen Baru
                                        </button>
                                    )}
                                    {item.ID_DOKUMEN && item.LINK_DOKUMEN_CALON_EXISTING && (
                                        <button type="button" className="btn btn-sm btn-outline-primary mt-2"
                                            onClick={() => previewFile(previewDataCalonDokumenUrl(item.ID_DOKUMEN))}>
                                            <i className="bi bi-eye me-1" />Lihat Dokumen Lama
                                        </button>
                                    )}
                                </div>
                                <div className="data-calon-repeat-actions">
                                    {!item.isRequiredPreset && (
                                        <button type="button" className="btn btn-sm btn-danger"
                                            onClick={() => setDokumens((items) => items.filter((_, i) => i !== index))}>
                                            <i className="bi bi-trash me-1" />Hapus
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                        {!dokumens.some((item) => !item.isRequiredPreset && item.JENIS_DOKUMEN === OPTIONAL_RAPOT_DOKUMEN.JENIS_DOKUMEN) && (
                            <button type="button" className="btn btn-sm btn-outline-primary" onClick={addDokumen}>
                                <i className="bi bi-plus-lg me-1" />Tambah Rapot Semester 2
                            </button>
                        )}
                    </div>
                </Section>

            </form>
        </Modal>
    );
};

export default DataCalonSiswaFormModal;
