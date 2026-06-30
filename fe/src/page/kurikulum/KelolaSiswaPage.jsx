import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import ActionMenu from "../../components/ActionMenu.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Button from "../../components/ui/Button.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import Modal from "../../components/ui/Modal.jsx";
import { deleteSiswa, fetchSiswa, searchSiswa, fetchSiswaById } from "../../api/kurikulum/apiSiswa.js";

const normalizeErrorMessage = (error, fallback) =>
    error?.data?.message || error?.response?.data?.message || error?.message || fallback;

const normalizeMenuNames = (menus) =>
    Array.isArray(menus) ? menus.map((menu) => menu?.nama_menu).filter(Boolean) : [];

const normalizeList = (response) => {
    const payload = response?.data ?? response;
    const list = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
    const meta = payload?.meta || response?.meta || null;

    return {
        list: Array.isArray(list) ? list : [],
        meta: meta
            ? {
                  current_page: meta.current_page ?? meta.currentPage ?? meta.page ?? 1,
                  per_page: meta.per_page ?? meta.perPage ?? 10,
                  last_page: meta.last_page ?? meta.lastPage ?? meta.pages ?? 1,
                  total: meta.total ?? list.length ?? 0,
              }
            : null,
    };
};

export default function KelolaSiswaPage() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const alert = useAlert();

    const userMenus = useMemo(() => normalizeMenuNames(user?.menus), [user]);
    const canView = userMenus.includes("siswa_read");
    const canEdit = userMenus.includes("siswa_update");
    const canDelete = userMenus.includes("siswa_delete");

    const [items, setItems] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const [keyword, setKeyword] = useState("");
    const [appliedKeyword, setAppliedKeyword] = useState("");
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [errorMessage, setErrorMessage] = useState("");
    const [showDelete, setShowDelete] = useState(false);
    const [selectedRow, setSelectedRow] = useState(null);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [detailRow, setDetailRow] = useState(null);
    const [showDetail, setShowDetail] = useState(false);
    const [detailLoading, setDetailLoading] = useState(false);

    const loadData = useCallback(async () => {
        if (!canView) {
            setItems([]);
            setMeta(null);
            return;
        }

        setLoading(true);
        setErrorMessage("");

        try {
            const params = { page, per_page: perPage };
            const response = appliedKeyword.trim()
                ? await searchSiswa(appliedKeyword.trim(), params)
                : await fetchSiswa(params);

            const { list, meta: nextMeta } = normalizeList(response);
            setItems(list);
            setMeta(nextMeta);
        } catch (error) {
            const message = normalizeErrorMessage(error, "Gagal mengambil data siswa.");
            setItems([]);
            setMeta(null);
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setLoading(false);
        }
    }, [alert, appliedKeyword, canView, page, perPage]);

    useEffect(() => {
        Promise.resolve().then(() => {
            void loadData();
        });
    }, [loadData]);

    const openEdit = (row) => navigate(`/kurikulum/siswa/edit/${row.ID_SISWA_TETAP}`);

    const openDetail = async (row) => {
        setSelectedRow(row);
        setShowDetail(true);
        setDetailLoading(true);
        setDetailRow(null);

        try {
            const response = await fetchSiswaById(row.ID_SISWA_TETAP);
            setDetailRow(response?.data || response || row);
        } catch (error) {
            alert.error(normalizeErrorMessage(error, "Gagal memuat detail siswa."));
            setDetailRow(row);
        } finally {
            setDetailLoading(false);
        }
    };

    const openDelete = (row) => {
        setSelectedRow(row);
        setShowDelete(true);
    };

    const handleDelete = async () => {
        if (!selectedRow?.ID_SISWA_TETAP) return;

        setDeleteLoading(true);
        try {
            await deleteSiswa(selectedRow.ID_SISWA_TETAP);
            alert.success("Data siswa berhasil dihapus.");
            setShowDelete(false);
            setSelectedRow(null);
            await loadData();
        } catch (error) {
            alert.error(normalizeErrorMessage(error, "Gagal menghapus data siswa."));
        } finally {
            setDeleteLoading(false);
        }
    };

    const rows = useMemo(
        () => items.map((row, index) => ({
            no: ((meta?.current_page || page) - 1) * (meta?.per_page || perPage) + index + 1,
            id: row.ID_SISWA_TETAP ?? index,
            nisn: row.NISN_SISWA || "-",
            nama: row.NAMA_SISWA_TETAP || "-",
            ta: row.tahun_ajaran?.ta || row.KODE_TA || "-",
            program: row.program_keahlian?.nama_prog_keahlian || row.ID_PROG_KEAHLIAN || "-",
            email: row.EMAIL_SISWA || "-",
            raw: row,
        })),
        [items, meta?.current_page, meta?.per_page, page, perPage],
    );

    const tableColumns = [
        { key: "no", label: "#", align: "center", sortable: true },
        { key: "nisn", label: "NISN", align: "center", sortable: true },
        { key: "nama", label: "Nama Siswa", sortable: true },
        { key: "program", label: "Program Keahlian", sortable: true },
        { key: "ta", label: "Tahun Ajaran", align: "center", sortable: true },
        { key: "email", label: "Email", sortable: true },
        {
            key: "aksi",
            label: "Aksi",
            align: "center",
            render: (_, row) => (
                <div onClick={(event) => event.stopPropagation()}>
                    <ActionMenu
                        actions={[
                            { label: "Detail", onClick: () => openDetail(row.raw), color: "var(--brand-primary-500)" },
                            ...(canEdit ? [{ label: "Ubah", onClick: () => openEdit(row.raw), color: "var(--brand-secondary-500)" }] : []),
                            ...(canDelete ? [{ label: "Hapus", onClick: () => openDelete(row.raw), color: "var(--text-alert)" }] : []),
                        ]}
                    />
                </div>
            ),
        },
    ];

    if (!user) return <Navigate to="/login" replace />;
    if (!canView) return <Navigate to="/403" replace />;

    return (
        <div className="p-3">
            <DataTable
                title="Kelola Siswa"
                columns={tableColumns}
                data={rows}
                loading={loading}
                emptyText="Data siswa tidak tersedia."
                searchActions={
                    <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end w-100">
                        <SearchInput
                            placeholder="Cari siswa..."
                            value={keyword}
                            onChange={(value) => {
                                setKeyword(value);
                                if (value === "") {
                                    setPage(1);
                                    setAppliedKeyword("");
                                }
                            }}
                            onSearch={() => {
                                setPage(1);
                                setAppliedKeyword(keyword.trim());
                            }}
                            className="w-auto"
                        />
                    </div>
                }
                meta={meta}
                onPageChange={(nextPage) => setPage(nextPage)}
                onPageSizeChange={(nextPerPage) => {
                    setPerPage(nextPerPage);
                    setPage(1);
                }}
            />

            {errorMessage ? <div className="alert alert-danger mt-3 mb-0">{errorMessage}</div> : null}

            <ConfirmDialog
                show={showDelete}
                onClose={() => setShowDelete(false)}
                onConfirm={handleDelete}
                title="Konfirmasi Hapus"
                message={`Apakah Anda yakin ingin menghapus siswa "${selectedRow?.NAMA_SISWA_TETAP || ""}"?`}
                confirmText={deleteLoading ? "Menghapus..." : "Hapus"}
            />

            <Modal
                isOpen={showDetail}
                onClose={() => {
                    setShowDetail(false);
                    setSelectedRow(null);
                    setDetailRow(null);
                }}
                title="Detail Siswa"
                subtitle="Ringkasan data siswa"
                size="lg"
                footer={(
                    <>
                        {canEdit ? <Button type="button" onClick={() => openEdit(detailRow || selectedRow)}>Ubah</Button> : null}
                        <Button type="button" variant="outline" onClick={() => setShowDetail(false)}>Tutup</Button>
                    </>
                )}
            >
                {detailLoading ? (
                    <div className="py-4 text-center text-muted">Memuat detail siswa...</div>
                ) : (
                    <div className="row g-3">
                        {[
                            ["NISN", detailRow?.NISN_SISWA || "-"],
                            ["Nama", detailRow?.NAMA_SISWA_TETAP || "-"],
                            ["Program Keahlian", detailRow?.program_keahlian?.nama_prog_keahlian || detailRow?.ID_PROG_KEAHLIAN || "-"],
                            ["Tahun Ajaran", detailRow?.tahun_ajaran?.ta || detailRow?.KODE_TA || "-"],
                            ["Email", detailRow?.EMAIL_SISWA || "-"],
                            ["No HP", detailRow?.NO_HP_SISWA || "-"],
                            ["Tanggal Lahir", detailRow?.TGL_LAHIR_SISWA ? String(detailRow.TGL_LAHIR_SISWA).slice(0, 10) : "-"],
                        ].map(([label, value]) => (
                            <div className="col-md-6" key={label}>
                                <div className="border rounded-3 p-3 h-100">
                                    <div className="text-muted small">{label}</div>
                                    <div className="fw-semibold">{value}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Modal>
        </div>
    );
}
