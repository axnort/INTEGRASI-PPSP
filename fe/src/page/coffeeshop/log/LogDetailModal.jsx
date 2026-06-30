import { useEffect, useState } from "react";
import DataTable from "../../../components/ui/DataTable";
import Modal from "../../../components/ui/Modal";
import { getAccessLogDetailRequest, unwrapIndexedResponse } from "../../../api/coffeeshop/audit-log-api";
import SearchInput from "../../../components/ui/SearchInput";
import Badge from "../../../components/ui/Badge";
import FormInput from "../../../components/ui/FormInput";
import Button from "../../../components/ui/Button";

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

function LogDetailModal({logId, selectedData, onClose}) {
    const [data, setData] = useState([]);

    // searching
    const [filter, setFilter] = useState("");

    // date filter
    const [eventFrom, setEventFrom] = useState("");
    const [eventTo, setEventTo] = useState("");

    // pagination
    const [meta, setMeta] = useState({});
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);

    useEffect(() => {
        const fetchData = async () => {
            const response = await getAccessLogDetailRequest(logId, {
                page,
                perPage,
                filter,
                dateFilters: {
                    event_time_from: eventFrom,
                    event_time_to: eventTo,
                },
            })
            const { rows: responseData, meta: paginationData } = unwrapIndexedResponse(response);

            setData(responseData);
            setMeta(paginationData);
        }

        if (logId) {
            fetchData();
        }
    }, [logId, filter, eventFrom, eventTo, page, perPage]);

    const getRowNumber = (idx) => {
        const currPage =
            meta?.current_page || page;

        return (
            (currPage - 1) * perPage +
            idx +
            1
        );
    };

    // Columns
    const columns = [
        {
            key: "row_number",
            label: "#",
            sortable: false,
            align: "center",
            render: (_, __, idx) => getRowNumber(idx)
        },
        {
            key: "activity_name",
            label: "Nama Aktivitas",
            render: (val) => {
                let variant = "secondary";

                const text = String(val).toUpperCase();

                if (text.includes("CREATE")) {
                    variant = "primary";
                } else if (text.includes("DELETE")) {
                    variant = "danger";
                } else if (text.includes("UPDATE")) {
                    variant = "success";
                } else if (text.includes("VIEW")) {
                    variant = "warning";
                } else if (text.includes("READ")) {
                    variant = "warning";
                }

                return (
                    <Badge variant={variant}>
                        {val}
                    </Badge>
                );
            }
        },
        {
            key: "event_time",
            label: "Waktu Kejadian",
            render: (val) => formatDateTime(val)
        },
        {
            key: "related_data",
            label: "Data Terkait",
            render: (val) => <Badge>{val}</Badge>
        },
        {
            key: "activity_description",
            label: "Deskripsi Kejadian"
        }
    ];

    return (
        <div>
            <Modal
                title={`Detail Aktivitas ${selectedData?.karyawan?.nama_karyawan || selectedData?.username || "Sesi"}`}
                isOpen={true}
                onClose={onClose}
                footer={
                    <Button onClick={onClose} variant="outline">Tutup</Button>
                }
                size="xl"
            >
                <div className="bg-light p-3 shadow-sm border-0 mb-3 rounded-md">
                    <div className="">
                        <h5 className="mb-0 fw-bold px-3">
                            Informasi Sesi
                        </h5>
                        <hr className="text-secondary" />
                    </div>

                    <div className="p-3">
                        <div className="flex flex-wrap">
                            <div className="flex-1">
                                <div>
                                    <div className="text-muted small">
                                        Nama / Username
                                    </div>
                                    <div className="fw-bold">
                                        {selectedData?.karyawan?.nama_karyawan || selectedData?.username || "-"} / {selectedData?.username || "-"}
                                    </div>
                                </div>

                                <div>
                                    <div className="text-muted small">
                                        Role
                                    </div>
                                    <div className="fw-bold">
                                        {selectedData?.role || "-"}
                                    </div>
                                </div>
                            </div>

                            <div className="flex-1">
                                <div>
                                    <div className="text-muted small">
                                        Login
                                    </div>
                                    <div className="fw-bold">
                                        {formatDateTime(
                                            selectedData?.start_login
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <div className="text-muted small">
                                        Logout
                                    </div>
                                    <div className="fw-bold">
                                        {formatDateTime(
                                            selectedData?.end_login
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <DataTable
                    title="Detail Sesi"
                    columns={columns}
                    data={data}
                    searchActions={
                        <SearchInput
                            value={filter}
                            onChange={(val) => setFilter(val)}
                        />
                    }
                    headerActions={
                        <div className="flex flex-wrap gap-2">
                            <FormInput type="datetime-local" value={eventFrom} onChange={(e) => setEventFrom(e.target.value)} wrapperClassName="" />
                            <FormInput type="datetime-local" value={eventTo} onChange={(e) => setEventTo(e.target.value)} wrapperClassName="" />
                        </div>
                    }
                    meta={meta}
                    onPageChange={(page) => {setPage(page)}}
                    onPageSizeChange={(size) => {setPerPage(size)}}
                >
                    
                </DataTable>
            </Modal>
        </div>
    )
}

export default LogDetailModal;
