export const statusBookingOptions = [
    { value: "Menunggu", label: "Menunggu" },
    { value: "Diambil", label: "Diambil" },
    { value: "Dibatalkan", label: "Dibatalkan" },
    { value: "Kadaluwarsa", label: "Kadaluwarsa" },
];

export const getBookingStatusLabel = (status) => {
    const normalizedStatus = String(status || "").trim().toLowerCase();

    if (["diambil", "taken", "selesai"].includes(normalizedStatus)) return "Diambil";
    if (["dibatalkan", "batal", "canceled", "cancelled"].includes(normalizedStatus)) return "Dibatalkan";
    if (["kadaluwarsa", "expired"].includes(normalizedStatus)) return "Kadaluwarsa";

    return "Menunggu";
};

export const getBookingStatusBadgeClass = (status) => {
    const label = getBookingStatusLabel(status);

    if (label === "Diambil") return "bg-[#2F855A] text-white";
    if (label === "Dibatalkan") return "bg-[#DC2626] text-white";
    if (label === "Kadaluwarsa") return "bg-[#D97706] text-white";

    return "bg-[#356AA8] text-white";
};

export const formatBookingDate = (value) => {
    const date = value ? new Date(value) : null;

    return date && !Number.isNaN(date.getTime())
        ? new Intl.DateTimeFormat("id-ID", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Asia/Jakarta",
        }).format(date)
        : "-";
};

export const mapBookingRow = (item = {}) => {
    const siswa = item.siswa ?? item.mst_siswa ?? item.mstSiswa ?? {};
    const copy = item.cp_koleksi ?? item.cpKoleksi ?? {};
    const buku = copy.buku ?? copy.mst_koleksi_buku ?? copy.mstKoleksiBuku ?? {};
    const laporan = copy.laporan ?? copy.mst_koleksi_laporan ?? copy.mstKoleksiLaporan ?? {};
    const idBooking = item.id_tr_booking ?? item.ID_TR_BOOKING ?? item.ID_BOOKING;
    const idCopy = item.id_cp_koleksi ?? item.ID_CP_KOLEKSI ?? copy.id_cp_koleksi ?? copy.ID_CP_KOLEKSI;
    const status = item.status_booking ?? item.STATUS_BOOKING;
    const idLaporan = laporan.id_mst_laporan ?? laporan.ID_MST_LAPORAN ?? copy.id_mst_laporan ?? copy.ID_MST_LAPORAN;

    return {
        id: String(idBooking ?? `booking-${idCopy ?? "unknown"}`),
        idBooking: idBooking ? `BK-${idBooking}` : "-",
        rawIdBooking: idBooking ?? null,
        idCopy: idCopy ? `CP-${idCopy}` : "-",
        memberName: siswa.nama_siswa_tetap ?? siswa.NAMA_SISWA_TETAP ?? "Nama anggota belum tersedia",
        nisn: siswa.nisn_siswa ?? siswa.NISN_SISWA ?? "-",
        noHp: siswa.no_hp_siswa ?? siswa.NO_HP_SISWA ?? "-",
        judulKoleksi:
            buku.judul_koleksi ??
            buku.JUDUL_KOLEKSI ??
            laporan.judul_laporan ??
            laporan.JUDUL_LAPORAN_PKL ??
            (idLaporan ? `Laporan PKL #${idLaporan}` : "-"),
        collectionType: idLaporan ? "laporan" : "buku",
        isbn: buku.isbn ?? buku.ISBN ?? copy.isbn ?? copy.ISBN ?? "-",
        idLaporan: idLaporan ?? "-",
        bookingDate: item.tgl_booking ?? item.TGL_BOOKING ?? null,
        pickupDate: item.waktu_ambil ?? item.WAKTU_AMBIL ?? null,
        statusLabel: getBookingStatusLabel(status),
        rawStatus: status ?? "-",
        raw: item,
    };
};
