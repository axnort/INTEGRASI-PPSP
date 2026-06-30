import { createElement } from "react";
import { 
    LayoutDashboard, 
    Calculator, 
    CreditCard, 
    LineChart, 
    Package, 
    ShieldCheck, 
    Settings 
} from "lucide-react";

const lucideIcon = (IconComponent) => createElement(IconComponent, { className: "w-5 h-5", strokeWidth: 2 });

export const KEUANGAN_MENU_ITEMS = [
    {
        name: "Dashboard",
        requiredMenu: null,
        description: "Ringkasan data keuangan, realisasi RKT, dan kondisi kas.",
        icon: lucideIcon(LayoutDashboard),
        children: [
            { name: "Kondisi Keuangan", path: "/keuangan/dashboard-keuangan", requiredMenu: "dashboard_keuangan_read" },
            { name: "Realisasi RKT", path: "/keuangan/dashboard-rkt", requiredMenu: "dashboard_rkt_read" },
        ]
    },
    {
        name: "Perencanaan & Anggaran",
        requiredMenu: null,
        description: "Modul perencanaan keuangan dan anggaran.",
        icon: lucideIcon(Calculator),
        children: [
            { name: "Tahun Anggaran", path: "/keuangan/tahun-anggaran", requiredMenu: "tahun_anggaran_read" },
            // { name: "Tahun Akademik", path: "/keuangan/tahun-akademik", requiredMenu: "tahun_akademik_read" },
            { name: "Chart of Account", path: "/keuangan/coa", requiredMenu: "coa_read" },
            { name: "Jenis Tarif", path: "/keuangan/jenis-tarif", requiredMenu: "jenis_tarif_read" },
            { name: "Data Tarif", path: "/keuangan/tarif", requiredMenu: "tarif_read" },
            { name: "RKA", path: "/keuangan/susun-rka", requiredMenu: "rka_read" },
            { name: "Kegiatan", path: "/keuangan/kegiatan", requiredMenu: "kegiatan_read" },
            { name: "RKT", path: "/keuangan/susun-rkt", requiredMenu: "rkt_read" },
            { name: "Evaluasi RKT", path: "/keuangan/evaluasi-rkt", requiredMenu: "evaluasi_rkt_read" },
            { name: "Sumber Dana", path: "/keuangan/sumber-dana", requiredMenu: "sumber_dana_read" },
            { name: "FPD", path: "/keuangan/fpd", requiredMenu: "fpd_read" },
        ],
    },
    {
        name: "Keuangan",
        requiredMenu: null,
        description: "Transaksi dan pencatatan keuangan harian.",
        icon: lucideIcon(CreditCard),
        children: [
            { name: "Penerimaan", path: "/keuangan/pencatatan-penerimaan", requiredMenu: "penerimaan_read" },
            { name: "Kelola Tagihan", path: "/keuangan/kelola-tagihan", requiredMenu: "tagihan_siswa_create" },
            { name: "Bayar Tagihan", path: "/keuangan/bayar-tagihan-siswa", requiredMenu: "tagihan_siswa_bayar" },
            { name: "Jenis Tagihan", path: "/keuangan/jenis-tagihan", requiredMenu: "jenis_tagihan_read" },
            { name: "Metode Pembayaran", path: "/keuangan/jenis-pembayaran", requiredMenu: "metode_pembayaran_read" },
        ],
    },
    {
        name: "Laporan Keuangan",
        requiredMenu: null,
        description: "Laporan kas, RKAS, dan laporan yayasan.",
        icon: lucideIcon(LineChart),
        children: [
            { name: "Kas Masuk (KM)", path: "/keuangan/laporan-km", requiredMenu: "laporan_km_read" },
            { name: "Kas Keluar (KK)", path: "/keuangan/laporan-kk", requiredMenu: "laporan_kk_read" },
            { name: "RKAS", path: "/keuangan/laporan-rkas", requiredMenu: "laporan_rkas_read" },
            { name: "Lap. Yayasan", path: "/keuangan/laporan-yayasan", requiredMenu: "laporan_yayasan_export" },
            { name: "Lap Kas Umum", path: "/keuangan/laporan-kas-umum", requiredMenu: "laporan_kas_umum_read" },
        ],
    },
    // {
    //     name: "Inventaris",
    //     requiredMenu: null,
    //     description: "Kelola aset dan inventaris.",
    //     icon: lucideIcon(Package),
    //     children: [
    //         { name: "Inventaris", path: "/keuangan/inventaris", requiredMenu: "inventaris_read" },
    //     ],
    // },
    {
        name: "Verifikasi Keuangan",
        requiredMenu: null,
        description: "Verifikasi dokumen dan transaksi keuangan.",
        icon: lucideIcon(ShieldCheck),
        children: [
            { name: "Verifikasi RKA", path: "/keuangan/verifikasi-rka", requiredMenu: "rka_verify" },
            { name: "Verifikasi RKT", path: "/keuangan/verifikasi-rkt", requiredMenu: "rkt_verify" },
            { name: "Verifikasi FPD", path: "/keuangan/verifikasi-fpd", requiredMenu: "fpd_verify" },
            { name: "Verifikasi Pembayaran", path: "/keuangan/verifikasi-pembayaran-siswa", requiredMenu: "tagihan_siswa_verify" },
            { name: "Verifikasi Evaluasi RKT", path: "/keuangan/verifikasi-evaluasi-rkt", requiredMenu: "evaluasi_rkt_verify" },
        ],
    },
    {
        name: "Administrasi Keuangan",
        requiredMenu: null,
        description: "Pengaturan referensi administrasi keuangan.",
        icon: lucideIcon(Settings),
        children: [
            { name: "Ref Penerimaan", path: "/keuangan/ref-penerimaan", requiredMenu: "ref_penerimaan_read" },
            { name: "Penjaminan Mutu", path: "/keuangan/ref-penjaminan-mutu", requiredMenu: "ref_pm_read" },
        ],
    },
];
