import {
  createNilaiKinerjaRequest,
  getNilaiKinerjaListRequest,
  getNilaiKinerjaReferencesRequest,
  requestJadwalSiswa,
  updateNilaiKinerjaRequest,
} from '../../../../api/coffeeshop/nilai-kinerja-api.js'

const SECTION_SIZE = 5
const PENDAMPING_DRAFT_STORAGE_KEY = 'coffeeshop_penilaian_pendamping_drafts'

export const DEFAULT_COMPETENCY_SECTIONS = [
  {
    id: 1,
    title: 'A - Persiapan Sebelum Restoran Buka',
    items: [
      {
        id: 1,
        text: 'Datang tepat waktu di meja kasir 25 menit sebelum jam istirahat atau jam buka.',
        defaultScore: 0,
      },
      {
        id: 2,
        text: 'Memastikan kebersihan diri dan penampilan profesional.',
        defaultScore: 0,
      },
      {
        id: 3,
        text: 'Menyiapkan kertas pesanan, bill tamu, pembayaran, dan pencatatan nota.',
        defaultScore: 0,
      },
      {
        id: 4,
        text: 'Mencatat penjualan harian dan memastikan area kasir tertata rapi.',
        defaultScore: 0,
      },
      {
        id: 5,
        text: 'Menghitung uang receh untuk kembalian dan mencatat jumlahnya.',
        defaultScore: 0,
      },
      {
        id: 6,
        text: 'Memastikan pulpen, buku nota, dan kalkulator tersedia dan berfungsi.',
        defaultScore: 0,
      },
      {
        id: 7,
        text: 'Membersihkan area kasir dan sekitarnya sebelum operasional dimulai.',
        defaultScore: 0,
      },
    ],
  },
  {
    id: 2,
    title: 'B - Pelayanan Tamu',
    items: [
      {
        id: 1,
        text: 'Menyapa tamu dengan ramah dan sopan saat datang ke area pelayanan.',
        defaultScore: 0,
      },
      {
        id: 2,
        text: 'Mengonfirmasi pesanan dengan jelas dan tidak terjadi salah input.',
        defaultScore: 0,
      },
      {
        id: 3,
        text: 'Menjaga komunikasi tetap sopan saat menjelaskan menu atau promo.',
        defaultScore: 0,
      },
    ],
  },
  {
    id: 3,
    title: 'C - Proses Pembayaran',
    items: [
      {
        id: 1,
        text: 'Melakukan transaksi pembayaran dengan teliti dan cepat.',
        defaultScore: 0,
      },
      {
        id: 2,
        text: 'Memberikan struk dan kembalian dengan jumlah yang benar.',
        defaultScore: 0,
      },
      {
        id: 3,
        text: 'Menyimpan uang dan bukti transaksi dengan rapi setelah pembayaran selesai.',
        defaultScore: 0,
      },
    ],
  },
  {
    id: 4,
    title: 'D - Penutupan Shift',
    items: [
      {
        id: 1,
        text: 'Merapikan area kerja sebelum pergantian shift atau selesai bertugas.',
        defaultScore: 0,
      },
      {
        id: 2,
        text: 'Melaporkan hasil penjualan dan kendala operasional kepada pembimbing.',
        defaultScore: 0,
      },
      {
        id: 3,
        text: 'Memastikan peralatan dan area kasir kembali aman sebelum ditinggalkan.',
        defaultScore: 0,
      },
    ],
  },
]

