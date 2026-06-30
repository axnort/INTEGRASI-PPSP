import { createElement } from "react";

const icons = (className) => createElement("i", { className });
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
const dashboardIcon = icon("M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6");

export const KURIKULUM_MENU_ITEMS = [
    {
        name: "Dashboard Waka Kurikulum",
        path: "/kurikulum/dashboard/waka-kurikulum",
        requiredMenu: "dashboard_waka_read",
        description: "Pantau ringkasan beban mengajar, distribusi siswa, dan kelengkapan administrasi guru.",
        icon: dashboardIcon,
        breadcrumb: [
            { name: "Dashboard Waka Kurikulum", path: null },
        ],
    },
    {
        name: "Dashboard Guru Mapel",
        path: "/kurikulum/dashboard/guru-mapel",
        requiredMenu: "dashboard_guru_read",
        description: "Lihat ringkasan mapel yang diampu, ATP, lesson plan, dan hasil belajar siswa.",
        icon: dashboardIcon,
        breadcrumb: [
            { name: "Dashboard Guru Mapel", path: null },
        ],
    },
    {
        name: "Dashboard Wali Kelas",
        path: "/kurikulum/dashboard/wali-kelas",
        requiredMenu: "dashboard_wali_read",
        description: "Pantau kelas wali, komposisi siswa, dan performa akademik per semester.",
        icon: dashboardIcon,
        breadcrumb: [
            { name: "Dashboard Wali Kelas", path: null },
        ],
    },
    {
        name: "Dashboard Koordinator PKL",
        path: "/kurikulum/dashboard/koordinator-pkl",
        requiredMenu: "dashboard_pkl_read",
        description: "Ringkasan mitra PKL, penempatan siswa, dan progres penilaian PKL.",
        icon: dashboardIcon,
        breadcrumb: [
            { name: "Dashboard Koordinator PKL", path: null },
        ],
    },
    {
        name: "Dashboard Kepsek",
        path: "/kurikulum/dashboard/kepsek",
        requiredMenu: "dashboard_kepsek_read",
        description: "Pantau ringkasan validasi kurikulum dan lesson plan untuk kepala sekolah.",
        icon: dashboardIcon,
        breadcrumb: [
            { name: "Dashboard Kepsek", path: null },
        ],
    },
    {
        name: "Manajemen Akademik",
        description: "Kelola struktur akademik, kalender, kurikulum, dan jadwal pelajaran.",
        icon: icons("bi bi-journal-bookmark fs-5"),
        children: [
            {
                name: "Tahun Ajaran",
                path: "/kurikulum/tahun-ajaran",
                requiredMenu: "ta_create",
                description: "Kelola daftar tahun ajaran aktif and arsip tahun ajaran sekolah.",
            },
            {
                name: "Kurikulum",
                path: "/kurikulum/kurikulum",
                requiredMenu: "kurikulum_read",
                description: "Kelola data kurikulum, status pengajuan, dan dokumen SK penetapan.",
            },
            {
                name: "Jadwal Pelajaran",
                path: "/kurikulum/jadwal-pelajaran",
                requiredMenu: "jadwal_create",
                description: "Kelola jadwal pelajaran dan relasi mapel pada tiap tahun ajaran.",
            },
            {
                name: "Kelola Kelas",
                path: "/kurikulum/kelas",
                requiredMenu: "kelas_create",
                description: "Kelola data kelas, wali kelas, dan penempatan siswa per kelas.",
            },
            {
                name: "Tambah Plot Wali Kelas",
                path: "/kurikulum/kelas/tambah",
                requiredMenu: "siswa_kelas_create",
                description: "Tambahkan pembagian wali kelas untuk siswa.",
            },
        ],
    },
    {
        name: "Lesson Plan",
        requiredMenu: null,
        description: "Kelola data Lesson Plan mata pelajaran.",
        icon: icons("bi bi-journal-text fs-5"),
        children: [
            {
                name: "Kelola Lesson Plan",
                path: "/kurikulum/kelola-lesson-plan",
                requiredMenu: "lesson_plan_create",
                description: "Kelola data Lesson Plan mata pelajaran.",
            },
            {
                name: "Validasi Lesson Plan",
                path: "/kurikulum/validasi-lesson-plan",
                requiredMenu: "lesson_plan_validate",
                description: "Validasi data Lesson Plan mata pelajaran.",
            },
            {
                name: "Rekap Lesson Plan",
                path: "/kurikulum/rekap-lesson-plan",
                requiredMenu: "rekap_lesson_plan_export",
                description: "Rekap data Lesson Plan mata pelajaran.",
            },
        ],
    },
    {
        name: "Validasi Perangkat Ajar",
        path: "/kurikulum/validasi-perangkat-ajar",
        requiredMenu: "prota_validate",
        description: "Validasi data Perangkat Ajar (Prota, Prosem, KKTP) mata pelajaran.",
        icon: icons("bi bi-check2-all fs-5"),
    },
    {
        name: "Data Akademik",
        requiredMenu: null,
        description: "Kelola data tingkat, program keahlian, konsentrasi, dan mata pelajaran.",
        icon: icons("bi bi-book-half fs-5"),
        children: [
            {
                name: "Tingkat",
                path: "/kurikulum/tingkat",
                requiredMenu: "tingkat_create",
                description: "Kelola data tingkat dan relasinya dengan kelas pembelajaran.",
            },
            {
                name: "Program Keahlian",
                path: "/kurikulum/program-keahlian",
                requiredMenu: "program_keahlian_create",
                description: "Kelola program keahlian dan hubungannya dengan kurikulum aktif.",
            },
            {
                name: "Konsentrasi Keahlian",
                path: "/kurikulum/konsentrasi-keahlian",
                requiredMenu: "konsentrasi_keahlian_create",
                description: "Kelola konsentrasi keahlian di bawah masing-masing program keahlian.",
            },
            {
                name: "Mata Pelajaran",
                path: "/kurikulum/mapel",
                requiredMenu: "mapel_create",
                description: "Kelola mata pelajaran beserta relasinya ke tingkat dan program keahlian.",
            },
            {
                name: "Duplikasi Mapel",
                path: "/kurikulum/mapel/duplikasi",
                requiredMenu: "mapel_duplicate",
                description: "Duplikasi data mata pelajaran ke tahun ajaran tujuan berdasarkan kurikulum aktif.",
            },
        ],
    },
    {
        name: "Siswa",
        requiredMenu: null,
        description: "Kelola data siswa tetap, identitas, dan relasi program keahlian.",
        icon: icons("bi bi-people fs-5"),
        children: [
            {
                name: "Kelola Siswa",
                path: "/kurikulum/siswa",
                requiredMenu: "siswa_kelas_create",
                description: "Kelola data siswa tetap, identitas, dan relasi program keahlian.",
            },
        ],
    },
    {
        name: "PKL",
        requiredMenu: null,
        description: "Kelola data mitra dan aktivitas praktik kerja lapangan siswa.",
        icon: icons("bi bi-briefcase fs-5"),
        children: [
            {
                name: "Mitra PKL",
                path: "/kurikulum/mitra-pkl",
                requiredMenu: "mitra_pkl_read",
                description: "Kelola data perusahaan mitra PKL dan validasi pengajuan perusahaan.",
            },
            {
                name: "Plot Siswa PKL",
                path: "/kurikulum/plot-siswa",
                requiredMenu: "pkl_siswa_create",
                description: "Kelola data pembagian tempat PKL siswa.",
            },
            {
                name: "Kelola Plot Guru Pembimbing",
                path: "/kurikulum/plot-guru-pembimbing",
                requiredMenu: "pembimbing_create",
                description: "Kelola data Guru Pembimbing dan data siswa bimbingan setiap guru.",
            },
            {
                name: "Tambah Plot Guru Pembimbing",
                path: "/kurikulum/plot-guru-pembimbing/tambah",
                requiredMenu: "pembimbing_create",
                description: "Tambahkan pembagian guru pembimbing untuk siswa PKL.",
            },
            {
                name: "Nilai PKL",
                path: "/kurikulum/nilai-pkl",
                requiredMenu: "nilai_pkl_read",
                description: "Kelola dan verifikasi nilai praktik kerja lapangan siswa.",
            },
            {
                name: "Rekap Nilai PKL",
                path: "/kurikulum/rekap-pkl",
                requiredMenu: "rekap_pkl_read",
                description: "Rekap nilai siswa dari laporan PKL yang sudah terverifikasi.",
            },
        ],
    },
    {
        name: "Presensi Mapel",
        path: "/kurikulum/presensi",
        requiredMenu: "presensi_siswa_update",
        description: "Kelola presensi siswa per mata pelajaran dan kelas.",
        icon: icons("bi bi-calendar2-check fs-5"),
        breadcrumb: [
            { name: "Presensi Mapel", path: null },
        ],
    },
    {
        name: "Nilai Mapel",
        path: "/kurikulum/nilai",
        requiredMenu: "nilai_siswa_create",
        description: "Kelola nilai siswa per mata pelajaran.",
        icon: icons("bi bi-journal-check fs-5"),
        breadcrumb: [
            { name: "Nilai Mapel", path: null },
        ],
    },
    {
        name: "Pengelolaan Siswa",
        requiredMenu: null,
        description: "Kelola data siswa, absensi, dan rapor kelas yang dibimbing.",
        icon: icons("bi bi-people-fill fs-5"),
        children: [
            {
                name: "Daftar Siswa",
                path: "/kurikulum/walikelas/daftar-siswa",
                requiredMenu: "rapor_read",
                description: "Daftar siswa dan pengelolaan rapor.",
            },
            {
                name: "Rekap Nilai Akademik",
                path: "/kurikulum/walikelas/rekap-nilai-akademik",
                requiredMenu: "rapor_read",
                description: "Rekapitulasi nilai akademik kelas.",
            },
            {
                name: "Rekap Presensi",
                path: "/kurikulum/walikelas/rekap-presensi",
                requiredMenu: "rekap_presensi_siswa_read",
                description: "Rekapitulasi presensi kelas.",
            },
        ],
    },
    {
        name: "Perencanaan Pembelajaran",
        requiredMenu: null,
        description: "Kelola Perangkat Ajar di sini.",
        icon: icons("bi bi-journal-text fs-5"),
        children: [
            {
                name: "Capaian Pembelajaran",
                path: "/kurikulum/perencanaan-pembelajaran/cp",
                requiredMenu: "cp_create",
                description: "Capaian Pembelajaran selama satu tahun akademik.",
            },
            {
                name: "Tujuan Pembelajaran",
                path: "/kurikulum/perencanaan-pembelajaran/tp",
                requiredMenu: "tp_create",
                description: "Tujuan Pembelajaran selama satu tahun akademik.",
            },
            {
                name: "Perangkat Ajar",
                path: "/kurikulum/perencanaan-pembelajaran/perangkat-ajar",
                requiredMenu: "atp_create",
                description: "Kelola alur tujuan pembelajaran, program tahunan, program semester, kriteria ketuntasan, dan modul ajar.",
            },
        ],
    },
];
