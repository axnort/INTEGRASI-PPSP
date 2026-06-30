import { useCallback, useEffect, useMemo, useState } from "react";
import DataTable from "../../components/ui/DataTable.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import { DetailModal, MetricCard, formatNumber } from "../../components/kesiswaan/ActorModuleUi.jsx";
import { getSiswaPoinPelanggaran, getSiswaPoinPelanggaranDetail } from "../../api/kesiswaan/siswa-poin-api.js";
import { useAlert } from "../../hooks/useAlert.js";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

const formatTahunAjaran = (value) => {
    if (!value) return "-";

    return [value.tahun_ajaran, value.semester].filter(Boolean).join(" - ") || value.kode_ta || "-";
};

const SiswaPoinPelanggaranPage = () => {
    const alert = useAlert();
    const [rows, setRows] = useState([]);
    const [summary, setSummary] = useState({});
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [detail, setDetail] = useState(null);

    const load = useCallback(async () => {
        setLoading(true);

        try {
            const response = await getSiswaPoinPelanggaran();
            setRows(response.data?.items || []);
            setSummary(response.data?.ringkasan || {});
        } catch (error) {
            alert.error(error.message);
        } finally {
            setLoading(false);
        }
    }, [alert]);

    useEffect(() => {
        load();
    }, [load]);

    const lastPage = Math.max(1, Math.ceil(rows.length / perPage));
    const currentPage = Math.min(page, lastPage);
    const visibleRows = useMemo(
        () => rows.slice((currentPage - 1) * perPage, currentPage * perPage),
        [currentPage, perPage, rows],
    );

    const meta = {
        current_page: currentPage,
        per_page: perPage,
        last_page: lastPage,
        total: rows.length,
    };

    const showDetail = async (item) => {
        try {
            const response = await getSiswaPoinPelanggaranDetail(item.id);
            setDetail(response.data);
        } catch (error) {
            alert.error(error.message);
        }
    };

    const detailSections = detail ? [
        {
            title: "Detail Poin Pelanggaran",
            items: [
                { label: "Pelanggaran", value: detail.nama_pelanggaran },
                { label: "Poin", value: detail.poin_pelanggaran },
                { label: "Tahun Ajaran", value: formatTahunAjaran(detail.tahun_ajaran) },
            ],
        },
    ] : [];

    const columns = [
        {
            key: "number",
            label: "#",
            align: "center",
            sortable: false,
            render: (_, __, index) => ((currentPage - 1) * perPage) + index + 1,
        },
        {
            key: "nama_pelanggaran",
            label: "Pelanggaran",
            render: (value) => <span className="fw-semibold">{value || "-"}</span>,
        },
        {
            key: "tahun_ajaran",
            label: "Tahun Ajaran",
            render: (value) => formatTahunAjaran(value),
        },
        {
            key: "poin_pelanggaran",
            label: "Poin Pelanggaran",
            align: "center",
            render: (value) => <span className="badge bg-danger">{formatNumber(value || 0)}</span>,
        },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            sortable: false,
            render: (_, item) => (
                <ActionMenu actions={[{ label: "Lihat Detail", onClick: () => showDetail(item), color: "var(--brand-primary-500)" }]} />
            ),
        },
    ];

    return (
        <div className="d-flex flex-column gap-4">
            <div
                className="d-grid gap-3"
                style={{ gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}
            >
                <div className="min-w-0">
                    <MetricCard
                        label="Total Poin Pelanggaran"
                        value={formatNumber(summary.total_poin_pelanggaran || 0)}
                        helper="Akumulasi poin pelanggaran"
                        icon="bi-exclamation-triangle"
                        tone="danger"
                    />
                </div>
                <div className="min-w-0">
                    <MetricCard
                        label="Jumlah Catatan"
                        value={formatNumber(summary.total_data || 0)}
                        helper="Riwayat pelanggaran tercatat"
                        icon="bi-list-check"
                        tone="warning"
                    />
                </div>
            </div>

            <DataTable
                title="Poin Pelanggaran"
                data={visibleRows}
                loading={loading}
                columns={columns}
                meta={meta}
                emptyText="Belum ada poin pelanggaran."
                onPageChange={setPage}
                onPageSizeChange={(value) => {
                    if (PAGE_SIZE_OPTIONS.includes(value)) {
                        setPerPage(value);
                        setPage(1);
                    }
                }}
                onRowClick={(item) => showDetail(item)}
            />

            <DetailModal
                show={Boolean(detail)}
                onClose={() => setDetail(null)}
                title="Detail Poin Pelanggaran"
                sections={detailSections}
            />
        </div>
    );
};

export default SiswaPoinPelanggaranPage;
