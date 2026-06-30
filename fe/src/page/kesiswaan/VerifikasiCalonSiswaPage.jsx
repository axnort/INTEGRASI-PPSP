/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import DataTable from "../../components/ui/DataTable.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import { DetailModal, StatusBadge, formatDate } from "../../components/kesiswaan/ActorModuleUi.jsx";
import {
    getDetailDokumenCalon,
    getManajemenCalonSiswa,
    openPpdbPreview,
    previewDokumenUrl,
    previewPembayaranUrl,
    verifyDokumen,
    verifyPembayaran,
} from "../../api/kesiswaan/ppdb-api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";

const PPDB_PAYMENT_NOTIFICATIONS_REFRESH_EVENT = "kesiswaan:ppdb-payment-notifications-refresh";

const VerifikasiCalonSiswaPage = ({ type }) => {
    const isPayment = type === "pembayaran";
    const alert = useAlert();
    const { user } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const queryStatus = searchParams.get("status") || "";
    const querySearch = searchParams.get("search") || "";
    const queryDetail = searchParams.get("detail") || "";
    const [rows, setRows] = useState([]); const [meta, setMeta] = useState(null);
    const [page, setPage] = useState(1); const [perPage, setPerPage] = useState(10);
    const [input, setInput] = useState(querySearch); const [search, setSearch] = useState(querySearch);
    const [status, setStatus] = useState(queryStatus); const [loading, setLoading] = useState(false);
    const [detail, setDetail] = useState(null);
    const menus = (user?.menus || []).map((menu) => menu.nama_menu);
    const canVerify = menus.includes(isPayment ? "verifikasi_pembayaran_update" : "verifikasi_dokumen_update");

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const response = await getManajemenCalonSiswa({
                page, per_page: perPage, search, submitted_only: isPayment ? 0 : 1,
                search_scope: isPayment ? "" : "verifikasi_dokumen",
                [isPayment ? "status_pembayaran" : "status_dokumen"]: status,
            });
            setRows(response.data); setMeta(response.meta);
        } catch (error) { alert.error(error.message); } finally { setLoading(false); }
    }, [alert, isPayment, page, perPage, search, status]);
    useEffect(() => { load(); }, [load]);

    useEffect(() => {
        setInput(querySearch);
        setSearch(querySearch);
        setStatus(queryStatus);
        setPage(1);
    }, [querySearch, queryStatus]);

    const showDetail = async (item) => {
        try { const response = await getDetailDokumenCalon(item.id_pendaftaran); setDetail(response.data); }
        catch (error) { alert.error(error.message); }
    };

    const closeDetail = useCallback(() => {
        setDetail(null);

        if (!searchParams.has("detail")) return;

        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete("detail");
        setSearchParams(nextParams, { replace: true });
    }, [searchParams, setSearchParams]);

    useEffect(() => {
        if (!queryDetail || rows.length === 0) return;

        const selectedRow = rows.find((item) => String(item.id_pendaftaran) === String(queryDetail));
        if (selectedRow) showDetail(selectedRow);
    }, [queryDetail, rows]);
    const verify = async (item, nextStatus) => {
        const actionLabel = nextStatus === "TERVERIFIKASI" ? "verifikasi" : "tolak";
        const confirmed = await alert.confirm({
            title: `${nextStatus === "TERVERIFIKASI" ? "Verifikasi" : "Tolak"} ${isPayment ? "Pembayaran" : "Dokumen"}?`,
            message: nextStatus === "TERVERIFIKASI"
                ? `${isPayment ? "Bukti pembayaran" : "Dokumen pendaftaran"} akan ditandai terverifikasi.`
                : `${isPayment ? "Bukti pembayaran" : "Dokumen pendaftaran"} akan ditolak dan perlu diperbaiki oleh calon siswa.`,
            confirmText: `Ya, ${actionLabel}`,
            confirmClassName: nextStatus === "TERVERIFIKASI" ? "btn-success" : "btn-danger",
        });
        if (!confirmed) return;

        try {
            const response = isPayment
                ? await verifyPembayaran(item.id_pendaftaran, nextStatus)
                : await verifyDokumen(item.id_pendaftaran, nextStatus, item.dokumen_calon_siswas.map((doc) => doc.id_dokumen));
            if (isPayment) {
                window.dispatchEvent(new Event(PPDB_PAYMENT_NOTIFICATIONS_REFRESH_EVENT));
            }
            alert.success(response.message); closeDetail(); load();
        } catch (error) { alert.error(error.message); }
    };
    const preview = async (path) => {
        try {
            await openPpdbPreview(path);
        } catch (error) {
            alert.error(error.message);
        }
    };

    const registration = detail?.pendaftaran;
    const documents = detail?.dokumen || [];
    const candidate = detail?.calon_siswa || registration?.calon_siswa || {};
    const schoolYear = detail?.tahun_ajaran || registration?.tahun_ajaran || {};
    const schoolYearLabel = [schoolYear?.ta || schoolYear?.TA, schoolYear?.semester || schoolYear?.SEMESTER].filter(Boolean).join(" - ");
    const getDocumentStatus = (rows = []) => {
        if (!rows.length) return "BELUM_UPLOAD";
        const statuses = rows.map((doc) => String(doc.STATUS_VERIF_DOKUMEN || doc.status_verif_dokumen || "").toUpperCase());
        if (statuses.every((value) => value === "TERVERIFIKASI")) return "TERVERIFIKASI";
        if (statuses.some((value) => !value || value === "MENUNGGU_VERIFIKASI" || value === "MENUNGGU VERIFIKASI")) return "MENUNGGU_VERIFIKASI";
        if (statuses.some((value) => value === "DITOLAK")) return "DITOLAK";
        return "MENUNGGU_VERIFIKASI";
    };
    const documentStatus = getDocumentStatus(documents);
    const verifySingleDocument = async (doc, nextStatus) => {
        const documentId = doc.ID_DOKUMEN || doc.id_dokumen;
        const registrationId = registration?.id_pendaftaran || registration?.ID_PENDAFTARAN;
        if (!documentId || !registrationId) return;

        const confirmed = await alert.confirm({
            title: `${nextStatus === "TERVERIFIKASI" ? "Verifikasi" : "Tolak"} Dokumen?`,
            message: `${doc.NAMA_DOKUMEN || doc.nama_dokumen || "Dokumen"} akan ditandai ${nextStatus === "TERVERIFIKASI" ? "terverifikasi" : "ditolak"}.`,
            confirmText: nextStatus === "TERVERIFIKASI" ? "Ya, verifikasi" : "Ya, tolak",
            confirmClassName: nextStatus === "TERVERIFIKASI" ? "btn-success" : "btn-danger",
        });
        if (!confirmed) return;

        try {
            const response = await verifyDokumen(registrationId, nextStatus, [documentId]);
            alert.success(response.message);
            const detailResponse = await getDetailDokumenCalon(registrationId);
            setDetail(detailResponse.data);
            load();
        } catch (error) {
            alert.error(error.message);
        }
    };
    const columns = [
        { key: "number", label: "#", align: "center", sortable: false, render: (_, __, i) => ((meta?.current_page || 1) - 1) * (meta?.per_page || 10) + i + 1 },
        ...(isPayment ? [
            { key: "payment_name", label: "Nama Lengkap", render: (_, item) => item.calon_siswa?.nama_calon || "-" },
            { key: "payment_email", label: "Email", render: (_, item) => item.calon_siswa?.email_calon_siswa || "-" },
            { key: "payment_status", label: "Status Pembayaran", align: "center", render: (_, item) => <StatusBadge value={item.bukti_bayar ? item.status_verif_bayar : "BELUM UPLOAD"} /> },
        ] : [
            { key: "document_registration_number", label: "Nomor Pendaftaran", render: (_, item) => item.no_pendaftaran || "-" },
            { key: "document_name", label: "Nama Lengkap", render: (_, item) => item.calon_siswa?.nama_calon || "-" },
            { key: "document_jalur", label: "Jalur", render: (_, item) => item.jalur_pendaftaran?.nama_jalur || "-" },
            { key: "document_program", label: "Program Keahlian", render: (_, item) => item.pilihan_prodi || "-" },
            { key: "document_status", label: "Status", align: "center",
                render: (_, item) => <StatusBadge value={getDocumentStatus(item.dokumen_calon_siswas)} /> },
        ]),
        { key: "actions", label: "Aksi", sortable: false, align: "center", render: (_, item) => {
            const hasFile = isPayment ? Boolean(item.bukti_bayar) : Boolean(item.dokumen_calon_siswas?.length);
            return <ActionMenu actions={[
                { label: "Lihat Detail", onClick: () => showDetail(item), color: "var(--brand-primary-500)" },
                ...(hasFile && canVerify ? [
                    { label: "Verifikasi", color: "var(--text-positive)", onClick: () => verify(item, "TERVERIFIKASI") },
                    { label: "Tolak", color: "var(--error)", onClick: () => verify(item, "DITOLAK") },
                ] : []),
            ]} />;
        } },
    ];
    const detailSections = isPayment ? [
        { title: "Data Pribadi", items: [
            { label: "Nama Lengkap", value: registration?.calon_siswa?.nama_calon },
            { label: "Email", value: registration?.calon_siswa?.email_calon_siswa },
        ]},
        { title: "Informasi Pembayaran", items: [
            { label: "Status", value: <StatusBadge value={registration?.status_verif_bayar || (registration?.bukti_bayar ? "MENUNGGU VERIFIKASI" : "BELUM UPLOAD")} /> },
            { label: "Bukti Pembayaran", value: registration?.bukti_bayar ? "Tersedia" : "Belum ada bukti pembayaran" },
            {
                label: "Aksi",
                value: registration?.bukti_bayar
                    ? <button className="btn btn-sm btn-outline-primary" onClick={() => preview(previewPembayaranUrl(registration.id_pendaftaran))}>
                        <i className="bi bi-eye me-1" />Lihat
                    </button>
                    : "Belum ada bukti pembayaran",
            },
        ]},
    ] : [
        { title: "Data Pribadi", items: [
            { label: "No. Pendaftaran", value: registration?.no_pendaftaran || registration?.NO_PENDAFTARAN },
            { label: "Nama Lengkap", value: candidate?.nama_calon || candidate?.NAMA_CALON },
            { label: "Tahun Ajaran", value: schoolYearLabel || schoolYear?.kode_ta || schoolYear?.KODE_TA },
            { label: "Tanggal Daftar", value: formatDate(registration?.tgl_daftar || registration?.TGL_DAFTAR) },
            { label: "Email", value: candidate?.email_calon_siswa || candidate?.EMAIL_CALON_SISWA },
            { label: "Nomor Telepon", value: candidate?.no_hp_calon || candidate?.NO_HP_CALON },
            { label: "Jalur Pendaftaran", value: detail?.jalur_pendaftaran?.NAMA_JALUR || detail?.jalur_pendaftaran?.nama_jalur || registration?.jalur_pendaftaran?.nama_jalur },
            { label: "Program Keahlian", value: registration?.pilihan_prodi || registration?.PILIHAN_PRODI },
            { label: "Asal Sekolah", value: candidate?.asal_sekolah || candidate?.ASAL_SEKOLAH },
        ]},
        { title: "Dokumen Pendaftaran", templateColumns: "1fr 1fr 1.25fr", items: [
            { label: "Status Dokumen", value: <StatusBadge value={documentStatus} /> },
            { label: "", value: "" },
            { label: "", value: "" },
            ...(documents.length ? documents.flatMap((doc, index) => ([
                { label: `Dokumen ${index + 1} - Nama Dokumen`, value: doc.NAMA_DOKUMEN || doc.nama_dokumen },
                { label: `Dokumen ${index + 1} - Jenis Dokumen`, value: doc.JENIS_DOKUMEN || doc.jenis_dokumen },
                {
                    label: `Dokumen ${index + 1} - Aksi`,
                    value: <div className="d-flex flex-wrap align-items-center w-100" style={{ minWidth: 0, gap: ".25rem" }}>
                        <span className="small" style={{ fontSize: ".78rem" }}>
                            <StatusBadge value={doc.STATUS_VERIF_DOKUMEN || doc.status_verif_dokumen || "MENUNGGU_VERIFIKASI"} />
                        </span>
                        <button className="btn btn-sm btn-outline-primary py-0 px-2" style={{ fontSize: ".78rem" }} onClick={() => preview(previewDokumenUrl(doc.ID_DOKUMEN || doc.id_dokumen))}>
                            <i className="bi bi-eye me-1" />Lihat
                        </button>
                        {canVerify && <>
                            <button className="btn btn-sm btn-outline-success py-0 px-2" style={{ fontSize: ".78rem" }} onClick={() => verifySingleDocument(doc, "TERVERIFIKASI")}>
                                Verifikasi
                            </button>
                            <button className="btn btn-sm btn-outline-danger py-0 px-2" style={{ fontSize: ".78rem" }} onClick={() => verifySingleDocument(doc, "DITOLAK")}>
                                Tolak
                            </button>
                        </>}
                    </div>,
                },
            ])) : [{ label: "Dokumen", value: "Belum ada dokumen yang diunggah" }]),
        ]},
    ];

    return <>
        <DataTable title={isPayment ? "Verifikasi Pembayaran" : "Verifikasi Dokumen"} data={rows} loading={loading} meta={meta}
            columns={columns}
            searchActions={<SearchInput value={input} placeholder={isPayment ? "Cari calon siswa..." : "Cari nomor pendaftaran atau nama calon..."} onChange={(value) => { setInput(value); if (!value) setSearch(""); }} onSearch={() => { setPage(1); setSearch(input); }} />}
            headerActions={<div className="d-flex flex-wrap align-items-center gap-2">
                <FormSelect value={status} placeholder={null} wrapperClassName="mb-0" className="form-select-sm" style={{ width: "12rem" }}
                    options={[{ value: "", label: "Semua status" }, { value: "MENUNGGU_VERIFIKASI", label: "Menunggu verifikasi" }, { value: "TERVERIFIKASI", label: "Terverifikasi" }, { value: "DITOLAK", label: "Ditolak" }]}
                    onChange={(e) => { setStatus(e.target.value); setPage(1); }} />
            </div>}
            onPageChange={setPage} onPageSizeChange={(value) => { setPerPage(value); setPage(1); }} />
        <DetailModal show={Boolean(detail)} onClose={closeDetail} title={isPayment ? "Detail Verifikasi Pembayaran" : "Detail Verifikasi Dokumen"}
            sections={detailSections}
            footer={<><button className="btn btn-sm btn-warning text-white" onClick={closeDetail}>Tutup</button>
                {canVerify && registration && (isPayment ? registration.bukti_bayar : documents.length > 0) && <>
                    <button className="btn btn-sm btn-danger" onClick={() => verify(registration, "DITOLAK")}>
                        Tolak {isPayment ? "Pembayaran" : "Semua Dokumen"}
                    </button>
                    <button className="btn btn-sm btn-success" onClick={() => verify(registration, "TERVERIFIKASI")}>
                        Verifikasi {isPayment ? "Pembayaran" : "Semua Dokumen"}
                    </button>
                </>}</>} />
    </>;
};

export default VerifikasiCalonSiswaPage;
