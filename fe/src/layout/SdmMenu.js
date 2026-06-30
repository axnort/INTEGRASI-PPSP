import { createElement } from "react";

const icon = (d1, d2) => createElement(
    "svg",
    { className: "w-5 h-5", fill: "none", viewBox: "0 0 24 24", stroke: "currentColor" },
    createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: d1 }),
    d2 ? createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: 2, d: d2 }) : null
);

export const SDM_MENU_ITEMS = [
    {
        name: "Aktivitas",
        requiredMenu: null,
        description: "Kumpulan menu aktivitas harian, pengembangan, dan validasi dokumen.",
        icon: icon("M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"),
        children: [
            {
                name: "Upload Pelatihan", path: "/sdm/bukti-pelatihan", requiredMenu: "bukti_pelatihan_read", description: "Unggah dokumen pelatihan, sertifikat, dan bukti pengembangan diri.", breadcrumb: [
                    { name: "Dashboard", path: "/sdm/dashboard" },
                    { name: "Aktivitas", path: "#" },
                    { name: "Upload Bukti Pelatihan", path: null }
                ]
            },
            {
                name: "Validasi Bukti Pelatihan", path: "/sdm/bukti-pelatihan/validasi", requiredMenu: "bukti_pelatihan_review", description: "Periksa dan validasi dokumen pelatihan serta sertifikat yang diajukan oleh guru/karyawan.", breadcrumb: [
                    { name: "Dashboard", path: "/sdm/dashboard" },
                    { name: "Aktivitas", path: "#" },
                    { name: "Validasi Bukti Pelatihan", path: null }
                ]
            },
            {
                name: "Validasi QR Code", path: "/sdm/signature/validasi", requiredMenu: "validasi_qr", description: "Validasi keaslian tanda tangan digital dan dokumen melalui pemindaian QR Code.", breadcrumb: [
                    { name: "Dashboard", path: "/sdm/dashboard" },
                    { name: "Aktivitas", path: "#" },
                    { name: "Validasi QR Code", path: null }
                ]
            },
            {
                name: "Pengembangan SDM", path: "/sdm/pengembangan-sdm", requiredMenu: "dashboard_pengembangan_read", description: "Pantau pertumbuhan kompetensi, total jam pelatihan, dan statistik SDM.", breadcrumb: [
                    { name: "Dashboard", path: "/sdm/dashboard" },
                    { name: "Aktivitas", path: "#" },
                    { name: "Pengembangan SDM", path: null }
                ]
            },
        ],
    },
    {
        name: "Izin",
        requiredMenu: null,
        description: "Pengajuan dan validasi izin/cuti untuk guru maupun karyawan.",
        icon: icon("M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"),
        children: [
            {
                name: "Pengajuan Izin Guru",
                path: "/sdm/presensi/ijin-guru",
                requiredMenu: "ijin_guru_create",
                description: "Formulir permohonan izin ketidakhadiran atau dinas luar untuk guru.",
                breadcrumb: [
                    { name: "Dashboard", path: "/sdm/dashboard" },
                    { name: "Izin", path: "#" },
                    { name: "Pengajuan Izin Guru", path: null }
                ]
            },
            {
                name: "Pengajuan Izin Karyawan",
                path: "/sdm/presensi/ijin-karyawan",
                requiredMenu: "ijin_karyawan_create",
                description: "Formulir permohonan izin ketidakhadiran atau dinas luar untuk karyawan.",
                breadcrumb: [
                    { name: "Dashboard", path: "/sdm/dashboard" },
                    { name: "Izin", path: "#" },
                    { name: "Pengajuan Izin Karyawan", path: null }
                ]
            },
            {
                name: "Validasi Izin Guru",
                path: "/sdm/presensi/validasi-ijin-guru",
                requiredMenu: "ijin_guru_review",
                description: "Daftar pengajuan izin guru yang memerlukan persetujuan dan validasi manajemen.",
                breadcrumb: [
                    { name: "Dashboard", path: "/sdm/dashboard" },
                    { name: "Izin", path: "#" },
                    { name: "Validasi Izin Guru", path: null }
                ]
            },
            {
                name: "Validasi Izin Karyawan",
                path: "/sdm/presensi/validasi-ijin-karyawan",
                requiredMenu: "ijin_karyawan_review",
                description: "Daftar pengajuan izin karyawan yang memerlukan persetujuan dan validasi manajemen.",
                breadcrumb: [
                    { name: "Dashboard", path: "/sdm/dashboard" },
                    { name: "Izin", path: "#" },
                    { name: "Validasi Izin Karyawan", path: null }
                ]
            },
        ],
    },
    {
        name: "Presensi",
        requiredMenu: null,
        description: "Rekap dan pengelolaan kehadiran guru maupun karyawan.",
        icon: icon("M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"),
        children: [
            {
                name: "Daftar Presensi Karyawan", path: "/sdm/presensi-karyawan", requiredMenu: "presensi_karyawan_read", description: "Catatan data kehadiran harian seluruh karyawan sekolah.", breadcrumb: [
                    { name: "Dashboard", path: "/sdm/dashboard" },
                    { name: "Presensi", path: "#" },
                    { name: "Presensi Karyawan", path: null }
                ]
            },
            {
                name: "Presensi Karyawan Saya", path: "/sdm/presensi-saya-karyawan", requiredMenu: "presensi_karyawan_saya", description: "Kelola kehadiran harian and riwayat presensi pribadi Anda sebagai karyawan.", breadcrumb: [
                    { name: "Dashboard", path: "/sdm/dashboard" },
                    { name: "Presensi Karyawan", path: "/sdm/presensi-karyawan" },
                    { name: "Saya", path: null }
                ]
            },
            {
                name: "Daftar Presensi Guru", path: "/sdm/presensi-guru", requiredMenu: "presensi_guru_read", description: "Catatan data kehadiran harian seluruh guru sekolah.", breadcrumb: [
                    { name: "Dashboard", path: "/sdm/dashboard" },
                    { name: "Presensi", path: "#" },
                    { name: "Presensi Guru", path: null }
                ]
            },
            {
                name: "Presensi Guru Saya", path: "/sdm/presensi-guru-saya", requiredMenu: "presensi_guru_saya", description: "Kelola kehadiran harian and riwayat presensi pribadi Anda sebagai guru.", breadcrumb: [
                    { name: "Dashboard", path: "/sdm/dashboard" },
                    { name: "Presensi Guru", path: "/sdm/presensi-guru" },
                    { name: "Saya", path: null }
                ]
            },
        ]
    },
    {
        name: "Penilaian",
        requiredMenu: null,
        description: "Kelola jadwal, instrumen, dan validasi Penilaian Kinerja Guru (PKG).",
        icon: icon("M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"),
        children: [
            { name: "Semua Jadwal PKG", path: "/sdm/pkg/semua-jadwal", requiredMenu: "pkg_all_schedule_read", description: "Menampilkan seluruh jadwal PKG" },
            { name: "Random Jadwal PKG", path: "/sdm/pkg/jadwal", requiredMenu: "pkg_random_schedule", description: "Generate jadwal PKG secara acak untuk seluruh guru." },
            { name: "Jadwal PKG", path: "/sdm/pkg/jadwal", requiredMenu: "pkg_schedule", description: "Kelola dan jadwalkan Penilaian Kinerja Guru (PKG)." },
            { name: "Buat Penilaian PKG", path: "/sdm/pkg/create", requiredMenu: "pkg_create", description: "Lakukan penilaian kinerja dan input instrumen PKG." },
            {
                name: "Kelola Item Evaluasi Mandiri",
                path: "/sdm/mst-evaluasi-mandiri",
                requiredMenu: "mst_evaluasi_mandiri_read",
                description: "Pengaturan butir-butir evaluasi mandiri untuk penilaian kinerja kompetensi.",
            },
            { name: "Kelola PKG", path: "/sdm/mst-pkg", requiredMenu: "mst_pkg_read", description: "Master data dan konfigurasi instrumen Penilaian Kinerja Guru (PKG)." },
            {
                name: "Tambah Jurnal Wali Kelas",
                path: "/sdm/jurnal-wali-kelas/create",
                requiredMenu: "jurnal_wali_kelas_create",
                description: "Input catatan bimbingan kelas, pembinaan siswa, dan laporan wali kelas.",
            },
            { name: "Validasi PKG", path: "/sdm/pkg/validasi", requiredMenu: "pkg_sign", description: "Persetujuan dan penandatanganan hasil Penilaian Kinerja Guru (PKG)." },
        ],
    },
    {
        name: "Karyawan",
        requiredMenu: null,
        description: "Kelola data master karyawan, dokumen, dan administrasi kepegawaian.",
        icon: icon("M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"),
        children: [
            { name: "Kelola Karyawan", path: "/sdm/karyawan", requiredMenu: "karyawan_read", description: "Kelola data master guru dan karyawan, hak akses, serta data kepegawaian." },
            { name: "Tambah Karyawan", path: "/sdm/karyawan/create", requiredMenu: "karyawan_create", description: "Tambahkan data pegawai baru ke dalam Sistem Informasi Manajemen SDM." },
            {
                name: "Dokumen Karyawan",
                path: "/sdm/dokumen-karyawan",
                requiredMenu: "dokumen_karyawan_read",
                description: "Pemberkasan digital, arsip kepegawaian, dan dokumen penting karyawan.",
            },
            {
                name: "Kelola Unit",
                path: "/sdm/unit",
                requiredMenu: "unit_read",
                description: "Kelola struktur unit kerja, bagian, atau divisi dalam organisasi sekolah.",
            }
        ],
    },
    {
        name: "Jurnal",
        requiredMenu: null,
        description: "Input dan rekap jurnal aktivitas guru, manajemen, wali, dan karyawan.",
        icon: icon("M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"),
        children: [
            { name: "Jurnal Guru", path: "/sdm/jurnal-guru", requiredMenu: "jurnal_guru_create", description: "Catatan aktivitas harian mengajar, ketugasan kelas, dan agenda guru." },
            { name: "Daftar Jurnal Guru", path: "/sdm/daftar-jurnal-guru", requiredMenu: "jurnal_guru_read", description: "Rekapitulasi dan daftar laporan jurnal harian yang diisi oleh guru." },
            { name: "Jurnal Manajemen", path: "/sdm/jurnal-manajemen", requiredMenu: "jurnal_manajemen_read", description: "Input jurnal aktivitas harian oleh manajemen sekolah." },
            { name: "Daftar Jurnal Manajemen", path: "/sdm/daftar-jurnal-manajemen", requiredMenu: "jurnal_manajemen_read", description: "Rekapitulasi dan daftar laporan jurnal aktivitas harian manajemen." },
            { name: "Jurnal Wali", path: "/sdm/jurnal-wali", requiredMenu: "jurnal_wali_read", description: "Input catatan aktivitas, bimbingan siswa, dan tugas sebagai wali kelas." },
            { name: "Daftar Jurnal Wali", path: "/sdm/daftar-jurnal-wali", requiredMenu: "jurnal_wali_read", description: "Rekapitulasi dan daftar laporan jurnal aktivitas wali kelas." },
            { name: "Jurnal Karyawan", path: "/sdm/jurnal-karyawan", requiredMenu: "jurnal_karyawan_create", description: "Input jurnal aktivitas tugas harian karyawan." },
            { name: "Daftar Jurnal Karyawan", path: "/sdm/daftar-jurnal-karyawan", requiredMenu: "jurnal_karyawan_read", description: "Rekapitulasi dan daftar laporan jurnal harian karyawan." },
        ]
    },
    {
        name: "Evaluasi",
        requiredMenu: null,
        description: "Kelola pengisian dan riwayat evaluasi mandiri.",
        icon: icon("M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"),
        children: [
            { name: "Evaluasi Mandiri", path: "/sdm/evaluasi-mandiri", requiredMenu: "evaluasi_mandiri_read", description: "Isi instrumen evaluasi mandiri untuk kompetensi berkala." },
            { name: "Tambah Evaluasi Mandiri", path: "/sdm/evaluasi-mandiri/create", requiredMenu: "evaluasi_mandiri_create", description: "Tambahkan pengisian baru untuk instrumen evaluasi mandiri." },
        ],
    },
    {
        name: "Sistem Informasi",
        requiredMenu: null,
        description: "Pengaturan menu dan konfigurasi umum sistem informasi.",
        icon: icon("M9.75 17L9 21h6l-.75-4M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"),
        children: [
            { name: "Kelola SI Menu", path: "/sdm/si-menu", requiredMenu: "si_menu_read", description: "Pengaturan menu dan hak akses sistem informasi." },
            { name: "Kelola SI", path: "/sdm/si", requiredMenu: "si_read", description: "Konfigurasi umum modul sistem informasi." },
        ],
    },

    {
        name: "Penugasan",
        requiredMenu: null,
        description: "Kelola jabatan, assign menu, dan penugasan jabatan.",
        icon: icon("M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"),
        children: [
            { name: "Kelola Jabatan", path: "/sdm/jabatan", requiredMenu: "jabatan_read", description: "Kelola daftar jabatan sekolah dan wewenang ketugasan." },
            { name: "Assign Menu", path: "/sdm/assign-menu", requiredMenu: "assign_menu", description: "Hubungkan menu sistem dengan jabatan atau hak akses tertentu." },
            { name: "Assign Jabatan", path: "/sdm/assign-jabatan", requiredMenu: "assign_jabatan", description: "Penugasan jabatan struktural atau fungsional kepada karyawan." },
        ],
    },
    {
        name: "Log",
        requiredMenu: null,
        description: "Log riwayat aktivitas seluruh pengguna pada sistem SIM SDM.",
        icon: icon("M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"),
        children: [
            { name: "Seluruh Log", path: "/sdm/all-log", requiredMenu: "all_log_read", description: "Log riwayat aktivitas seluruh pengguna pada sistem SIM SDM." },
            { name: "Seluruh Sesi", path: "/sdm/log", requiredMenu: "log_read", description: "Daftar sesi login dan aktivitas sistem terbaru." },
            { name: "Aktivitas Saya", path: "/sdm/my-log", requiredMenu: "my_log_read", description: "Catatan audit log aktivitas personal Anda di dalam sistem." },
        ],
    },
];

