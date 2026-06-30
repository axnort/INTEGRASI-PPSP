import { useCallback, useEffect, useState } from "react";
import DataTable from "../../components/ui/DataTable.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import { ButtonAdd } from "../../components/ui/Buttons.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import JalurPendaftaranFormModal from "../../components/kesiswaan/JalurPendaftaranFormModal.jsx";
import { actorMenuNames, formatDate } from "../../components/kesiswaan/ActorModuleUi.jsx";
import { deleteJalurPendaftaran, getJalurPendaftaran, getTahunAjaran } from "../../api/kesiswaan/ppdb-api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";

const formatTahunAjaran = (tahunAjaran) => {
    if (!tahunAjaran) return "-";
    return [tahunAjaran.ta || tahunAjaran.TA, tahunAjaran.semester || tahunAjaran.SEMESTER].filter(Boolean).join(" - ")
        || tahunAjaran.kode_ta
        || tahunAjaran.KODE_TA
        || "-";
};

const JalurPendaftaranPage = () => {
    const { user } = useAuth();
    const alert = useAlert();
    const [rows, setRows] = useState([]);
    const [meta, setMeta] = useState(null);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [input, setInput] = useState("");
    const [search, setSearch] = useState("");
    const [kodeTa, setKodeTa] = useState("all");
    const [tahunOptions, setTahunOptions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [formOpen, setFormOpen] = useState(false);
    const [selected, setSelected] = useState(null);
    const menus = actorMenuNames(user);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const response = await getJalurPendaftaran({ page, per_page: perPage, search, kode_ta: kodeTa });
            setRows(response.data); setMeta(response.meta);
        } catch (error) { alert.error(error.message); } finally { setLoading(false); }
    }, [alert, kodeTa, page, perPage, search]);
    useEffect(() => { load(); }, [load]);

    useEffect(() => {
        getTahunAjaran()
            .then((response) => {
                setTahunOptions((response.data || []).map((item) => ({
                    value: String(item.kode_ta || item.KODE_TA),
                    label: formatTahunAjaran(item),
                    isCurrent: Number(item.is_current || item.IS_CURRENT) === 1,
                })));
            })
            .catch((error) => alert.error(error.message));
    }, [alert]);

    const remove = async (item) => {
        if (!await alert.confirm({ title: "Hapus Jalur", message: `Hapus jalur "${item.nama_jalur}"?`, confirmText: "Ya, hapus", confirmClassName: "btn-danger" })) return;
        try { const response = await deleteJalurPendaftaran(item.id_jalur_pendaftaran); alert.success(response.message); load(); }
        catch (error) { alert.error(error.message); }
    };

    return <>
        <DataTable title="Jalur Pendaftaran" data={rows} loading={loading} meta={meta}
            columns={[
                { key: "number", label: "#", align: "center", sortable: false, render: (_, __, i) => ((meta?.current_page || 1) - 1) * (meta?.per_page || 10) + i + 1 },
                { key: "nama_jalur", label: "Nama Jalur", render: (value) => <span className="fw-semibold">{value}</span> },
                { key: "tahun_ajaran", label: "Tahun Ajaran", render: formatTahunAjaran },
                { key: "tgl_mulai_jalur", label: "Tanggal Mulai", render: formatDate },
                { key: "tgl_selesai_jalur", label: "Tanggal Selesai", render: formatDate },
                {
                    key: "keterangan_jalur",
                    label: "Keterangan",
                    render: (value) => (
                        <span className="d-block" style={{ maxWidth: "320px", whiteSpace: "normal", wordBreak: "break-word" }}>
                            {value || "-"}
                        </span>
                    ),
                },
                { key: "actions", label: "Aksi", sortable: false, align: "center", render: (_, item) => <ActionMenu actions={[
                    ...(menus.includes("jalur_pendaftaran_update") ? [{ label: "Ubah", onClick: () => { setSelected(item); setFormOpen(true); }, color: "var(--brand-secondary-500)" }] : []),
                    ...(menus.includes("jalur_pendaftaran_delete") ? [{ label: "Hapus", color: "var(--error)", onClick: () => remove(item) }] : []),
                ]} /> },
            ]}
            searchActions={<SearchInput value={input} placeholder="Cari jalur..." onChange={(value) => { setInput(value); if (!value) setSearch(""); }} onSearch={() => { setPage(1); setSearch(input); }} />}
            headerActions={<>
                {menus.includes("jalur_pendaftaran_create") && <ButtonAdd label="Tambah Jalur" onClick={() => { setSelected(null); setFormOpen(true); }} />}
                <FormSelect
                    value={kodeTa}
                    placeholder={null}
                    wrapperClassName="mb-0"
                    className="form-select-sm"
                    style={{ width: "13rem" }}
                    options={[{ value: "all", label: "Semua tahun ajaran" }, ...tahunOptions]}
                    onChange={(event) => { setKodeTa(event.target.value); setPage(1); }}
                />
            </>}
            onPageChange={setPage} onPageSizeChange={(value) => { setPerPage(value); setPage(1); }} />
        <JalurPendaftaranFormModal show={formOpen} initialData={selected} onClose={() => setFormOpen(false)}
            tahunOptions={tahunOptions}
            onSuccess={(message) => { setFormOpen(false); alert.success(message); load(); }} />
    </>;
};

export default JalurPendaftaranPage;
