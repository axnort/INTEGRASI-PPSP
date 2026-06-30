import { useCallback, useEffect, useState } from "react";
import { getPresensi } from "../../api/perpustakaan/presensi-api.js";

export default function usePresensi(filters) {
    const [debouncedSearch, setDebouncedSearch] = useState(filters.search);
    const [presensi, setPresensi] = useState([]);
    const [pagination, setPagination] = useState({
        currentPage: 1,
        perPage: 10,
        totalRows: 0,
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(filters.search), 350);
        return () => clearTimeout(timer);
    }, [filters.search]);

    const refetchPresensi = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const payload = await getPresensi({
                tanggal: filters.tanggal,
                sort_by: filters.sort_by,
                sort_direction: filters.sort_direction,
                page: filters.page,
                per_page: filters.per_page,
                id_kelas: filters.id_kelas,
                search: debouncedSearch,
            });
            const responseData = payload?.data ?? payload;
            const pageData = Array.isArray(responseData) ? null : responseData;

            setPresensi(Array.isArray(responseData) ? responseData : pageData?.data ?? []);
            setPagination({
                currentPage: pageData?.current_page ?? 1,
                perPage: pageData?.per_page ?? filters.per_page,
                totalRows: pageData?.total ?? (Array.isArray(responseData) ? responseData.length : 0),
            });
        } catch (requestError) {
            setError(requestError);
            setPresensi([]);
        } finally {
            setLoading(false);
        }
    }, [
        debouncedSearch,
        filters.tanggal,
        filters.sort_by,
        filters.sort_direction,
        filters.page,
        filters.per_page,
        filters.id_kelas,
    ]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        refetchPresensi();
    }, [refetchPresensi]);

    return { presensi, pagination, loading, error, refetchPresensi };
}
