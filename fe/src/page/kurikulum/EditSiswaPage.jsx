import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import Button from "../../components/ui/Button.jsx";
import { Card, CardBody, CardFooter } from "../../components/ui/Card.jsx";
import SiswaForm from "../../components/kurikulum/siswa/SiswaForm.jsx";
import { fetchSiswaById, fetchSiswaFormOptions, updateSiswa } from "../../api/kurikulum/apiSiswa.js";
import { getKecamatanKurikulum, getKelurahanKurikulum, getKotaKabupatenKurikulum, getProvinsiKurikulum } from "../../api/kurikulum/apiWilayah.js";

const initialForm = {
    ID_PENDAFTARAN: "",
    KODE_TA: "",
    KODE_CALON_SISWA: "",
    ID_PROG_KEAHLIAN: "",
    NISN_SISWA: "",
    NAMA_SISWA_TETAP: "",
    TGL_LAHIR_SISWA: "",
    TEMPAT_LAHIR_SISWA: "",
    GENDER_SISWA: "",
    GOLDAR_SISWA: "",
    NO_HP_SISWA: "",
    EMAIL_SISWA: "",
    ALAMAT_JALAN_SISWA: "",
    RT_SISWA: "",
    RW_SISWA: "",
    KELURAHAN_SISWA: "",
    KECAMATAN_SISWA: "",
    KOTA_KAB_SISWA: "",
    PROVINSI_SISWA: "",
    KODE_POS_SISWA: "",
    NIK_SISWA: "",
    TAHUN_LULUS: "",
    PASSWORD_SISWA: "",
    NAMA_AYAH_SISWA: "",
    NAMA_IBU_SISWA: "",
    NAMA_WALI_SISWA: "",
    PEKERJAAN_AYAH_SISWA: "",
    PEKERJAAN_IBU_SISWA: "",
    PEKERJAAN_WALI_SISWA: "",
};

const normalizeErrorMessage = (error, fallback) =>
    error?.data?.message || error?.response?.data?.message || error?.message || fallback;

const formatDate = (value) => (value ? String(value).slice(0, 10) : "");