export const KASIR_COMPETENCY_SECTIONS = [
  {
    id: 1,
    title: 'A - Persiapan Sebelum Restoran Buka',
    items: [
      {
        id: 1,
        text: 'Datang tepat waktu 25 menit sebelum buka. Menggunakan seragam SOP lengkap dan memakai parfum.',
        defaultScore: 0,
        elemen_kompetensi: 'Datang tepat waktu di meja kasir 25 menit sebelum jam istirahat atau jam buka.',
      },
      {
        id: 2,
        text: 'Memastikan kebersihan diri dan penampilan profesional.',
        defaultScore: 0,
      },
      {
        id: 3,
        text: 'Menyiapkan kertas pesanan, melayani bill tamu, pembayaran, dan pencatatan nota.',
        defaultScore: 0,
        elemen_kompetensi: 'Menyiapkan kertas pesanan, bill tamu, pembayaran, dan pencatatan nota.',
      },
      {
        id: 4,
        text: 'Mencatat penjualan Aice, kelola stok & kunci kotak. Serahkan pemasukan Aice ke Bu Elysa.',
        defaultScore: 0,
        elemen_kompetensi: 'Mencatat penjualan harian dan memastikan area kasir tertata rapi.',
      },
      {
        id: 5,
        text: 'Menghitung uang receh untuk kembalian dari pembimbing. Catat di Buku Kas Harian.',
        defaultScore: 0,
        elemen_kompetensi: 'Menghitung uang receh untuk kembalian dan mencatat jumlahnya.',
      },
      {
        id: 6,
        text: 'Memastikan pulpen, buku nota/bon, dan kalkulator sudah tersedia dan berfungsi.',
        defaultScore: 0,
        elemen_kompetensi: 'Memastikan pulpen, buku nota, dan kalkulator tersedia dan berfungsi.',
      },
      {
        id: 7,
        text: 'Membersihkan area kasir dan sekitarnya sebelum operasional dimulai.',
        defaultScore: 0,
        elemen_kompetensi: 'Membersihkan area kasir dan sekitarnya sebelum operasional dimulai.',
      },
    ],
  },
  {
    id: 2,
    title: 'B - Pelayanan Konsumen',
    items: [
      {
        id: 1,
        text: 'Memberikan senyum dan sapaan khas (contoh: "Halo, selamat pagi! Mau pesan kopi apa hari ini?").',
        defaultScore: 0,
        elemen_kompetensi: 'Menyapa tamu dengan ramah dan sopan saat datang ke area pelayanan.',
      },
      {
        id: 2,
        text: 'Menulis pesanan di nota secara jelas & akurat dengan kalkulator. Sebutkan totalnya ke pembeli.',
        defaultScore: 0,
        elemen_kompetensi: 'Mengonfirmasi pesanan dengan jelas dan tidak terjadi salah input.',
      },
      {
        id: 3,
        text: 'Menjaga komunikasi tetap sopan saat menjelaskan menu, promo, atau pesanan tambahan.',
        defaultScore: 0,
        elemen_kompetensi: 'Menjaga komunikasi tetap sopan saat menjelaskan menu atau promo.',
      },
    ],
  },
  {
    id: 3,
    title: 'C - Prosedur Pembayaran',
    items: [
      {
        id: 1,
        text: 'Menyebutkan nominal uang yang diterima dan menghitung kembalian dengan teliti.',
        defaultScore: 0,
        elemen_kompetensi: 'Melakukan transaksi pembayaran dengan teliti dan cepat.',
      },
      {
        id: 2,
        text: 'Memberikan uang kembalian & nota asli ke pembeli. Simpan salinan nota untuk arsip.',
        defaultScore: 0,
        elemen_kompetensi: 'Memberikan struk dan kembalian dengan jumlah yang benar.',
      },
      {
        id: 3,
        text: 'Memberikan sobekan pesanan ke bagian Barista dan kitchen agar segera dibuatkan.',
        defaultScore: 0,
        elemen_kompetensi: 'Menyimpan uang dan bukti transaksi dengan rapi setelah pembayaran selesai.',
      },
    ],
  },
  {
    id: 4,
    title: 'D - Closing Restoran',
    items: [
      {
        id: 1,
        text: 'Menjumlahkan total pemasukan dari nota dan menghitung semua uang fisik di laci kasir.',
        defaultScore: 0,
        elemen_kompetensi: 'Merapikan area kerja sebelum pergantian shift atau selesai bertugas.',
      },
      {
        id: 2,
        text: 'Bertanggung jawab penuh atas keuangan dan utamakan kejujuran.',
        defaultScore: 0,
        elemen_kompetensi: 'Melaporkan hasil penjualan dan kendala operasional kepada pembimbing.',
      },
      {
        id: 3,
        text: 'Menerahkan uang penjualan dan catatan ke guru pembimbing untuk dicek dan diparaf.',
        defaultScore: 0,
        elemen_kompetensi: 'Memastikan peralatan dan area kasir kembali aman sebelum ditinggalkan.',
      },
      {
        id: 4,
        text: 'Membersihkan area meja kasir sebelum meninggalkan lokasi.',
        defaultScore: 0,
        elemen_kompetensi: 'Membersihkan area meja kasir sebelum meninggalkan lokasi.',
      },
      {
        id: 5,
        text: 'Dilarang mengambil kembalian untuk pribadi atau memberikan produk gratis tanpa izin.',
        defaultScore: 0,
        elemen_kompetensi: 'Tidak diperbolehkan mengambil uang kembalian untuk pribadi meskipun hanya Rp500.',
      },
      {
        id: 6,
        text: 'Tidak diperbolehkan meninggalkan meja kasir tanpa ada petugas pengganti.',
        defaultScore: 0,
        elemen_kompetensi: 'Tidak diperbolehkan meninggalkan meja kasir tanpa ada petugas pengganti.',
      },
      {
        id: 7,
        text: 'Dilarang makan/cemil produk saat bertugas, mabar HP, atau tidur-tiduran di lantai.',
        defaultScore: 0,
        elemen_kompetensi: 'Tidak diperbolehkan memakan produk, mengambil produk apapun dan tidak diperbolehkan cemal cemil produk yang dijual saat bertugas, istirahat makan bekal secara bergantian. Tidak main hp (mabar), tidak tidur-tiduran di lantai.',
      },
    ],
  },
]

