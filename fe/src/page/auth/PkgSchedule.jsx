import { useEffect, useState } from "react";
import DataTable from "../../components/ui/DataTable";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import ActionMenu from "../../components/ActionMenu";
import { useAlert } from "../../hooks/useAlert";
import FormInput from "../../components/ui/FormInput";
import Modal from "../../components/ui/Modal";
import FormSelect from "../../components/ui/FormSelect";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const getHeaders = () => {  
    const token = localStorage.getItem("token");

    return {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json"
    };
}

const formatDateTime = (value) => {
    if (!value) return "-";
    const normalized = String(value).replace(" ", "T");
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) return String(value);

    return date.toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
};

function PkgSchedule() {
    const alert = useAlert();

    // filter
    const [filter, setFilter] = useState("");

    // random jadwal
    const [tanggal, setTanggal] = useState("");
    const [jadwal, setJadwal] = useState([]);

    // edit
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedData, setSelectedData] = useState({});

    const [jadwalGuru, setJadwalGuru] = useState([]);

    const [errors, setErrors] = useState([]);
    const [availableEvaluator, setAvailableEvaluator] = useState([]);

    const [formData, setFormData] = useState({
        id_tr_jadwal: "",
        nip_penilai_pertama: "",
        nip_penilai_kedua: ""
    });

    const randomJadwal = async () => {
        setErrors([]);

        const confirm = await alert.confirm({
            title: "Random Jadwal",
            message: "Yakin ingin mengrandom jadwal?",
            confirmText: "Ya, Random",
            confirmClassName: "btn-primary",
        })

        if (!confirm) return;

        setJadwal({});

        const response = await fetch(`${API_URL}/pkg/random-schedule`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify({
                tanggal_penilaian: tanggal
            })
        });

        const body = await response.json();

        console.log(body.data)
        setJadwal(body.data);

        if (response.ok) {
            await alert.success(body.message);
        } else if (response.status == 422) {
            setErrors(body.errors);
        } else {
            await alert.error(body.message);
        }
    }

    const getJadwalGuru = async (nip_karyawan, exceptDate = "", currentId = "") => {
        const url = new URL(`${API_URL}/pkg/get-jadwal-guru/${nip_karyawan}`);
        if (exceptDate) {
            url.searchParams.set("except_date", exceptDate);
        }
        const response = await fetch(
            url,
            {
                method: "GET",
                headers: getHeaders()
            }
        );

        const body = await response.json();

        if (!response.ok) {
            await alert.error(body.message);
            return;
        }

        setJadwalGuru(body.data);

        if (body.data.length > 0) {
            let selectedJadwal = body.data.find(x => String(x.id_tr_jadwal) === String(currentId));

            if (!selectedJadwal && exceptDate) {
                const targetDateStr = String(exceptDate).split("T")[0].split(" ")[0];
                selectedJadwal = body.data.find(x => {
                    if (!x.tgl_jadwal) return false;
                    const xDateStr = String(x.tgl_jadwal).split("T")[0].split(" ")[0];
                    return xDateStr === targetDateStr;
                });
            }

            selectedJadwal = selectedJadwal || body.data[0];

            setFormData(prev => ({
                ...prev,
                id_tr_jadwal: selectedJadwal.id_tr_jadwal
            }));

            await getAvailableEvaluator(
                selectedJadwal.id_tr_jadwal
            );
        }
    };

    const handleUpdate = async () => {
        if (!formData.id_tr_jadwal) {
            return alert.error("Pilih jadwal terlebih dahulu");
        }

        if (!formData.nip_penilai_pertama) {
            return alert.error("Pilih penilai pertama");
        }

        if (!formData.nip_penilai_kedua) {
            return alert.error("Pilih penilai kedua");
        }

        if (
            formData.nip_penilai_pertama ===
            formData.nip_penilai_kedua
        ) {
            return alert.error(
                "Penilai pertama dan kedua tidak boleh sama"
            );
        }

        const response = await fetch(
            `${API_URL}/pkg/update-schedule`,
            {
                method: "PUT",
                headers: getHeaders(),
                body: JSON.stringify({
                    id_tr_pkg_1:
                        selectedData.penilai_1.id_tr_pkg,

                    id_tr_pkg_2:
                        selectedData.penilai_2.id_tr_pkg,

                    id_tr_jadwal:
                        formData.id_tr_jadwal,

                    nip_penilai_pertama:
                        formData.nip_penilai_pertama,

                    nip_penilai_kedua:
                        formData.nip_penilai_kedua
                })
            }
        );

        const body = await response.json();

        if (response.ok) {

            await alert.success(body.message);

            setShowEditModal(false);

            // update local table
            setJadwal(prev =>
                prev.map(item => {

                    if (
                        item.penilai_1.id_tr_pkg ===
                        selectedData.penilai_1.id_tr_pkg
                    ) {

                        const penilai1 = availableEvaluator.find(
                            x =>
                                x.nip_karyawan ===
                                formData.nip_penilai_pertama
                        );

                        const penilai2 = availableEvaluator.find(
                            x =>
                                x.nip_karyawan ===
                                formData.nip_penilai_kedua
                        );

                        const jadwalDipilih = jadwalGuru.find(
                            x =>
                                x.id_tr_jadwal ==
                                formData.id_tr_jadwal
                        );

                        return {
                            ...item,

                            tanggal_penilaian:
                                jadwalDipilih?.tgl_jadwal,

                            penilai_1: {
                                ...item.penilai_1,
                                nip_karyawan:
                                    penilai1?.nip_karyawan,
                                nama_karyawan:
                                    penilai1?.nama_karyawan
                            },

                            penilai_2: {
                                ...item.penilai_2,
                                nip_karyawan:
                                    penilai2?.nip_karyawan,
                                nama_karyawan:
                                    penilai2?.nama_karyawan
                            }
                        };
                    }

                    return item;
                })
            );

        } else if (response.status === 422) {

            setErrors(body.errors);

        } else {

            await alert.error(body.message);

        }
    };

    const columns = [
        {
            key: "tanggal_penilaian",
            label: "Tanggal Penilaian",
            render: (val) => formatDateTime(val)
        },
        {
            key: "guru_dinilai",
            label: "Nama Guru",
            render: (val) => val.nama_karyawan
        },
        {
            key: "penilai_1",
            label: "Penilai Pertama",
            render: (val) => (
                <Badge variant="primary">
                    {val.nama_karyawan}
                </Badge>
            )
        },
        {
            key: "penilai_2",
            label: "Penilai Kedua",
            render: (val) => (
                <Badge variant="warning">
                    {val.nama_karyawan}
                </Badge>
            )
        },
        {
            key: "actions",
            label: "Aksi",
            render: (_, row) => (
                <div onClick={(e) => e.stopPropagation()}>
                    <ActionMenu actions={[
                        { label: "Ubah", onClick: () => openEditModal(row), color: "var(--brand-primary-500)" }
                    ]} />
                </div>
            )
        }
    ]

    const openEditModal = async (item) => {
        setAvailableEvaluator([]);
        setJadwalGuru([]);
        
        setSelectedData(item);

        const currentId = item.id_tr_jadwal || item.penilai_1?.id_tr_jadwal || item.penilai_2?.id_tr_jadwal || "";

        setFormData({
            id_tr_jadwal: currentId,
            nip_penilai_pertama:
                item.penilai_1.nip_karyawan,
            nip_penilai_kedua:
                item.penilai_2.nip_karyawan
        });

        const rawDate = item.tanggal_penilaian || item.tgl_jadwal || item.tgl_penilaian || "";
        const formattedDate = rawDate ? String(rawDate).split("T")[0].split(" ")[0] : "";

        await getJadwalGuru(
            item.guru_dinilai.nip_karyawan,
            formattedDate,
            currentId
        );

        setShowEditModal(true);
    };

    const getAvailableEvaluator = async (idTrJadwal) => {
        const response = await fetch(
            `${API_URL}/pkg/available-evaluator/${idTrJadwal}`,
            {
                headers: getHeaders()
            }
        );

        const body = await response.json();

        console.log(body);

        setAvailableEvaluator(body.data || []);

        if (body.data && body.data.length > 0) {
            setFormData(prev => ({
                ...prev,
                nip_penilai_pertama: body.data[0]?.nip_karyawan || "",
                nip_penilai_kedua: body.data[1]?.nip_karyawan || ""
            }));
        }
    }

    const handleRandom = () => {
        randomJadwal();
    }

    return (
        <>
            <DataTable
                title="Atur Jadwal Penilaian Kinerja Guru"
                columns={columns}
                data={jadwal}
                headerActions={
                    <div className="flex flex-wrap gap-2">
                        <FormInput type="date" value={tanggal} onChange={(e) => {setTanggal(e.target.value)}} wrapperClassName="" error={errors.tanggal_penilaian} />
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={handleRandom}
                        >
                            Random Jadwal
                        </Button>
                    </div>
                }
            >
            </DataTable>

            <Modal
                title={`Edit Jadwal PKG ${selectedData?.guru_dinilai?.nama_karyawan ?? ""}`}
                isOpen={showEditModal}
                onClose={() => setShowEditModal(false)}
                footer={
                    <>
                        <Button
                            variant="outline"
                            onClick={() => setShowEditModal(false)}
                        >
                            Batal
                        </Button>

                        <Button
                            variant="primary"
                            onClick={handleUpdate}
                        >
                            Simpan
                        </Button>
                    </>
                }
            >
                <div className="row">
                    <div className="col-12">
                        <FormSelect
                            label="Jadwal Guru"
                            value={formData.id_tr_jadwal || ""}
                            onChange={(e) => {
                                const idTrJadwal = e.target.value;

                                setFormData(prev => ({
                                    ...prev,
                                    id_tr_jadwal: idTrJadwal,
                                    nip_penilai_pertama: "",
                                    nip_penilai_kedua: ""
                                }));

                                getAvailableEvaluator(idTrJadwal);
                            }}
                            options={jadwalGuru.map(item => ({
                                value: item.id_tr_jadwal,
                                label:
                                    `${formatDateTime(item.tgl_jadwal)} ` +
                                    `(${item.jam_mulai_mapel} - ${item.jam_selesai_mapel})`
                            }))}
                        />
                    </div>

                    <div className="">
                        <FormSelect
                            label="Penilai Pertama"
                            value={formData.nip_penilai_pertama}
                            onChange={(e) =>
                                setFormData(prev => ({
                                    ...prev,
                                    nip_penilai_pertama: e.target.value
                                }))
                            }
                            options={availableEvaluator.map(item => ({
                                value: item.nip_karyawan,
                                label: item.nama_karyawan
                            }))}
                        />
                    </div>

                    <div className="">
                        <FormSelect
                            label="Penilai Kedua"
                            value={formData.nip_penilai_kedua}
                            onChange={(e) =>
                                setFormData(prev => ({
                                    ...prev,
                                    nip_penilai_kedua: e.target.value
                                }))
                            }
                            options={availableEvaluator
                                .filter(
                                    item =>
                                        item.nip_karyawan !==
                                        formData.nip_penilai_pertama
                                )
                                .map(item => ({
                                    value: item.nip_karyawan,
                                    label: item.nama_karyawan
                                }))}
                        />
                    </div>
                </div>
            </Modal>
        </>
    )
}

export default PkgSchedule;
