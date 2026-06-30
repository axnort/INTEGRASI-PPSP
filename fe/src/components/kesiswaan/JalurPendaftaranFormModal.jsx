import { useEffect, useState } from "react";
import Modal from "../ui/Modal.jsx";
import FormInput from "../ui/FormInput.jsx";
import FormTextarea from "../ui/FormTextarea.jsx";
import FormSelect from "../ui/FormSelect.jsx";
import { createJalurPendaftaran, updateJalurPendaftaran } from "../../api/kesiswaan/ppdb-api.js";

const emptyForm = { KODE_TA: "", NAMA_JALUR: "", TGL_MULAI_JALUR: "", TGL_SELESAI_JALUR: "", KETERANGAN_JALUR: "" };

const JalurPendaftaranFormModal = ({ show, onClose, initialData, onSuccess, tahunOptions = [] }) => {
    const [form, setForm] = useState(emptyForm);
    const [fieldErrors, setFieldErrors] = useState({});
    const [errorMessage, setErrorMessage] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const defaultTahunAjaran = tahunOptions.find((item) => item.isCurrent)?.value || tahunOptions[0]?.value || "";

        setForm(initialData ? {
            KODE_TA: String(initialData.kode_ta || initialData.tahun_ajaran?.kode_ta || ""),
            NAMA_JALUR: initialData.nama_jalur || "",
            TGL_MULAI_JALUR: initialData.tgl_mulai_jalur || "",
            TGL_SELESAI_JALUR: initialData.tgl_selesai_jalur || "",
            KETERANGAN_JALUR: initialData.keterangan_jalur || "",
        } : { ...emptyForm, KODE_TA: defaultTahunAjaran });
        setFieldErrors({});
        setErrorMessage("");
    }, [initialData, show, tahunOptions]);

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
                ? await updateJalurPendaftaran(initialData.id_jalur_pendaftaran, form)
                : await createJalurPendaftaran(form);
            onSuccess(response.message);
        } catch (error) {
            setFieldErrors(error.data?.errors || {});
            setErrorMessage(error.message || "Data jalur pendaftaran gagal disimpan.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal show={show} onClose={onClose} title={initialData ? "Edit Jalur Pendaftaran" : "Tambah Jalur Pendaftaran"}
            footer={<><button className="btn btn-sm btn-warning text-white" onClick={onClose}>Batal</button>
                <button className="btn btn-sm btn-primary" form="jalur-form" disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</button></>}>
            <form id="jalur-form" onSubmit={submit}>
                {errorMessage && (
                    <div className="alert alert-danger py-2 mb-3">
                        {errorMessage}
                    </div>
                )}

                <FormInput
                    label="Nama Jalur"
                    name="NAMA_JALUR"
                    value={form.NAMA_JALUR}
                    onChange={change}
                    placeholder="Contoh: Jalur Prestasi"
                    error={fieldErrors.NAMA_JALUR}
                    disabled={saving}
                    required
                />
                <FormSelect
                    label="Tahun Ajaran"
                    name="KODE_TA"
                    value={form.KODE_TA}
                    onChange={change}
                    options={tahunOptions}
                    placeholder="Pilih tahun ajaran"
                    error={fieldErrors.KODE_TA}
                    disabled={saving}
                    required
                />
                <div className="d-flex gap-3" style={{ flexWrap: "nowrap" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <FormInput
                            label="Tanggal Mulai"
                            type="date"
                            name="TGL_MULAI_JALUR"
                            value={form.TGL_MULAI_JALUR}
                            onChange={change}
                            error={fieldErrors.TGL_MULAI_JALUR}
                            disabled={saving}
                            required
                        />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <FormInput
                            label="Tanggal Selesai"
                            type="date"
                            name="TGL_SELESAI_JALUR"
                            value={form.TGL_SELESAI_JALUR}
                            onChange={change}
                            error={fieldErrors.TGL_SELESAI_JALUR}
                            disabled={saving}
                            required
                        />
                    </div>
                </div>
                <FormTextarea
                    label="Keterangan"
                    name="KETERANGAN_JALUR"
                    value={form.KETERANGAN_JALUR}
                    onChange={change}
                    placeholder="Masukkan keterangan jalur pendaftaran"
                    error={fieldErrors.KETERANGAN_JALUR}
                    disabled={saving}
                />
            </form>
        </Modal>
    );
};

export default JalurPendaftaranFormModal;