export const KITCHEN_COMPETENCY_SECTIONS = [
  {
    id: 1,
    title: 'A - Persiapan Sebelum Restoran Buka',
    items: [
      {
        id: 1,
        text: 'Datang tepat waktu dan memakai seragam chef jacket, apron, penutup kepala, safety shoes sesuai SOP.',
        defaultScore: 0,
      },
      {
        id: 2,
        text: 'Memastikan kebersihan diri dan penampilan profesional.',
        defaultScore: 0,
      },
      {
        id: 3,
        text: 'Mengecek kompor, oven, chiller, dan alat potong dalam keadaan berfungsi dan bersih.',
        defaultScore: 0,
      },
      {
        id: 4,
        text: 'Menyiapkan bahan baku (sayur, protein, bumbu) sesuai proyeksi penjualan harian.',
        defaultScore: 0,
      },
      {
        id: 5,
        text: 'Mengecek bahan, belanja bahan-bahan yang dibutuhkan.',
        defaultScore: 0,
      },
    ],
  },
  {
    id: 2,
    title: 'B - Penanganan Bahan Baku',
    items: [
      {
        id: 1,
        text: 'Gunakan stok lama dahulu. Lakukan pencairan bahan beku di dalam chiller atau air mengalir.',
        defaultScore: 0,
      },
    ],
  },
  {
    id: 3,
    title: 'C - Proses Memasak (Cooking)',
    items: [
      {
        id: 1,
        text: 'Ikuti resep standar. Jangan ubah takaran bumbu. Pastikan protein matang pada suhu aman.',
        defaultScore: 0,
      },
      {
        id: 2,
        text: 'Gunakan sendok bersih untuk mencicipi masakan. Terapkan Clean as you go pada area kerja.',
        defaultScore: 0,
      },
      {
        id: 3,
        text: 'Membuat pesanan dari waiter. Wajib mencuci semua alat memasak yang telah digunakan.',
        defaultScore: 0,
      },
    ],
  },
  {
    id: 4,
    title: 'C - Penyajian (Plating & Pass)',
    items: [
      {
        id: 1,
        text: 'Memastikan piring saji tidak retak, bersih dari noda sidik jari atau tumpahan saus.',
        defaultScore: 0,
      },
      {
        id: 2,
        text: 'Menggunakan garnish yang segar dan sesuai standar menu.',
        defaultScore: 0,
      },
      {
        id: 3,
        text: 'Memastikan makanan keluar tepat waktu sesuai target durasi (misal: 15-20 menit).',
        defaultScore: 0,
      },
    ],
  },
  {
    id: 5,
    title: 'D - Closing Restoran',
    items: [
      {
        id: 1,
        text: 'Masukkan sisa bahan ke wadah tertutup, beri label (nama bahan & tanggal buka/produksi).',
        defaultScore: 0,
      },
      {
        id: 2,
        text: 'Membersihkan kompor, deep fryer, panggangan, dan sikat lantai kitchen dengan detergen/degreaser.',
        defaultScore: 0,
      },
      {
        id: 3,
        text: 'Matikan semua gas, cabut listrik yang tidak perlu, and pastikan pintu chiller tertutup rapat.',
        defaultScore: 0,
      },
      {
        id: 4,
        text: 'Menempelkan nota belanja, hitung totalnya dan serahkan ke koordinator setiap hari.',
        defaultScore: 0,
      },
      {
        id: 5,
        text: 'Mencatat bahan yang sudah habis untuk dilaporkan ke guru piket.',
        defaultScore: 0,
      },
      {
        id: 6,
        text: 'Dilarang makan/cemil produk saat bertugas, mabar HP, atau tidur-tiduran di lantai.',
        defaultScore: 0,
      },
    ],
  },
]

