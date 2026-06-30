import { useCallback, useMemo, useState } from 'react';
import { useDebouncedValue } from './useDebouncedValue';

const DEFAULT_SORT = { key: '', dir: '' };

export const useServerTable = ({
    initialPage = 1,
    initialSearch = '',
    initialSort = DEFAULT_SORT,
    initialLimit = 10,
    debounceMs = 300,
} = {}) => {
    const [page, setPage] = useState(initialPage);
    const [search, setSearchState] = useState(initialSearch);
    const [sort, setSort] = useState(initialSort);
    const [limit, setLimitState] = useState(initialLimit);

    const debouncedSearch = useDebouncedValue(search, debounceMs);
    const normalizedSearch = useMemo(() => debouncedSearch.trim(), [debouncedSearch]);

    const setSearch = useCallback((nextValue) => {
        const value = typeof nextValue === 'object' && nextValue?.target
            ? nextValue.target.value
            : nextValue;

        setSearchState(String(value ?? ''));
        setPage(initialPage);
    }, [initialPage]);

    const handleSort = useCallback((key, dir) => {
        setSort({ key, dir });
        setPage(initialPage);
    }, [initialPage]);

    const setLimit = useCallback((newLimit) => {
        setLimitState(newLimit);
        setPage(initialPage);
    }, [initialPage]);

    const resetTable = useCallback(() => {
        setPage(initialPage);
        setSearchState(initialSearch);
        setSort(initialSort);
        setLimitState(initialLimit);
    }, [initialPage, initialSearch, initialSort, initialLimit]);

    const buildParams = useCallback((extraParams = {}, options = {}) => {
        const {
            page: overridePage,
            searchKey = 'search',
            sortMap = null,
        } = options;

        const params = {
            ...extraParams,
            page: overridePage ?? page,
            per_page: limit,
        };

        params[searchKey] = normalizedSearch;

        if (sort.key) {
            params.sort_by = sortMap?.[sort.key] || sort.key;
            params.sort_dir = sort.dir;
        }

        return params;
    }, [page, normalizedSearch, sort, limit]);

    return {
        page,
        setPage,
        search,
        setSearch,
        sort,
        setSort,
        limit,
        setLimit,
        debouncedSearch: normalizedSearch,
        handleSort,
        resetTable,
        buildParams,
    };
};
