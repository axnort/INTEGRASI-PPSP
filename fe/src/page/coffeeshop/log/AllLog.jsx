import { useEffect, useMemo, useState } from "react";
import { getActivityLogsRequest, unwrapIndexedResponse } from "../../../api/coffeeshop/audit-log-api";
import DataTable from "../../../components/ui/DataTable";
import SearchInput from "../../../components/ui/SearchInput";
import ActionMenu from "../../../components/ActionMenu";
import Modal from "../../../components/ui/Modal";
import Button from "../../../components/ui/Button";
import FormInput from "../../../components/ui/FormInput";
import Badge from "../../../components/ui/Badge";

const formatDateTime = (value) => {
    if (!value) return "-";
    const normalized = String(value).replace(" ", "T");
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) return String(value);

    return date.toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
    });
};

function AllLog() {
    const [allLog, setAllLog] = useState([]);

    // Searching
    const [filter, setFilter] = useState("");

    // Date Time Filter
    const [startLogin, setStartLogin] = useState("");
    const [endLogin, setEndLogin] = useState("");

    // Pagination
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [meta, setMeta] = useState({})

    // Detail Modal
    const [detailItem, setDetailItem] = useState([]);
    const [showDetailModal, setShowDetailModal] = useState(false);

    const getRowNumber = (idx) => {
        const currPage = meta?.current_page || page;
        return (
            (currPage - 1) * perPage +
            idx +
            1
        );
    };

    // Define Table Columns
    const columns = useMemo(() => [
        {
            key: "idx",
            label: "#",
            align: "center",
            className: "text-center",
            headerClassName: "text-center",
            sortable: false,
            render: (_, __, idx) =>
                getRowNumber(idx),
        },
        {
            key: "nama_karyawan",
            label: "Username",
            render: (_, row) => <Badge variant="primary">{row.actor_username || row.username || "-"}</Badge>
        },
        {
            key: "nip_karyawan",
            label: "Role",
            render: (_, row) => row.actor_role || row.role || "-"
        },
        {
            key: "event_time",
            label: "Waktu Kejadian",
            render: (val) => <Badge variant="primary">{formatDateTime(val)}</Badge>
        },
        {
            key: "start_login",
            label: "Waktu Login",
            render: (val) => formatDateTime(val)
        },
        {
            key: "end_login",
            label: "Waktu Logout",
            render: (val) => formatDateTime(val)
        },
        {
            key: "activity_description",
            label: "Deskripsi"
        },
        {
                key: "actions",
                label: "Aksi",
                sortable: false,
                align: "center",
                render: (_, item) => (
                    <ActionMenu
                        actions={[
                            {
                                label: "Lihat Detail",
                                onClick: () =>
                                    openDetailModal(item),
                            }
                        ]}
                    />
                ),
            },
    ], [meta?.current_page, page, perPage])

    useEffect(() => {
        const fetchData = async () => {
            const response = await getActivityLogsRequest({
                page,
                perPage,
                filter,
                dateFilters: {
                    start_login: startLogin,
                    end_login: endLogin,
                },
            });
            const { rows, meta: paginationData } = unwrapIndexedResponse(response);
            setAllLog(rows);
            setMeta(paginationData || {});
        }

        fetchData();
    }, [filter, page, perPage, startLogin, endLogin]);

    const openDetailModal = (item) => {
        setDetailItem(item);
        setShowDetailModal(true);
    }

    return (
        <div>
            <DataTable
                title="Seluruh Log"
                columns={columns}
                data={allLog}
                meta={meta}
                onPageChange={(page) => setPage(page)}
                onPageSizeChange={(size) => setPerPage(size)}
                searchActions={
                    <SearchInput 
                        value={filter}
                        onChange={(val) => setFilter(val)}
                    />
                }
                headerActions={
                    <div className="flex flex-wrap gap-2">
                        <FormInput type="datetime-local" value={startLogin} onChange={(e) => setStartLogin(e.target.value)} wrapperClassName=""/>
                        <FormInput type="datetime-local" value={endLogin} onChange={(e) => setEndLogin(e.target.value)} wrapperClassName=""/>
                    </div>
                }
            >

            </DataTable>

            <Modal
                title="Detail Log"
                isOpen={showDetailModal}
                onClose={() => setShowDetailModal(false)}
                footer={
                    <Button variant="outline" onClick={() => setShowDetailModal(false)}>
                        Tutup
                    </Button>
                }
            >
                <div className="container-fluid">
                    {Object.entries(detailItem || {}).map(([key, value]) => (
                        <div
                            key={key}
                            className="row py-2 border-bottom"
                        >
                            <div className="col-4 fw-bold text-capitalize">
                                {key.replaceAll("_", " ")}
                            </div>

                            <div className="col-8">
                                {value === null || value === ""
                                    ? "-"
                                    : String(value)}
                            </div>
                        </div>
                    ))}
                </div>
            </Modal>
        </div>
    )
}

export default AllLog;
