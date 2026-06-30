import { createElement } from "react";


const svgIcon = (path) => createElement(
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

export const COFFEESHOP_MENU_ITEMS = [
    {
        name: "Dashboard",
        path: "/coffeeshop/dashboard",
        requiredMenu: "dashboard_coffeeshop_read",
        description: "Ringkasan modul operasional Coffee Shop dan akses role aktif.",
        icon: svgIcon("M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"),
        breadcrumb: [
            { name: "Dashboard", path: "/dashboard" },
            { name: "Coffee Shop", path: "#" },
            { name: "Dashboard", path: null },
        ],
    },
    {
        name: "Presensi",
        path: "/coffeeshop/presensi",
        requiredMenu: "presensi_coffeeshop_manage",
        description: "Pantau presensi operasional Coffee Shop untuk siswa, waiter, dan petugas lainnya.",
        icon: svgIcon("M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"),
        breadcrumb: [
            { name: "Dashboard", path: "/dashboard" },
            { name: "Coffee Shop", path: "#" },
            { name: "Presensi", path: null },
        ],
    },
    {
        name: "Daftar Presensi",
        path: "/coffeeshop/presensi/daftar",
        requiredMenu: "presensi_coffeeshop_list",
        description: "Lihat daftar kehadiran siswa yang bertugas di Coffee Shop.",
        icon: svgIcon("M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"),
        breadcrumb: [
            { name: "Dashboard", path: "/dashboard" },
            { name: "Coffee Shop", path: "#" },
            { name: "Daftar Presensi", path: null },
        ],
    },
    {
        name: "Pesanan",
        requiredMenu: "dashboard_coffeeshop_read",
        description: "Kelola pesanan Dine In dan Pre Order Coffee Shop.",
        icon: svgIcon("M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"),
        children: [
            {
                name: "Dine In",
                path: "/coffeeshop/penyerahan-pesanan",
                requiredMenu: "dashboard_coffeeshop_read",
                description: "Kelola pesanan Dine In Coffee Shop.",
            },
            {
                name: "Pre Order",
                path: "/coffeeshop/pre-order",
                requiredMenu: "dashboard_coffeeshop_read",
                description: "Kelola pesanan Pre Order Coffee Shop.",
            },
        ],
    },
    {
        name: "Resep & Menu",
        requiredMenu: "menu_coffeeshop_manage",
        description: "Kelola daftar resep dan menu operasional Coffee Shop.",
        icon: svgIcon("M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"),
        children: [
            {
                name: "Resep",
                path: "/coffeeshop/resep",
                requiredMenu: "resep_coffeeshop_manage",
                description: "Kelola komposisi bahan baku untuk setiap menu Coffee Shop.",
            },
            {
                name: "Menu",
                path: "/coffeeshop/menu",
                requiredMenu: "menu_coffeeshop_manage",
                description: "Kelola daftar menu operasional Coffee Shop.",
            },
            {
                name: "HPP",
                path: "/coffeeshop/hpp",
                requiredMenu: "resep_coffeeshop_manage",
                description: "Lihat perhitungan harga pokok produksi untuk setiap menu Coffee Shop.",
            },
            {
                name: "Stok Menu",
                path: "/coffeeshop/stok-menu",
                requiredMenu: "stok_menu_coffeeshop_manage",
                description: "Kelola estimasi dan riwayat stok menu Coffee Shop.",
            },
        ],
    },
    {
        name: "Promo & Diskon",
        requiredMenu: "promo_coffeeshop_manage",
        description: "Atur promo bundling dan promo diskon Coffee Shop.",
        icon: svgIcon("M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"),
        children: [
            {
                name: "Promo Bundling",
                path: "/coffeeshop/promo",
                requiredMenu: "promo_coffeeshop_manage",
                description: "Kelola paket promo bundling untuk menu Coffee Shop.",
            },
            {
                name: "Promo Diskon",
                path: "/coffeeshop/diskon",
                requiredMenu: "promo_coffeeshop_manage",
                description: "Kelola promo diskon untuk kampanye penjualan Coffee Shop.",
            },
        ],
    },
    {
        name: "Penilaian",
        requiredMenu: "nilai_kinerja_coffeeshop_manage",
        description: "Lihat dan validasi penilaian kinerja siswa Coffee Shop.",
        icon: svgIcon("M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"),
        children: [
            {
                name: "Daftar Penilaian",
                path: "/coffeeshop/penilaian/daftar",
                requiredMenu: "nilai_kinerja_coffeeshop_manage",
                description: "Lihat daftar penilaian siswa Coffee Shop dan tindak lanjuti statusnya.",
            },
        ],
    },
    {
        name: "Daftar Nilai",
        path: "/coffeeshop/penilaian/daftar-nilai",
        requiredMenu: "nilai_kinerja_coffeeshop_read",
        description: "Lihat daftar nilai kinerja siswa Coffee Shop (hanya baca).",
        icon: svgIcon("M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"),
        breadcrumb: [
            { name: "Dashboard", path: "/dashboard" },
            { name: "Coffee Shop", path: "#" },
            { name: "Daftar Nilai", path: null },
        ],
    },
    {
        name: "Penjadwalan",
        path: "/coffeeshop/jadwal",
        requiredMenu: "jadwal_coffeeshop_manage",
        description: "Kelola jadwal siswa dan guru pendamping operasional Coffee Shop.",
        icon: svgIcon("M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"),
        breadcrumb: [
            { name: "Dashboard", path: "/dashboard" },
            { name: "Coffee Shop", path: "#" },
            { name: "Penjadwalan", path: null },
        ],
    },
    {
        name: "Penjadwalan",
        path: "/coffeeshop/jadwal/lihat",
        requiredMenu: "jadwal_coffeeshop_read",
        description: "Lihat jadwal siswa dan guru pendamping operasional Coffee Shop.",
        icon: svgIcon("M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"),
        breadcrumb: [
            { name: "Dashboard", path: "/dashboard" },
            { name: "Coffee Shop", path: "#" },
            { name: "Lihat Penjadwalan", path: null },
        ],
    },
    {
        name: "Kelola Role",
        path: "/coffeeshop/role",
        requiredMenu: "role_coffeeshop_manage",
        description: "Atur role akses Coffee Shop untuk siswa dan pendamping.",
        icon: svgIcon("M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"),
        breadcrumb: [
            { name: "Dashboard", path: "/dashboard" },
            { name: "Coffee Shop", path: "#" },
            { name: "Kelola Role", path: null },
        ],
    },
    {
        name: "Inventaris",
        requiredMenu: "inventaris_coffeeshop_manage",
        description: "Pantau item inventaris dan riwayat log pemeriksaan area Coffee Shop.",
        icon: svgIcon("M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"),
        children: [
            {
                name: "Data Inventaris",
                path: "/coffeeshop/inventaris",
                requiredMenu: "inventaris_coffeeshop_manage",
                description: "Pantau item inventaris yang dipakai di area Coffee Shop.",
            },
            {
                name: "Log Inventaris",
                path: "/coffeeshop/inventaris/log",
                requiredMenu: "inventaris_coffeeshop_manage",
                description: "Pantau riwayat pemeriksaan dan kondisi inventaris Coffee Shop.",
            },
        ],
    },
    {
        name: "Bahan Baku",
        requiredMenu: "bahan_baku_coffeeshop_manage",
        description: "Kelola stok dan transaksi pembelian bahan baku Coffee Shop.",
        icon: svgIcon("M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"),
        children: [
            {
                name: "Data Bahan Baku",
                path: "/coffeeshop/bahan-baku",
                requiredMenu: "bahan_baku_coffeeshop_manage",
                description: "Kelola stok bahan baku untuk kebutuhan operasional harian.",
            },
            {
                name: "Pembelian Bahan Baku",
                path: "/coffeeshop/bahan-baku/pembelian",
                requiredMenu: "pembelian_bahan_baku_read",
                description: "Lihat detail transaksi pembelian bahan baku Coffee Shop.",
            },
            {
                name: "Penyesuaian Bahan Baku",
                path: "/coffeeshop/bahan-baku/penyesuaian",
                requiredMenu: "bahan_baku_coffeeshop_manage",
                description: "Sesuaikan sisa stok akhir bahan baku Coffee Shop per hari operasional.",
            },
        ],
    },
    {
        name: "Pengeluaran Non Bahan Baku",
        path: "/coffeeshop/pengeluaran",
        requiredMenu: "pengeluaran_coffeeshop_read",
        description: "Catat dan monitor pengeluaran operasional Coffee Shop di luar pembelian bahan baku.",
        icon: svgIcon("M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"),
        breadcrumb: [
            { name: "Dashboard", path: "/dashboard" },
            { name: "Coffee Shop", path: "#" },
            { name: "Pengeluaran Non Bahan Baku", path: null },
        ],
    },
    {
        name: "Laporan Coffee Shop",
        requiredMenu: "laporan_coffeeshop_read",
        description: "Kumpulan laporan keuangan, penjualan, dan kinerja siswa.",
        icon: svgIcon("M9 17v-6m4 6V7m4 10v-4M5 21h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2z"),
        children: [
            {
                name: "Keuangan",
                path: "/coffeeshop/laporan/keuangan",
                requiredMenu: "laporan_coffeeshop_read",
                description: "Laporan keuangan operasional Coffee Shop.",
            },
            {
                name: "Penjualan",
                path: "/coffeeshop/laporan/penjualan",
                requiredMenu: "laporan_coffeeshop_read",
                description: "Laporan penjualan produk and transaksi Coffee Shop.",
            },
            {
                name: "Kinerja Siswa",
                path: "/coffeeshop/laporan/kinerja-siswa",
                requiredMenu: "laporan_coffeeshop_read",
                description: "Rekap kinerja siswa yang bertugas di Coffee Shop.",
            },
        ],
    },
    {
        name: "Log",
        requiredMenu: "dashboard_coffeeshop_read",
        description: "Log riwayat aktivitas seluruh pengguna pada modul Coffee Shop.",
        icon: svgIcon("M13 10V3L4 14h7v7l9-11h-7z"),
        children: [
            {
                name: "Seluruh Log",
                path: "/coffeeshop/log",
                requiredMenu: "dashboard_coffeeshop_read",
                description: "Log riwayat aktivitas seluruh pengguna pada modul Coffee Shop.",
            },
            {
                name: "Seluruh Sesi",
                path: "/coffeeshop/log/sesi",
                requiredMenu: "dashboard_coffeeshop_read",
                description: "Daftar sesi login dan aktivitas terbaru pengguna Coffee Shop.",
            },
            {
                name: "Aktivitas Saya",
                path: "/coffeeshop/log/aktivitas-saya",
                requiredMenu: "dashboard_coffeeshop_read",
                description: "Catatan log aktivitas personal Anda di modul Coffee Shop.",
            },
        ],
    },
];
