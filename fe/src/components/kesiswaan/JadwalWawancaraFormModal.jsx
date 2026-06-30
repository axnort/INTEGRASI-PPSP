/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from "react";
import Modal from "../ui/Modal.jsx";
import FormInput from "../ui/FormInput.jsx";
import FormSelect from "../ui/FormSelect.jsx";
import {
    createJadwalWawancara,
    getCalonUntukJadwal,
    getKaryawanPpdb,
    updateJadwalWawancara,
} from "../../api/kesiswaan/wawancara-api.js";

const emptyForm = {
    ID_PENDAFTARAN: "", NIP_KARYAWAN: "", TGL_WAWANCARA: "",
    WAKTU_WAWANCARA: "", TEMPAT_WAWANCARA: "",
};

const JadwalWawancaraFormModal = ({ show, initialData, candidate, onClose, onSuccess }) => {
    const [form, setForm] = useState(emptyForm);
    const [candidates, setCandidates] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [fieldErrors, setFieldErrors] = useState({});
    const [errorMessage, setErrorMessage] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!show) return;
        setFieldErrors({});
        setErrorMessage("");
        Promise.all([
            candidate
                ? Promise.resolve([candidate])
                : getCalonUntukJadwal(initialData ? { except_wawancara_id: initialData.id_wawancara } : {}),
            getKaryawanPpdb(),
        ]).then(([candidateRows, employeeRows]) => {
            setCandidates(candidateRows || []);
            setEmployees(employeeRows);
        }).catch((error) => {
            setErrorMessage(error.message || "Pilihan jadwal wawancara gagal dimuat.");
        });
        setForm(initialData
            ? {
                ID_PENDAFTARAN: initialData.id_pendaftaran,
                NIP_KARYAWAN: initialData.nip_karyawan,
                TGL_WAWANCARA: initialData.tgl_wawancara,
                WAKTU_WAWANCARA: String(initialData.waktu_wawancara || "").slice(0, 5),
                TEMPAT_WAWANCARA: initialData.tempat_wawancara,
            }
            : {
                ...emptyForm,
                ID_PENDAFTARAN: candidate?.id_pendaftaran || "",
            });
    }, [candidate, initialData, show]);

    const change = (event) => {
        const { name, value } = event.target;

        setForm((current) => ({ ...current, [name]: value }));
        setFieldErrors((current) => ({ ...current, [name]: undefined }));
        setErrorMessage("");
    };

    const submit = async (event) => {
        event.preventDefault();
        setSaving(true);
        setFieldErrors({});
        setErrorMessage("");

        try {
            const response = initialData
                ? await updateJadwalWawancara(initialData.id_wawancara, form)
                : await createJadwalWawancara(form);
            onSuccess(response.message);
        } catch (error) {
            setFieldErrors(error.data?.errors || {});
            setErrorMessage(error.message || "Jadwal wawancara gagal disimpan.");
        } finally {
            setSaving(false);
        }
    };

    return <Modal show={show} onClose={onClose} title={initialData ? "Edit Jadwal Wawancara" : "Tambah Jadwal Wawancara"} size="lg"
        footer={<><button className="btn btn-sm btn-warning text-white" onClick={onClose}>Batal</button>
            <button className="btn btn-sm btn-primary" form="jadwal-form" disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</button></>}>
        <style>{`
            .jadwal-wawancara-date-time {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 1rem;
            }

            @media (max-width: 575.98px) {
                .jadwal-wawancara-date-time {
                    grid-template-columns: 1fr;
                }
            }
        `}</style>
        <form id="jadwal-form" onSubmit={submit}>
            {errorMessage && (
                <div className="alert alert-danger py-2 mb-3">
                    {errorMessage}
                </div>
            )}

            <FormSelect label="Calon Siswa" name="ID_PENDAFTARAN" value={form.ID_PENDAFTARAN} onChange={change}
                error={fieldErrors.ID_PENDAFTARAN} disabled={Boolean(candidate) || saving} required
                placeholder="Pilih calon siswa"
                options={candidates.map((item) => ({ value: item.id_pendaftaran, label: `${item.nama_calon} - ${item.no_pendaftaran || item.nisn_calon}` }))} />
            <FormSelect label="Pewawancara" name="NIP_KARYAWAN" value={form.NIP_KARYAWAN} onChange={change}
                error={fieldErrors.NIP_KARYAWAN} disabled={saving} required
                placeholder="Pilih pewawancara"
                options={employees.map((item) => ({ value: item.nip_karyawan, label: item.nama_karyawan }))} />
            <div className="jadwal-wawancara-date-time"><div>
                <FormInput label="Tanggal Wawancara" type="date" name="TGL_WAWANCARA" value={form.TGL_WAWANCARA}
                    onChange={change} error={fieldErrors.TGL_WAWANCARA} disabled={saving} required />
            </div><div>
                <FormInput label="Waktu Wawancara" type="time" name="WAKTU_WAWANCARA" value={form.WAKTU_WAWANCARA}
                    onChange={change} error={fieldErrors.WAKTU_WAWANCARA} disabled={saving} required />
            </div></div>
            <FormInput label="Tempat Wawancara" name="TEMPAT_WAWANCARA" value={form.TEMPAT_WAWANCARA}
                onChange={change} placeholder="Contoh: Ruang BK" error={fieldErrors.TEMPAT_WAWANCARA} disabled={saving} required />
        </form>
    </Modal>;
};

export default JadwalWawancaraFormModal;