export default function EditSiswaPage() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const alert = useAlert();

    const userMenus = useMemo(() => (Array.isArray(user?.menus) ? user.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []), [user]);
    const canEdit = userMenus.includes("siswa_update");

    const [form, setForm] = useState(initialForm);
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [submitLoading, setSubmitLoading] = useState(false);
    const [tahunAjaranOptions, setTahunAjaranOptions] = useState([]);
    const [programKeahlianOptions, setProgramKeahlianOptions] = useState([]);
    const [provinsiOptions, setProvinsiOptions] = useState([]);
    const [kotaOptions, setKotaOptions] = useState([]);
    const [kecamatanOptions, setKecamatanOptions] = useState([]);
    const [kelurahanOptions, setKelurahanOptions] = useState([]);
    const [wilayahIds, setWilayahIds] = useState({
        provinsi: "",
        kota: "",
        kecamatan: "",
        kelurahan: "",
    });

    const mapWilayahOptions = useCallback((items, valueKey, labelKey) => (
        (items || []).map((item) => ({
            value: String(item?.[valueKey] ?? ""),
            label: item?.[labelKey] || "-",
        })).filter((item) => item.value)
    ), []);

    const findWilayahId = useCallback((items, labelKey, labelValue, valueKey) => {
        const selected = (items || []).find((item) => item?.[labelKey] === labelValue);
        return selected ? String(selected?.[valueKey] ?? "") : "";
    }, []);

    const loadKotaOptions = useCallback(async (provinsiId) => {
        if (!provinsiId) {
            setKotaOptions([]);
            setKecamatanOptions([]);
            setKelurahanOptions([]);
            return [];
        }

        try {
            const response = await getKotaKabupatenKurikulum(provinsiId);
            const next = mapWilayahOptions(response?.data, "id_kota_kab", "nama_kota_kab");
            setKotaOptions(next);
            setKecamatanOptions([]);
            setKelurahanOptions([]);
            return response?.data || [];
        } catch {
            setKotaOptions([]);
            setKecamatanOptions([]);
            setKelurahanOptions([]);
            return [];
        }
    }, [mapWilayahOptions]);

    const loadKecamatanOptions = useCallback(async (kotaId) => {
        if (!kotaId) {
            setKecamatanOptions([]);
            setKelurahanOptions([]);
            return [];
        }

        try {
            const response = await getKecamatanKurikulum(kotaId);
            const next = mapWilayahOptions(response?.data, "id_kecamatan", "nama_kec");
            setKecamatanOptions(next);
            setKelurahanOptions([]);
            return response?.data || [];
        } catch {
            setKecamatanOptions([]);
            setKelurahanOptions([]);
            return [];
        }
    }, [mapWilayahOptions]);

    const loadKelurahanOptions = useCallback(async (kecamatanId) => {
        if (!kecamatanId) {
            setKelurahanOptions([]);
            return [];
        }

        try {
            const response = await getKelurahanKurikulum(kecamatanId);
            const next = mapWilayahOptions(response?.data, "id_kelurahan", "nama_kel");
            setKelurahanOptions(next);
            return response?.data || [];
        } catch {
            setKelurahanOptions([]);
            return [];
        }
    }, [mapWilayahOptions]);

    const loadInitialData = useCallback(async () => {
        setLoading(true);
        try {
            const [formResponse, provinsiResponse, detailResponse] = await Promise.allSettled([
                fetchSiswaFormOptions(),
                getProvinsiKurikulum(),
                fetchSiswaById(id),
            ]);

            if (detailResponse.status !== "fulfilled") {
                throw detailResponse.reason;
            }

            const data = formResponse.status === "fulfilled" ? (formResponse.value?.data || {}) : {};
            setTahunAjaranOptions((data?.tahun_ajaran || []).map((item) => ({
                value: String(item.KODE_TA ?? ""),
                label: `${item.TA || "-"}${item.SEMESTER ? ` - ${item.SEMESTER}` : ""}`,
            })).filter((item) => item.value));
            setProgramKeahlianOptions((data?.program_keahlian || []).map((item) => ({
                value: String(item.ID_PROG_KEAHLIAN ?? ""),
                label: item.NAMA_PROG_KEAHLIAN || "-",
            })).filter((item) => item.value));

            const provinsiData = provinsiResponse.status === "fulfilled" ? (provinsiResponse.value?.data || []) : [];
            setProvinsiOptions(mapWilayahOptions(provinsiData, "id_provinsi", "nama_prov"));

            const response = detailResponse.value;
            const detail = response?.data || response || {};
            setForm({
                ID_PENDAFTARAN: detail.ID_PENDAFTARAN ?? "",
                KODE_TA: detail.KODE_TA ?? "",
                KODE_CALON_SISWA: detail.KODE_CALON_SISWA ?? "",
                ID_PROG_KEAHLIAN: detail.ID_PROG_KEAHLIAN ?? "",
                NISN_SISWA: detail.NISN_SISWA ?? "",
                NAMA_SISWA_TETAP: detail.NAMA_SISWA_TETAP ?? "",
                TGL_LAHIR_SISWA: formatDate(detail.TGL_LAHIR_SISWA),
                TEMPAT_LAHIR_SISWA: detail.TEMPAT_LAHIR_SISWA ?? "",
                GENDER_SISWA: detail.GENDER_SISWA ?? "",
                GOLDAR_SISWA: detail.GOLDAR_SISWA ?? "",
                NO_HP_SISWA: detail.NO_HP_SISWA ?? "",
                EMAIL_SISWA: detail.EMAIL_SISWA ?? "",
                ALAMAT_JALAN_SISWA: detail.ALAMAT_JALAN_SISWA ?? "",
                RT_SISWA: detail.RT_SISWA ?? "",
                RW_SISWA: detail.RW_SISWA ?? "",
                KELURAHAN_SISWA: detail.KELURAHAN_SISWA ?? "",
                KECAMATAN_SISWA: detail.KECAMATAN_SISWA ?? "",
                KOTA_KAB_SISWA: detail.KOTA_KAB_SISWA ?? "",
                PROVINSI_SISWA: detail.PROVINSI_SISWA ?? "",
                KODE_POS_SISWA: detail.KODE_POS_SISWA ?? "",
                NIK_SISWA: detail.NIK_SISWA ?? "",
                TAHUN_LULUS: detail.TAHUN_LULUS ?? "",
                PASSWORD_SISWA: "",
                NAMA_AYAH_SISWA: detail.NAMA_AYAH_SISWA ?? "",
                NAMA_IBU_SISWA: detail.NAMA_IBU_SISWA ?? "",
                NAMA_WALI_SISWA: detail.NAMA_WALI_SISWA ?? "",
                PEKERJAAN_AYAH_SISWA: detail.PEKERJAAN_AYAH_SISWA ?? "",
                PEKERJAAN_IBU_SISWA: detail.PEKERJAAN_IBU_SISWA ?? "",
                PEKERJAAN_WALI_SISWA: detail.PEKERJAAN_WALI_SISWA ?? "",
            });

            const provinsiId = findWilayahId(provinsiData, "nama_prov", detail.PROVINSI_SISWA, "id_provinsi");
            const kotaData = await loadKotaOptions(provinsiId);
            const kotaId = findWilayahId(kotaData, "nama_kota_kab", detail.KOTA_KAB_SISWA, "id_kota_kab");
            const kecamatanData = await loadKecamatanOptions(kotaId);
            const kecamatanId = findWilayahId(kecamatanData, "nama_kec", detail.KECAMATAN_SISWA, "id_kecamatan");
            const kelurahanData = await loadKelurahanOptions(kecamatanId);
            const kelurahanId = findWilayahId(kelurahanData, "nama_kel", detail.KELURAHAN_SISWA, "id_kelurahan");

            setWilayahIds({
                provinsi: provinsiId,
                kota: kotaId,
                kecamatan: kecamatanId,
                kelurahan: kelurahanId,
            });
        } catch (error) {
            alert.error(normalizeErrorMessage(error, "Gagal memuat detail siswa."));
            navigate("/kurikulum/siswa");
        } finally {
            setLoading(false);
        }
    }, [alert, findWilayahId, id, loadKecamatanOptions, loadKelurahanOptions, loadKotaOptions, mapWilayahOptions, navigate]);

    useEffect(() => {
        Promise.resolve().then(() => {
            void loadInitialData();
        });
    }, [loadInitialData]);

    const handleChange = (field, value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        setErrors((prev) => {
            if (!prev[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    const selectProvinsi = async (event) => {
        const value = event.target.value;
        const selected = provinsiOptions.find((item) => String(item.value) === value);
        setWilayahIds({
            provinsi: value,
            kota: "",
            kecamatan: "",
            kelurahan: "",
        });
        setForm((current) => ({
            ...current,
            PROVINSI_SISWA: selected?.label || "",
            KOTA_KAB_SISWA: "",
            KECAMATAN_SISWA: "",
            KELURAHAN_SISWA: "",
        }));
        await loadKotaOptions(value);
    };

    const selectKota = async (event) => {
        const value = event.target.value;
        const selected = kotaOptions.find((item) => String(item.value) === value);
        setWilayahIds((current) => ({
            ...current,
            kota: value,
            kecamatan: "",
            kelurahan: "",
        }));
        setForm((current) => ({
            ...current,
            KOTA_KAB_SISWA: selected?.label || "",
            KECAMATAN_SISWA: "",
            KELURAHAN_SISWA: "",
        }));
        await loadKecamatanOptions(value);
    };

    const selectKecamatan = async (event) => {
        const value = event.target.value;
        const selected = kecamatanOptions.find((item) => String(item.value) === value);
        setWilayahIds((current) => ({
            ...current,
            kecamatan: value,
            kelurahan: "",
        }));
        setForm((current) => ({
            ...current,
            KECAMATAN_SISWA: selected?.label || "",
            KELURAHAN_SISWA: "",
        }));
        await loadKelurahanOptions(value);
    };

    const selectKelurahan = (event) => {
        const value = event.target.value;
        const selected = kelurahanOptions.find((item) => String(item.value) === value);
        setWilayahIds((current) => ({ ...current, kelurahan: value }));
        setForm((current) => ({
            ...current,
            KELURAHAN_SISWA: selected?.label || "",
        }));
    };

    const validate = () => {
        const next = {};
        if (!String(form.NISN_SISWA || "").trim()) next.NISN_SISWA = "NISN wajib diisi.";
        if (!String(form.NAMA_SISWA_TETAP || "").trim()) next.NAMA_SISWA_TETAP = "Nama siswa wajib diisi.";
        if (String(form.PASSWORD_SISWA || "").trim() && String(form.PASSWORD_SISWA).trim().length < 6) next.PASSWORD_SISWA = "Password minimal 6 karakter.";
        setErrors(next);
        return Object.keys(next).length === 0;
    };

    const serialize = () => {
        const payload = {
            ...form,
            ID_PENDAFTARAN: form.ID_PENDAFTARAN ? Number(form.ID_PENDAFTARAN) : null,
            KODE_TA: form.KODE_TA ? Number(form.KODE_TA) : null,
            ID_PROG_KEAHLIAN: form.ID_PROG_KEAHLIAN ? Number(form.ID_PROG_KEAHLIAN) : null,
        };

        if (!String(form.PASSWORD_SISWA || "").trim()) {
            delete payload.PASSWORD_SISWA;
        } else {
            payload.PASSWORD_SISWA = String(form.PASSWORD_SISWA || "").trim();
        }

        return payload;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!validate()) return;

        setSubmitLoading(true);
        try {
            await updateSiswa(id, serialize());
            alert.success("Data siswa berhasil diperbarui.");
            navigate("/kurikulum/siswa");
        } catch (error) {
            alert.error(normalizeErrorMessage(error, "Gagal memperbarui siswa."));
        } finally {
            setSubmitLoading(false);
        }
    };

    if (!user) return <Navigate to="/login" replace />;
    if (!canEdit) return <Navigate to="/403" replace />;
    if (loading) return <div className="p-8 text-center text-muted">Memuat...</div>;

    return (
        <div className="p-3">
            <Card>
                <form onSubmit={handleSubmit}>
                    <CardBody style={{ padding: "2rem" }}>
                        <h3 style={{ marginBottom: "2rem", fontSize: "1.25rem", fontWeight: 600, color: "#212529", borderBottom: "2px solid var(--brand-primary-500)", paddingBottom: "8px", display: "inline-block" }}>
                            Ubah Siswa
                        </h3>
                        <SiswaForm
                            values={form}
                            onChange={handleChange}
                            errors={errors}
                            tahunAjaranOptions={tahunAjaranOptions}
                            programKeahlianOptions={programKeahlianOptions}
                            provinsiOptions={provinsiOptions}
                            kotaOptions={kotaOptions}
                            kecamatanOptions={kecamatanOptions}
                            kelurahanOptions={kelurahanOptions}
                            wilayahIds={wilayahIds}
                            selectProvinsi={selectProvinsi}
                            selectKota={selectKota}
                            selectKecamatan={selectKecamatan}
                            selectKelurahan={selectKelurahan}
                            isEdit
                        />
                    </CardBody>
                    <CardFooter style={{ padding: "1.5rem 2rem", display: "flex", justifyContent: "flex-end", gap: "12px" }}>
                        <Button type="button" variant="outline" onClick={() => navigate("/kurikulum/siswa")}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={submitLoading}>
                            {submitLoading ? "Menyimpan..." : "Simpan Perubahan"}
                        </Button>
                    </CardFooter>
                </form>
            </Card>
        </div>
    );
}