export const WAITER_COMPETENCY_SECTIONS = [
  {
    id: 1,
    title: 'A - Persiapan Sebelum Restoran Buka',
    items: [
      {
        id: 1,
        text: 'Datang tepat waktu dan mengenakan seragam lengkap serta rapi.',
        defaultScore: 0,
      },
      {
        id: 2,
        text: 'Memastikan kebersihan diri dan penampilan profesional.',
        defaultScore: 0,
      },
      {
        id: 3,
        text: 'Mengecek daftar reservasi dan menghafal menu yang tersedia.',
        defaultScore: 0,
      },
      {
        id: 4,
        text: 'Memastikan meja, kursi, peralatan makan, dan area restoran bersih serta tertata rapi.',
        defaultScore: 0,
      },
    ],
  },
  {
    id: 2,
    title: 'B - Menerima dan Menyambut Tamu',
    items: [
      {
        id: 1,
        text: 'Menyambut tamu, membukakan pintu dengan senyum dan sapaan ramah.',
        defaultScore: 0,
      },
      {
        id: 2,
        text: 'Menanyakan jumlah tamu dan mengantarkan ke meja yang tersedia.',
        defaultScore: 0,
      },
      {
        id: 3,
        text: 'Menyediakan buku menu dan memberikan waktu kepada tamu untuk memilih.',
        defaultScore: 0,
      },
    ],
  },
  {
    id: 3,
    title: 'C - Menerima Pesanan',
    items: [
      {
        id: 1,
        text: 'Menjelaskan menu dengan jelas dan memberikan rekomendasi jika diperlukan.',
        defaultScore: 0,
      },
      {
        id: 2,
        text: 'Mencatat pesanan dengan benar dan memastikan tidak ada kesalahan.',
        defaultScore: 0,
      },
      {
        id: 3,
        text: 'Menyampaikan pesanan ke dapur dengan cepat dan akurat.',
        defaultScore: 0,
      },
    ],
  },
  {
    id: 4,
    title: 'C - Menyajikan Makanan dan Minuman',
    items: [
      {
        id: 1,
        text: 'Memastikan makanan dan minuman yang disajikan sesuai dengan pesanan.',
        defaultScore: 0,
      },
      {
        id: 2,
        text: 'Menyajikan dengan cara yang sopan dan profesional.',
        defaultScore: 0,
      },
      {
        id: 3,
        text: 'Memastikan tamu memiliki semua yang mereka butuhkan sebelum meninggalkan meja.',
        defaultScore: 0,
      },
    ],
  },
  {
    id: 5,
    title: 'D - Memberikan Pelayanan Selama Makan',
    items: [
      {
        id: 1,
        text: 'Mengecek kebutuhan tamu secara berkala tanpa mengganggu kenyamanan mereka.',
        defaultScore: 0,
      },
      {
        id: 2,
        text: 'Menjawab pertanyaan atau permintaan tamu dengan sopan dan sigap.',
        defaultScore: 0,
      },
      {
        id: 3,
        text: 'Mengatasi keluhan pelanggan dengan solusi baik, laporkan ke manajer jika diperlukan.',
        defaultScore: 0,
      },
    ],
  },
  {
    id: 6,
    title: 'E - Penyelesaian dan Pembayaran',
    items: [
      {
        id: 1,
        text: 'Menyajikan tagihan dengan rapi dan memastikan transaksi berjalan lancar.',
        defaultScore: 0,
      },
      {
        id: 2,
        text: 'Mengucapkan terima kasih dan memberikan salam perpisahan kepada tamu.',
        defaultScore: 0,
      },
    ],
  },
  {
    id: 7,
    title: 'F - Pembersihan (Clear Up)',
    items: [
      {
        id: 1,
        text: 'Membersihkan meja dan menata ulang untuk tamu berikutnya.',
        defaultScore: 0,
      },
      {
        id: 2,
        text: 'Memeriksa kebersihan restoran dan memastikan semua peralatan dalam keadaan baik ditempat semula.',
        defaultScore: 0,
      },
    ],
  },
  {
    id: 8,
    title: 'G - Closing Restoran',
    items: [
      {
        id: 1,
        text: 'Membersihkan meja, kursi, peralatan makan, dan area restoran serta tertata rapi.',
        defaultScore: 0,
      },
      {
        id: 2,
        text: 'Memeriksa kebersihan restoran dan memastikan semua peralatan dalam keadaan baik.',
        defaultScore: 0,
      },
      {
        id: 3,
        text: 'Melaporkan barang yang habis atau perlu diperbaiki kepada Guru Piket.',
        defaultScore: 0,
      },
    ],
  },
]

const DEFAULT_SECTION_TITLES = [
  'A - Persiapan dan Disiplin Kerja',
  'B - Proses Kerja dan Pelayanan',
  'C - Kepatuhan SOP dan Kolaborasi',
  'D - Penutupan dan Tindak Lanjut',
]

let referenceCache = null
let referencePromise = null

function unwrapData(payload) {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return unwrapData(payload.data)
  }

  return payload
}

