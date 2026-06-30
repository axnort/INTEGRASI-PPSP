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

const icons = {
  dashboard: icon("M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"),
  building: icon("M3 21h18M5 21V7l8-4v18M19 21V11l-6-4M9 9h1m-1 4h1m-1 4h1m6-4h1m-1 4h1"),
  box: icon("M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"),
  swap: icon("M7 7h11m0 0l-4-4m4 4l-4 4M17 17H6m0 0l4 4m-4-4l4-4"),
  report: icon("M9 17v-6m4 6V7m4 10v-4M5 21h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2z"),
  settings: icon("M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"),
};

export const menuSarpras = [
  {
    name: "Dashboard",
    path: "/sarpras/dashboard",
    requiredMenu: "sarpras_dashboard_read",
    description: "Ringkasan data inventaris, peminjaman, transaksi, dan aktivitas Sarpras.",
    icon: icons.dashboard,
    breadcrumb: [
      { name: "Dashboard Sarpras", path: null },
    ],
  },
  {
    name: "Daftar Fasilitas",
    path: "/sarpras/daftar-fasilitas",
    requiredMenu: "sarpras_fasilitas_read",
    description: "Daftar fasilitas sekolah yang dapat dilihat pengguna.",
    icon: icons.building,
    breadcrumb: [
      { name: "Daftar Fasilitas", path: null },
    ],
  },
  {
    name: "Master Sarpras",
    requiredMenu: null,
    description: "Pengelolaan data master aset, kategori barang, dan ruangan.",
    icon: icons.building,
    children: [
      {
        name: "Data Aset",
        path: "/sarpras/data-aset",
        requiredMenu: "sarpras_inventaris_read",
        description: "Kelola data inventaris, kode QR, kondisi aset, dan lokasi penempatan.",
        breadcrumb: [
          { name: "Dashboard", path: "/dashboard" },
          { name: "Master Sarpras", path: "#" },
          { name: "Data Aset", path: null },
        ],
      },
      {
        name: "Kategori Barang",
        path: "/sarpras/kategori",
        requiredMenu: "sarpras_kategori_read",
        description: "Kelola kategori barang untuk klasifikasi inventaris.",
        breadcrumb: [
          { name: "Dashboard", path: "/dashboard" },
          { name: "Master Sarpras", path: "#" },
          { name: "Kategori Barang", path: null },
        ],
      },
      {
        name: "Ruangan",
        path: "/sarpras/ruangan",
        requiredMenu: "sarpras_ruangan_read",
        description: "Kelola data ruangan dan kapasitas fasilitas sekolah.",
        breadcrumb: [
          { name: "Dashboard", path: "/dashboard" },
          { name: "Master Sarpras", path: "#" },
          { name: "Ruangan", path: null },
        ],
      },
      {
        name: "Ref Pembelian",
        path: "/sarpras/ref-pembelian",
        requiredMenu: "sarpras_pembelian_read",
        description: "Kelola referensi pembelian inventaris yang terhubung dengan COA Keuangan.",
        breadcrumb: [
          { name: "Dashboard", path: "/dashboard" },
          { name: "Master Sarpras", path: "#" },
          { name: "Ref Pembelian", path: null },
        ],
      },
    ],
  },
  {
    name: "Transaksi Sarpras",
    requiredMenu: null,
    description: "Peminjaman, pembelian, mutasi, pengecekan, dan penjualan aset.",
    icon: icons.swap,
    children: [
      {
        name: "Peminjaman Inventaris",
        path: "/sarpras/peminjaman/buat",
        requiredMenu: "sarpras_peminjaman_create",
        hideForRoles: ["s"],
        description: "Kelola proses peminjaman inventaris dan ruangan.",
        breadcrumb: [
          { name: "Dashboard", path: "/dashboard" },
          { name: "Transaksi Sarpras", path: "#" },
          { name: "Peminjaman Inventaris", path: null },
        ],
      },
      {
        name: "Daftar Peminjaman",
        path: "/sarpras/peminjaman/daftar",
        requiredMenu: "sarpras_peminjaman_read",
        hideForRoles: ["s"],
        description: "Lihat, ubah, validasi, dan unduh surat peminjaman.",
        breadcrumb: [
          { name: "Dashboard", path: "/dashboard" },
          { name: "Transaksi Sarpras", path: "#" },
          { name: "Daftar Peminjaman", path: null },
        ],
      },
      {
        name: "Pembelian Inventaris",
        path: "/sarpras/pembelian-inventaris",
        requiredMenu: "sarpras_pembelian_read",
        description: "Kelola transaksi pembelian inventaris dan pencatatan aset baru.",
        breadcrumb: [
          { name: "Dashboard", path: "/dashboard" },
          { name: "Transaksi Sarpras", path: "#" },
          { name: "Pembelian Inventaris", path: null },
        ],
      },
      {
        name: "Mutasi Inventaris",
        path: "/sarpras/mutasi",
        requiredMenu: "sarpras_mutasi_read",
        description: "Kelola perpindahan inventaris antar ruangan.",
        breadcrumb: [
          { name: "Dashboard", path: "/dashboard" },
          { name: "Transaksi Sarpras", path: "#" },
          { name: "Mutasi Inventaris", path: null },
        ],
      },
      {
        name: "Laporan Kerusakan",
        path: "/sarpras/laporan-kerusakan",
        requiredMenu: "sarpras_kerusakan_read",
        description: "Kelola laporan kerusakan aset dan tindak lanjutnya.",
        breadcrumb: [
          { name: "Dashboard", path: "/dashboard" },
          { name: "Transaksi Sarpras", path: "#" },
          { name: "Laporan Kerusakan", path: null },
        ],
      },
      {
        name: "Stock Opname",
        path: "/sarpras/stock-opname",
        requiredMenu: "sarpras_stock_opname_read",
        description: "Pengecekan stok dan kondisi fisik inventaris.",
        breadcrumb: [
          { name: "Dashboard", path: "/dashboard" },
          { name: "Transaksi Sarpras", path: "#" },
          { name: "Stock Opname", path: null },
        ],
      },
      {
        name: "Penjualan Aset",
        path: "/sarpras/penjualan-aset",
        requiredMenu: "sarpras_penjualan_read",
        description: "Kelola pengajuan penjualan aset.",
        breadcrumb: [
          { name: "Dashboard", path: "/dashboard" },
          { name: "Transaksi Sarpras", path: "#" },
          { name: "Penjualan Aset", path: null },
        ],
      },
    ],
  },
  {
    name: "Laporan Sarpras",
    requiredMenu: null,
    description: "Laporan modul Sarpras.",
    icon: icons.report,
    children: [
      {
        name: "Laporan",
        path: "/sarpras/laporan",
        requiredMenu: "sarpras_laporan_read",
        description: "Cetak dan ekspor laporan sarana prasarana.",
        breadcrumb: [
          { name: "Dashboard", path: "/dashboard" },
          { name: "Laporan Sarpras", path: "#" },
          { name: "Laporan", path: null },
        ],
      },
    ],
  },
];

export const sarprasMenu = menuSarpras;
