import { createElement } from "react";

const icon = (path) => createElement(
    "svg",
    {
        className: "w-5 h-5",
        fill: "none",
        viewBox: "0 0 24 24",
        stroke: "currentColor",
    },
    createElement("path", {
        strokeLinecap: "round",
        strokeLinejoin: "round",
        strokeWidth: 2,
        d: path,
    }),
);

export const PERPUSTAKAAN_MENU_ITEMS = [
    {
        name: "Dashboard",
        path: "/perpustakaan/dashboard-perpustakaan",
        requiredMenu: "dashboard_perpustakaan_read",
        description: "Ringkasan aktivitas perpustakaan.",
        icon: icon("M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"),
    },
    {
        name: "Presensi",
        path: "/perpustakaan/presensi",
        requiredMenu: "presensi_pemustaka_manage",
        description: "Kelola kunjungan perpustakaan.",
        icon: icon("M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 00-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"),
    },
    {
        name: "Booking",
        path: "/perpustakaan/booking",
        requiredMenu: "booking_buku_manage",
        description: "Kelola booking koleksi perpustakaan.",
        icon: icon("M8 4h10a2 2 0 012 2v14l-5-3-5 3V6a2 2 0 00-2-2zm0 0H6a2 2 0 00-2 2v14l4-2.4"),
    },
    {
        name: "Peminjaman",
        path: "/perpustakaan/peminjaman",
        requiredMenu: "peminjaman_manage",
        description: "Kelola transaksi peminjaman koleksi perpustakaan.",
        icon: icon("M8 6h11M8 10h11M8 14h7M5 6h.01M5 10h.01M5 14h.01M5 18h.01M8 18h5m4-2v6m3-3h-6"),
    },
    {
        name: "Pengembalian",
        path: "/perpustakaan/pengembalian",
        requiredMenu: "pengembalian_manage",
        description: "Kelola transaksi pengembalian koleksi perpustakaan.",
        icon: icon("M9 14l-4-4m0 0l4-4m-4 4h11a4 4 0 010 8h-1m-7 0h7"),
    },
    {
        name: "Kategori Buku",
        path: "/perpustakaan/kategori-buku",
        requiredMenu: "kategori_buku_manage",
        description: "Kelola kategori dan klasifikasi koleksi buku.",
        icon: icon("M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z"),
    },
    {
        name: "Manajemen Buku",
        path: "/perpustakaan/manajemen-buku",
        requiredMenu: "buku_manage",
        description: "Kelola data buku dan copy koleksi perpustakaan.",
        icon: icon("M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"),
    },
    {
        name: "Repository Laporan PKL",
        path: "/perpustakaan/repository-laporan-pkl",
        requiredMenu: "buku_manage",
        description: "Kelola koleksi laporan PKL dan copy laporan perpustakaan.",
        icon: icon("M7 8h10M7 12h10M7 16h6M5 4h10l4 4v12a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z"),
    },
    {
        name: "Pemusnahan Buku",
        path: "/perpustakaan/pemusnahan-buku",
        requiredMenu: "pemusnahan_buku_manage",
        description: "Catat pemusnahan koleksi rusak atau hilang.",
        icon: icon("M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3m-8 0h10"),
    },
];