function extractRows(payload) {
  if (Array.isArray(payload)) {
    return payload
  }

  if (!payload || typeof payload !== 'object') {
    return []
  }

  if (Array.isArray(payload.items)) {
    return payload.items
  }

  if (Array.isArray(payload.rows)) {
    return payload.rows
  }

  if (Array.isArray(payload.data)) {
    return payload.data
  }

  if ('data' in payload) {
    return extractRows(payload.data)
  }

  return []
}

function getRoleLabel(roleKey) {
  switch (String(roleKey ?? '').trim().toLowerCase()) {
    case 'kitchen':
      return 'Kitchen'
    case 'kasir':
      return 'Kasir'
    case 'barista':
      return 'Barista'
    case 'waiter':
      return 'Waiter'
    default:
      return 'Penilaian Harian'
  }
}

function normalizeAttendanceStatus(value) {
  const status = String(value ?? '').trim().toUpperCase()

  if (status === 'HADIR') return 'Hadir'
  if (status === 'IZIN') return 'Izin'
  if (status === 'SAKIT') return 'Sakit'
  if (status === 'TERLAMBAT') return 'Terlambat'
  if (status === 'TIDAK HADIR') return 'Tidak Hadir'

  return 'Belum Hadir'
}

function toRoleKey(roleId, roleLabel = '') {
  const normalizedLabel = String(roleLabel ?? '').trim().toLowerCase()

  if (Number(roleId) === 1 || normalizedLabel.includes('kitchen') || normalizedLabel.includes('dapur')) {
    return 'kitchen'
  }

  if (Number(roleId) === 2 || normalizedLabel.includes('kasir')) {
    return 'kasir'
  }

  if (Number(roleId) === 3 || normalizedLabel.includes('barista')) {
    return 'barista'
  }

  if (Number(roleId) === 4 || normalizedLabel.includes('waiter')) {
    return 'waiter'
  }

  return ''
}

function getReferenceDate() {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return today
}

