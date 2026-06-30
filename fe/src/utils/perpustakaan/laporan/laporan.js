export const initialLaporanForm = {
    idPklSiswa: "",
    jumlahCopy: "1",
    isDelete: false,
};

export const initialCopyLaporanForm = {
    statusBuku: "Tersedia",
    jumlahCopy: "0",
};

export const laporanStatusOptions = [
    { value: "", label: "Semua Status" },
    { value: "tersedia", label: "Tersedia" },
    { value: "kosong", label: "Kosong" },
];

export const copyLaporanStatusOptions = [
    "Tersedia",
    "Dipinjam",
    "Tidak Tersedia",
    "Rusak",
    "Hilang",
];

const boolValue = (value) => value === true || value === 1 || value === "1";

export const mapLaporanRow = (row = {}) => {
    const pkl = row.pkl_siswa ?? row.PKL_SISWA ?? row.pklSiswa ?? {};
    const isDelete = boolValue(row.is_delete ?? row.IS_DELETE);
    const availableCopy = Number(row.available_copy_count ?? 0);
    const totalCopy = Number(row.total_copy_count ?? 0);
    const statusLabel = availableCopy > 0 ? "Tersedia" : "Kosong";

    return {
        id: row.id_mst_laporan ?? row.ID_MST_LAPORAN ?? "",
        reportId: row.id_mst_laporan ?? row.ID_MST_LAPORAN ?? "",
        idPklSiswa: row.id_pkl_siswa ?? row.ID_PKL_SISWA ?? pkl.id_pkl_siswa ?? "",
        title: row.judul_laporan ?? row.JUDUL_LAPORAN ?? pkl.judul_laporan_pkl ?? "-",
        statusPkl: pkl.status_pkl_siswa ?? pkl.STATUS_PKL_SISWA ?? row.keterangan_laporan ?? "",
        nilaiPkl: pkl.nilai_pkl ?? pkl.NILAI_PKL ?? "",
        reportUrl: pkl.link_laporan_pkl ?? pkl.LINK_LAPORAN_PKL ?? "",
        mapUrl: pkl.link_gambar_map ?? pkl.LINK_GAMBAR_MAP ?? "",
        idCopy: row.id_cp_koleksi ?? row.ID_CP_KOLEKSI ?? "",
        statusBuku: row.status_buku ?? row.STATUS_BUKU ?? "",
        availableCopy,
        totalCopy,
        isDelete,
        statusLabel,
        raw: row,
    };
};

export const mapCopyLaporanRow = (row = {}) => ({
    idCpKoleksi: row.id_cp_koleksi ?? row.ID_CP_KOLEKSI ?? "",
    idMstLaporan: row.id_mst_laporan ?? row.ID_MST_LAPORAN ?? "",
    statusBuku: row.status_buku ?? row.STATUS_BUKU ?? "",
    copyKe: row.copy_ke ?? row.COPY_KE ?? "",
});

export const mapPklOption = (row = {}) => {
    const value = row.id_pkl_siswa ?? row.ID_PKL_SISWA ?? "";
    const title = row.judul_laporan_pkl ?? row.JUDUL_LAPORAN_PKL ?? "-";
    const name = row.nama_siswa ?? row.NAMA_SISWA ?? "";

    return {
        value: String(value),
        label: `${value || "-"} - ${title}${name ? ` (${name})` : ""}`,
        raw: row,
    };
};

export const buildLaporanPayload = (form = {}) => ({
    ID_PKL_SISWA: Number(form.idPklSiswa),
    JUMLAH_COPY: Number(form.jumlahCopy || 1),
    IS_DELETE: form.isDelete ? 1 : 0,
});

export const buildUpdateLaporanPayload = (form = {}) => ({
    IS_DELETE: form.isDelete ? 1 : 0,
});

export const formFromLaporanRow = (row = {}) => ({
    idPklSiswa: String(row.idPklSiswa ?? ""),
    jumlahCopy: "1",
    isDelete: Boolean(row.isDelete),
});

export const getLaporanValidationMessage = (form = {}, mode = "create") => {
    if (mode === "create" && !String(form.idPklSiswa || "").trim()) {
        return "Data PKL siswa wajib dipilih.";
    }

    if (mode === "create") {
        const statusPkl = String(form.selectedPklStatus || "").trim().toLowerCase();

        if (statusPkl && statusPkl !== "laporan terverifikasi") {
            return "Laporan hanya bisa ditambahkan jika status PKL siswa sudah Laporan Terverifikasi.";
        }
    }

    const jumlahCopy = Number(form.jumlahCopy || 0);

    if (mode === "create" && (!Number.isInteger(jumlahCopy) || jumlahCopy < 1)) {
        return "Jumlah copy laporan minimal 1.";
    }

    return "";
};
