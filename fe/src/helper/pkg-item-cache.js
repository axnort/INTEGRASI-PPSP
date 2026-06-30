const PKG_ITEM_CACHE_KEY = "pkg_master_items_cache";

const normalizePkgItems = (items = []) =>
    items
        .map((item) => ({
            id_mst_pkg: item?.id_mst_pkg,
            nama_kompetensi_pkg: item?.nama_kompetensi_pkg || "",
            jenis_kompetensi_pkg: item?.jenis_kompetensi_pkg || "",
            bobot_kompetensi_pkg: item?.bobot_kompetensi_pkg ?? 0,
            is_delete: item?.is_delete ?? 0,
        }))
        .filter((item) => item.id_mst_pkg);

export const readCachedPkgItems = () => {
    try {
        const rawValue = localStorage.getItem(PKG_ITEM_CACHE_KEY);
        if (!rawValue) return [];

        const parsedValue = JSON.parse(rawValue);
        if (!Array.isArray(parsedValue)) return [];

        return normalizePkgItems(parsedValue);
    } catch {
        return [];
    }
};

export const writeCachedPkgItems = (items = []) => {
    try {
        const normalizedItems = normalizePkgItems(items);
        localStorage.setItem(PKG_ITEM_CACHE_KEY, JSON.stringify(normalizedItems));
    } catch {
        // Ignore storage errors and keep app usable.
    }
};