function formatDateKey(value) {
  if (typeof value === 'string') {
    return value.slice(0, 10)
  }

  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    return ''
  }

  const year = value.getFullYear()
  const month = String(value.getMonth() + 1).padStart(2, '0')
  const day = String(value.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function formatDisplayDate(value) {
  const dateKey = formatDateKey(value)

  if (!dateKey) {
    return '-'
  }

  const parsedDate = new Date(`${dateKey}T00:00:00`)

  if (Number.isNaN(parsedDate.getTime())) {
    return dateKey
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsedDate)
}

function cloneScores(scores = {}, sections = []) {
  return sections.reduce((result, section) => ({
    ...result,
    [section.id]: section.items.reduce((itemsResult, item) => ({
      ...itemsResult,
      [item.id]: String(scores?.[section.id]?.[item.id] ?? ''),
    }), {}),
  }), {})
}

function createEmptyAssessment(sections = []) {
  return {
    status: 'Belum Dinilai',
    catatan: '',
    scores: cloneScores({}, sections),
  }
}

function calculateFinalScore(scores = {}, sections = []) {
  const values = []

  sections.forEach((section) => {
    section.items.forEach((item) => {
      const value = Number(scores?.[section.id]?.[item.id] ?? Number.NaN)

      if (Number.isFinite(value)) {
        values.push(value)
      }
    })
  })

  if (values.length === 0) {
    return '0'
  }

  const average = values.reduce((sum, value) => sum + value, 0) / values.length
  return String(Math.round((average + Number.EPSILON) * 100) / 100)
}

function cloneHistoryEntry(entry = {}) {
  return {
    ...entry,
    scores: JSON.parse(JSON.stringify(entry?.scores ?? {})),
    detailPenilaian: Array.isArray(entry?.detailPenilaian)
      ? entry.detailPenilaian.map((detail) => ({ ...detail }))
      : [],
  }
}

function buildHistoryEntryIdentity(entry = {}) {
  return [
    String(entry?.jadwalId ?? '').trim(),
    String(entry?.studentId ?? '').trim(),
    String(entry?.tanggal ?? '').trim(),
  ].join('::')
}

function sortHistoryRows(rows = []) {
  return [...rows].sort((firstRow, secondRow) => {
    if (firstRow.tanggal !== secondRow.tanggal) {
      return String(secondRow.tanggal ?? '').localeCompare(String(firstRow.tanggal ?? ''))
    }

    return String(firstRow.namaSiswa ?? '').localeCompare(String(secondRow.namaSiswa ?? ''), 'id-ID')
  })
}

function readStoredPendampingDraftRows() {
  if (typeof window === 'undefined') {
    return []
  }

  try {
    const rawValue = window.sessionStorage.getItem(PENDAMPING_DRAFT_STORAGE_KEY)

    if (!rawValue) {
      return []
    }

    const parsedValue = JSON.parse(rawValue)
    return Array.isArray(parsedValue) ? parsedValue : []
  } catch {
    return []
  }
}

function writeStoredPendampingDraftRows(rows = []) {
  if (typeof window === 'undefined') {
    return
  }

  if (!Array.isArray(rows) || rows.length === 0) {
    window.sessionStorage.removeItem(PENDAMPING_DRAFT_STORAGE_KEY)
    return
  }

  window.sessionStorage.setItem(PENDAMPING_DRAFT_STORAGE_KEY, JSON.stringify(rows))
}

function upsertStoredPendampingDraftRow(nextRow) {
  const nextIdentity = buildHistoryEntryIdentity(nextRow)

  if (!nextIdentity.replace(/:/g, '')) {
    return
  }

  const nextRows = [
    cloneHistoryEntry(nextRow),
    ...readStoredPendampingDraftRows().filter(
      (row) => buildHistoryEntryIdentity(row) !== nextIdentity,
    ),
  ].filter((row) => String(row?.status ?? '').trim() === 'Draft')

  writeStoredPendampingDraftRows(sortHistoryRows(nextRows))
}

function removeStoredPendampingDraftRow(entry) {
  const entryIdentity = buildHistoryEntryIdentity(entry)

  if (!entryIdentity.replace(/:/g, '')) {
    return
  }

  writeStoredPendampingDraftRows(
    readStoredPendampingDraftRows().filter(
      (row) => buildHistoryEntryIdentity(row) !== entryIdentity,
    ),
  )
}

function normalizeReferencePayload(payload) {
  const resolvedPayload = unwrapData(payload) ?? {}
  const elemenKompetensi = Array.isArray(resolvedPayload?.elemen_kompetensi)
    ? resolvedPayload.elemen_kompetensi
    : []
  const capaian = Array.isArray(resolvedPayload?.capaian)
    ? resolvedPayload.capaian
    : []

  return {
    elemenKompetensi: elemenKompetensi
      .map((item, index) => {
        const id = Number(item?.id_elemen_kompetensi ?? item?.id ?? index + 1)
        const label = String(item?.elemen_kompetensi ?? item?.label ?? '').trim()

        if (!label) {
          return null
        }

        return {
          id: id || index + 1,
          label,
        }
      })
      .filter(Boolean),
    capaian: capaian
      .map((item, index) => {
        const id = Number(item?.id_capaian_kinerja ?? item?.id ?? index + 1)
        const label = String(item?.capaian ?? item?.label ?? '').trim()

        if (!label) {
          return null
        }

        return {
          id: id || index + 1,
          label,
        }
      })
      .filter(Boolean),
  }
}

async function ensureReferencesLoaded() {
  if (referenceCache) {
    return referenceCache
  }

  if (!referencePromise) {
    referencePromise = getNilaiKinerjaReferencesRequest()
      .then((payload) => {
        referenceCache = normalizeReferencePayload(payload)
        return referenceCache
      })
      .finally(() => {
        referencePromise = null
      })
  }

  return referencePromise
}

function getCompetencySectionsForRole(references = null, roleKey = '') {
  const resolvedReferences = references ?? referenceCache ?? {
    elemenKompetensi: [],
    capaian: [],
  }
  const elemenKompetensi = Array.isArray(resolvedReferences.elemenKompetensi)
    ? resolvedReferences.elemenKompetensi
    : []

  const key = String(roleKey ?? '').trim().toLowerCase()
  let sourceSections = DEFAULT_COMPETENCY_SECTIONS

  if (key === 'kasir') {
    sourceSections = KASIR_COMPETENCY_SECTIONS
  } else if (key === 'kitchen') {
    sourceSections = KITCHEN_COMPETENCY_SECTIONS
  } else if (key === 'waiter') {
    sourceSections = WAITER_COMPETENCY_SECTIONS
  }

  // Deep clone to avoid mutating the original constants
  const clonedSections = JSON.parse(JSON.stringify(sourceSections))

  return clonedSections.map((section) => {
    section.items = section.items.map((item) => {
      const matchedRef = elemenKompetensi.find(
        (ref) => String(ref.label).trim().toLowerCase() === String(item.text).trim().toLowerCase()
      )
      return {
        ...item,
        referenceId: matchedRef ? matchedRef.id : null,
      }
    })
    return section
  })
}

async function getPendampingAssessmentReferences() {
  const references = await ensureReferencesLoaded()

  return {
    ...references,
    sections: getCompetencySectionsForRole(references),
  }
}

function normalizeStudentRow(item, index = 0) {
  const siswa = item?.siswa ?? {}
  const role = item?.role_coffeeshop ?? {}
  const roleId = Number(role?.id_role_coffeeshop ?? item?.id_role_coffeeshop ?? 0)
  const roleName = String(role?.nama_role_coffeeshop ?? '-').trim() || '-'

  return {
    id: String(siswa?.id_siswa_tetap ?? item?.id_siswa_tetap ?? `student-${index}`),
    studentId: Number(siswa?.id_siswa_tetap ?? item?.id_siswa_tetap ?? 0),
    jadwalId: Number(item?.id_jadwal_coffeeshop ?? 0),
    name: String(siswa?.nama_siswa_tetap ?? '-').trim() || '-',
    kelas: String(
      siswa?.nama_kelas_lengkap
      ?? siswa?.kelas?.nama_kelas_lengkap
      ?? siswa?.kelas?.kode_kelas
      ?? '-',
    ).trim() || '-',
    role: roleName,
    roleId,
    roleKey: toRoleKey(roleId, roleName),
    attendance: normalizeAttendanceStatus(item?.status_presensi),
    tanggal: String(item?.tanggal_jadwal_coffeeshop ?? '').slice(0, 10),
  }
}

function getCapaianLabel(score) {
  if (score === '' || score === undefined || score === null) return ''
  const val = Number(score)
  if (Number.isNaN(val)) return ''
  if (val >= 91) return 'Sangat Kompeten'
  if (val >= 75) return 'Kompeten'
  if (val >= 61) return 'Cukup Kompeten'
  return 'Belum Kompeten'
}

function buildDetailPenilaianFromScores(scores = {}, sections = []) {
  return sections.flatMap((section) =>
    section.items.map((item, index) => {
      const scoreVal = scores?.[section.id]?.[item.id]
      return {
        id: `${section.id}-${item.id}-${index}`,
        kategori: section.title,
        elemenKompetensi: item.text,
        nilai: scoreVal === '' || scoreVal === undefined ? 0 : Number(scoreVal),
        capaian: scoreVal === '' || scoreVal === undefined ? '' : getCapaianLabel(scoreVal),
        keterangan: '',
      }
    }),
  )
}

function createScoresFromDetail(detailPenilaian = [], sections = []) {
  const scoreMap = cloneScores({}, sections)

  detailPenilaian.forEach((detail) => {
    const normalizedElementLabel = String(detail?.elemen_kompetensi ?? '').trim().toLowerCase()

    sections.forEach((section) => {
      section.items.forEach((item) => {
        if (String(item.text ?? '').trim().toLowerCase() === normalizedElementLabel) {
          scoreMap[section.id][item.id] = String(detail?.nilai ?? '')
        }
      })
    })
  })

  return scoreMap
}

function normalizeHistoryRow(item, references = null, index = 0) {
  const jadwal = item?.jadwal ?? {}
  const siswa = item?.siswa ?? {}
  const role = jadwal?.role_coffeeshop ?? {}
  const roleId = Number(role?.id_role_coffeeshop ?? 0)
  const roleName = String(role?.nama_role_coffeeshop ?? '-').trim() || '-'
  const tanggal = String(jadwal?.tanggal_jadwal_coffeeshop ?? '').slice(0, 10)
  const nilaiAkhir = String(item?.nilai_kinerja ?? '0')
  const detailPenilaian = Array.isArray(item?.detail_penilaian) ? item.detail_penilaian : []
  const roleKey = toRoleKey(roleId, roleName)
  const sections = getCompetencySectionsForRole(references, roleKey)

  return {
    id: Number(item?.id_nilai_kinerja ?? 0) || `nilai-${index}`,
    nilaiId: Number(item?.id_nilai_kinerja ?? 0),
    jadwalId: Number(jadwal?.id_jadwal_coffeeshop ?? 0),
    studentId: Number(siswa?.id_siswa_tetap ?? 0),
    namaSiswa: String(siswa?.nama_siswa_tetap ?? '-').trim() || '-',
    kelas: String(
      siswa?.nama_kelas_lengkap
      ?? siswa?.kelas?.nama_kelas_lengkap
      ?? siswa?.kelas?.kode_kelas
      ?? '-',
    ).trim() || '-',
    role: roleName,
    roleId,
    roleKey,
    tanggal,
    attendance: normalizeAttendanceStatus(jadwal?.status_presensi),
    nilaiAkhir,
    status: 'Tersubmit',
    catatan: String(item?.ket_kinerja ?? '').trim(),
    scores: createScoresFromDetail(detailPenilaian, sections),
    detailPenilaian: detailPenilaian.map((detail, detailIndex) => ({
      id: Number(detail?.id_dt_penilaian_kinerja ?? 0) || `${index}-${detailIndex}`,
      kategori: String(detail?.kategori ?? '-').trim() || '-',
      elemenKompetensi: String(detail?.elemen_kompetensi ?? '-').trim() || '-',
      nilai: Number(detail?.nilai ?? 0),
      capaian: String(detail?.capaian ?? '').trim(),
      keterangan: String(detail?.keterangan ?? '').trim(),
    })),
  }
}

function hasMeaningfulAssessment(item) {
  const detailPenilaian = Array.isArray(item?.detail_penilaian) ? item.detail_penilaian : []
  const nilaiKinerja = Number(item?.nilai_kinerja ?? Number.NaN)
  const catatan = String(item?.ket_kinerja ?? '').trim().toLowerCase()

  if (detailPenilaian.length > 0) {
    return true
  }

  if (Number.isFinite(nilaiKinerja)) {
    return true
  }

  if (!catatan || catatan.includes('placeholder otomatis')) {
    return false
  }

  return true
}

async function getPendampingScheduleStudents({ tanggal }) {
  const payload = await requestJadwalSiswa(tanggal)

  return extractRows(unwrapData(payload))
    .filter((item) => item?.siswa?.id_siswa_tetap)
    .map(normalizeStudentRow)
}

async function getPendampingHistoryRows() {
  const references = await ensureReferencesLoaded()
  const payload = await getNilaiKinerjaListRequest()

  const submittedRows = extractRows(unwrapData(payload))
    .filter(hasMeaningfulAssessment)
    .map((item, index) => normalizeHistoryRow(item, references, index))
  const submittedIdentitySet = new Set(
    submittedRows.map((row) => buildHistoryEntryIdentity(row)),
  )
  const storedDraftRows = readStoredPendampingDraftRows().filter((row) => {
    const draftIdentity = buildHistoryEntryIdentity(row)

    if (submittedIdentitySet.has(draftIdentity)) {
      return false
    }

    return true
  })

  return sortHistoryRows([...storedDraftRows, ...submittedRows])
}

function savePendampingDraft({
  existingEntry,
  student,
  tanggal,
  scores,
  catatan,
}) {
  const sections = getCompetencySectionsForRole(referenceCache, student.roleKey)
  const draftEntry = {
    ...(existingEntry ? cloneHistoryEntry(existingEntry) : {}),
    jadwalId: student.jadwalId,
    studentId: student.studentId ?? Number(student.id),
    namaSiswa: student.name,
    kelas: student.kelas,
    role: student.role,
    roleId: student.roleId,
    roleKey: student.roleKey,
    tanggal,
    attendance: student.attendance,
    nilaiAkhir: calculateFinalScore(scores, sections),
    status: 'Draft',
    catatan: String(catatan ?? '').trim(),
    scores: JSON.parse(JSON.stringify(scores ?? {})),
    detailPenilaian: buildDetailPenilaianFromScores(scores, sections),
  }

  upsertStoredPendampingDraftRow(draftEntry)

  return draftEntry
}

async function submitPendampingAssessment({
  existingEntry,
  student,
  tanggal,
  scores,
  catatan,
}) {
  const references = await ensureReferencesLoaded()
  const sections = getCompetencySectionsForRole(references, student.roleKey)
  const detailPenilaian = sections.flatMap((section) =>
    section.items.map((item) => ({
      kategori: section.title,
      id_elemen_kompetensi: item.referenceId ?? null,
      elemen_kompetensi: item.text,
      nilai: Number(scores?.[section.id]?.[item.id] ?? 0),
      capaian: null,
      keterangan: null,
    })),
  )
  const payload = {
    id_jadwal_coffeeshop: student.jadwalId,
    nilai_kinerja: Number(calculateFinalScore(scores, sections)),
    ket_kinerja: String(catatan ?? '').trim() || null,
    detail_penilaian: detailPenilaian,
  }

  const response = existingEntry?.nilaiId
    ? await updateNilaiKinerjaRequest(existingEntry.nilaiId, payload)
    : await createNilaiKinerjaRequest(payload)

  const normalizedEntry = normalizeHistoryRow(unwrapData(response), sections)

  removeStoredPendampingDraftRow({
    jadwalId: student.jadwalId,
    studentId: student.studentId ?? Number(student.id),
    tanggal,
  })

  return normalizedEntry
}

export {
  calculateFinalScore,
  cloneHistoryEntry,
  cloneScores,
  createEmptyAssessment,
  formatDateKey,
  formatDisplayDate,
  getCompetencySectionsForRole,
  getPendampingAssessmentReferences,
  getPendampingHistoryRows,
  getPendampingScheduleStudents,
  getReferenceDate,
  savePendampingDraft,
  submitPendampingAssessment,
  getCapaianLabel,
}
