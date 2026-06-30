import { createElement } from "react";

const icon = (className) => createElement("i", { className });

export const SISWA_KEUANGAN_MENU_ITEMS = [
    {
        to: "/siswa/tagihan",
        label: "Tagihan Siswa",
        description: "Lihat dan bayar tagihan Anda.",
        icon: icon("bi bi-wallet2 fs-5"),
        breadcrumb: [
            { name: "Profil Saya", link: "/siswa/profile" },
            { name: "Tagihan Siswa", link: null },
        ],
    },
];
