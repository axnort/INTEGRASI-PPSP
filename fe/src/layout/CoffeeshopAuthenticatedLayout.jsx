import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import Modal from '../components/ui/Modal.jsx'
import { useAccessibility } from '../context/AccessibilityContext.jsx'
import { useCoffeeshopAuth } from '../context/CoffeeshopAuthContext.jsx'
import SessionStatePage from '../page/coffeeshop/auth/SessionStatePage.jsx'

const iconClassName = 'fs-5'

const Icons = {
  dashboard: (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
    </svg>
  ),
  calendar: <i className={`bi bi-calendar-check ${iconClassName}`} />,
  clipboard: <i className={`bi bi-clipboard ${iconClassName}`} />,
  book: <i className={`bi bi-book ${iconClassName}`} />,
  shield: <i className={`bi bi-shield-check ${iconClassName}`} />,
  cube: <i className={`bi bi-box ${iconClassName}`} />,
  wallet: <i className={`bi bi-wallet2 ${iconClassName}`} />,
  file: <i className={`bi bi-file-earmark-bar-graph ${iconClassName}`} />,
  pulse: <i className={`bi bi-activity ${iconClassName}`} />,
  user: <i className={`bi bi-person ${iconClassName}`} />,
  percent: <i className={`bi bi-percent ${iconClassName}`} />,
  calendarEvent: <i className={`bi bi-calendar-event ${iconClassName}`} />,
  boxes: <i className={`bi bi-boxes ${iconClassName}`} />,
  journalCheck: <i className={`bi bi-journal-check ${iconClassName}`} />,
}


const LOG_MENU_CHILDREN = [
  {
    name: 'Seluruh Log',
    path: '/coffeeshop/log',
    exact: true,
    description: 'Log riwayat aktivitas seluruh pengguna pada modul Coffee Shop.',
    breadcrumb: [
      { name: 'Dashboard', path: '/coffeeshop/dashboard' },
      { name: 'Log', path: '#' },
      { name: 'Seluruh Log', path: null },
    ],
  },
  {
    name: 'Seluruh Sesi',
    path: '/coffeeshop/log/sesi',
    description: 'Daftar sesi login dan aktivitas terbaru pengguna Coffee Shop.',
    breadcrumb: [
      { name: 'Dashboard', path: '/coffeeshop/dashboard' },
      { name: 'Log', path: '#' },
      { name: 'Seluruh Sesi', path: null },
    ],
  },
  {
    name: 'Aktivitas Saya',
    path: '/coffeeshop/log/aktivitas-saya',
    description: 'Catatan log aktivitas personal Anda di modul Coffee Shop.',
    breadcrumb: [
      { name: 'Dashboard', path: '/coffeeshop/dashboard' },
      { name: 'Log', path: '#' },
      { name: 'Aktivitas Saya', path: null },
    ],
  },
]

const MENU_ITEMS = [
  {
    name: 'Dashboard',
    path: '/coffeeshop/dashboard',
    allowedRoles: ['guru_koordinator', 'guru_pendamping'],
    description: 'Ringkasan modul operasional Coffee Shop dan akses role aktif.',
    icon: Icons.dashboard,
    breadcrumb: [{ name: 'Dashboard', path: null }],
  },
  {
    name: 'Profile',
    path: '/coffeeshop/profile',
    description: 'Lihat informasi akun, jadwal hari ini, dan ubah password Coffee Shop.',
    icon: Icons.user,
    breadcrumb: [
      { name: 'Dashboard', path: '/coffeeshop/dashboard' },
      { name: 'Profile', path: null },
    ],
  },
  {
    name: 'Presensi',
    path: '/coffeeshop/presensi',
    description: 'Pantau presensi operasional Coffee Shop untuk siswa, waiter, dan petugas lainnya.',
    icon: Icons.calendar,
    allowedRoles: ['guru_koordinator', 'guru_pendamping', 'waiter', 'kitchen', 'barista'],
    breadcrumb: [
      { name: 'Dashboard', path: '/coffeeshop/dashboard' },
      { name: 'Presensi', path: null },
    ],
  },
  {
    name: 'Pesanan',
    icon: Icons.clipboard,
    allowedRoles: ['guru_koordinator', 'kitchen', 'barista', 'waiter'],
    description: 'Kelola pesanan Dine In, Pre Order, dan Buat Pesanan Coffee Shop.',
    children: [
      {
        name: 'Dine In',
        path: '/coffeeshop/penyerahan-pesanan',
        exact: true,
        allowedRoles: ['guru_koordinator', 'kitchen', 'barista', 'waiter'],
        description: 'Kelola pesanan Dine In Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Pesanan', path: '#' },
          { name: 'Dine In', path: null },
        ],
      },
      {
        name: 'Pre Order',
        path: '/coffeeshop/pre-order',
        exact: true,
        allowedRoles: ['guru_koordinator', 'kitchen', 'barista', 'waiter'],
        description: 'Kelola pesanan Pre Order Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Pesanan', path: '#' },
          { name: 'Pre Order', path: null },
        ],
      },
      {
        name: 'Buat Pesanan',
        path: '/coffeeshop/menu',
        exact: true,
        hiddenInSidebar: true,
        allowedRoles: ['guru_koordinator', 'waiter'],
        description: 'Buat pesanan manual untuk pelanggan.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Pesanan', path: '#' },
          { name: 'Buat Pesanan', path: null },
        ],
      },
    ],
  },
  {
    name: 'Resep & Menu',
    description: 'Kelola daftar resep dan menu operasional Coffee Shop.',
    icon: Icons.book,
    allowedRoles: ['guru_koordinator'],
    children: [
      {
        name: 'Resep',
        path: '/coffeeshop/resep',
        exact: true,
        description: 'Kelola komposisi bahan baku untuk setiap menu Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Resep & Menu', path: '#' },
          { name: 'Resep', path: null },
        ],
      },
      {
        name: 'Menu',
        path: '/coffeeshop/menu',
        exact: true,
        description: 'Kelola daftar menu operasional Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Resep & Menu', path: '#' },
          { name: 'Menu', path: null },
        ],
      },
      {
        name: 'HPP',
        path: '/coffeeshop/hpp',
        exact: true,
        description: 'Lihat perhitungan harga pokok produksi untuk setiap menu Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Resep & Menu', path: '#' },
          { name: 'HPP', path: null },
        ],
      },
      {
        name: 'Stok Menu',
        path: '/coffeeshop/stok-menu',
        exact: true,
        description: 'Kelola estimasi dan riwayat stok menu Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Resep & Menu', path: '#' },
          { name: 'Stok Menu', path: null },
        ],
      },
    ],
  },
  {
    name: 'Promo & Diskon',
    icon: Icons.percent,
    allowedRoles: ['guru_koordinator'],
    description: 'Atur promo bundling dan promo diskon Coffee Shop.',
    children: [
      {
        name: 'Promo Bundling',
        path: '/coffeeshop/promo',
        exact: true,
        description: 'Kelola paket promo bundling untuk menu Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Promo & Diskon', path: '#' },
          { name: 'Promo Bundling', path: null },
        ],
      },
      {
        name: 'Promo Diskon',
        path: '/coffeeshop/diskon',
        exact: true,
        description: 'Kelola promo diskon untuk kampanye penjualan Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Promo & Diskon', path: '#' },
          { name: 'Promo Diskon', path: null },
        ],
      },
    ],
  },
  {
    name: 'Penilaian',
    description: 'Lihat dan validasi penilaian kinerja siswa Coffee Shop.',
    icon: Icons.journalCheck,
    allowedRoles: ['guru_koordinator', 'guru_pendamping'],
    children: [
      {
        name: 'Input Nilai',
        path: '/coffeeshop/penilaian/input',
        exact: true,
        allowedRoles: ['guru_pendamping'],
        description: 'Isi nilai harian siswa Coffee Shop sesuai jadwal aktif guru pendamping.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Penilaian', path: '#' },
          { name: 'Input Nilai', path: null },
        ],
      },
      {
        name: 'Daftar Penilaian',
        path: '/coffeeshop/penilaian/daftar',
        exact: true,
        allowedRoles: ['guru_koordinator', 'guru_pendamping'],
        description: 'Lihat daftar penilaian siswa Coffee Shop dan tindak lanjuti statusnya.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Penilaian', path: '#' },
          { name: 'Daftar Penilaian', path: null },
        ],
      },
      {
        name: 'Detail Penilaian',
        path: '/coffeeshop/penilaian/detail',
        hiddenInSidebar: true,
        allowedRoles: ['guru_koordinator', 'guru_pendamping'],
        description: 'Lihat detail dan tindak lanjut penilaian siswa Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Penilaian', path: '#' },
          { name: 'Detail Penilaian', path: null },
        ],
      },
    ],
  },
  {
    name: 'Penjadwalan',
    path: '/coffeeshop/jadwal',
    description: 'Kelola jadwal siswa dan guru pendamping operasional Coffee Shop.',
    icon: Icons.calendarEvent,
    allowedRoles: ['guru_koordinator', 'guru_pendamping', 'waiter', 'kitchen', 'barista'],
    breadcrumb: [
      { name: 'Dashboard', path: '/coffeeshop/dashboard' },
      { name: 'Penjadwalan', path: null },
    ],
  },
  {
    name: 'Kelola Role',
    path: '/coffeeshop/role',
    description: 'Atur role akses Coffee Shop untuk siswa dan pendamping.',
    icon: Icons.shield,
    allowedRoles: ['guru_koordinator'],
    breadcrumb: [
      { name: 'Dashboard', path: '/coffeeshop/dashboard' },
      { name: 'Kelola Role', path: null },
    ],
  },
  {
    name: 'Inventaris',
    description: 'Pantau item inventaris dan riwayat log pemeriksaan area Coffee Shop.',
    icon: Icons.cube,
    allowedRoles: ['guru_koordinator', 'guru_pendamping', 'waiter', 'kitchen', 'barista'],
    children: [
      {
        name: 'Data Inventaris',
        path: '/coffeeshop/inventaris',
        exact: true,
        allowedRoles: ['guru_koordinator'],
        description: 'Pantau item inventaris yang dipakai di area Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Inventaris', path: '#' },
          { name: 'Data Inventaris', path: null },
        ],
      },
      {
        name: 'Log Inventaris',
        path: '/coffeeshop/inventaris/log',
        allowedRoles: ['guru_koordinator', 'guru_pendamping', 'waiter', 'kitchen', 'barista'],
        description: 'Pantau riwayat pemeriksaan dan kondisi inventaris Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Inventaris', path: '#' },
          { name: 'Log Inventaris', path: null },
        ],
      },
    ],
  },
  {
    name: 'Bahan Baku',
    icon: Icons.boxes,
    allowedRoles: ['guru_koordinator', 'guru_pendamping'],
    description: 'Kelola stok dan transaksi pembelian bahan baku Coffee Shop.',
    children: [
      {
        name: 'Data Bahan Baku',
        path: '/coffeeshop/bahan-baku',
        exact: true,
        description: 'Kelola stok bahan baku untuk kebutuhan operasional harian.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Bahan Baku', path: '#' },
          { name: 'Data Bahan Baku', path: null },
        ],
      },
      {
        name: 'Pembelian Bahan Baku',
        path: '/coffeeshop/bahan-baku/pembelian',
        description: 'Lihat detail transaksi pembelian bahan baku Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Bahan Baku', path: '#' },
          { name: 'Pembelian Bahan Baku', path: null },
        ],
      },
      {
        name: 'Penyesuaian Bahan Baku',
        path: '/coffeeshop/bahan-baku/penyesuaian',
        allowedRoles: ['guru_koordinator', 'guru_pendamping'],
        description: 'Sesuaikan sisa stok akhir bahan baku Coffee Shop per hari operasional.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Bahan Baku', path: '#' },
          { name: 'Penyesuaian Bahan Baku', path: null },
        ],
      },
    ],
  },
  {
    name: 'Pengeluaran',
    path: '/coffeeshop/pengeluaran',
    description: 'Catat dan monitor pengeluaran operasional Coffee Shop di luar pembelian bahan baku.',
    icon: Icons.wallet,
    allowedRoles: ['guru_koordinator', 'guru_pendamping'],
    breadcrumb: [
      { name: 'Dashboard', path: '/coffeeshop/dashboard' },
      { name: 'Pengeluaran Non Bahan Baku', path: null },
    ],
  },
  {
    name: 'Laporan',
    description: 'Kumpulan laporan keuangan, penjualan, dan kinerja siswa.',
    icon: Icons.file,
    allowedRoles: ['guru_koordinator', 'guru_pendamping'],
    children: [
      {
        name: 'Keuangan',
        path: '/coffeeshop/laporan/keuangan',
        allowedRoles: ['guru_koordinator', 'guru_pendamping'],
        description: 'Laporan keuangan operasional Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Laporan', path: '#' },
          { name: 'Keuangan', path: null },
        ],
      },
      {
        name: 'Penjualan',
        path: '/coffeeshop/laporan/penjualan',
        allowedRoles: ['guru_koordinator', 'guru_pendamping'],
        description: 'Laporan penjualan produk dan transaksi Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Laporan', path: '#' },
          { name: 'Penjualan', path: null },
        ],
      },
      {
        name: 'Kinerja Siswa',
        path: '/coffeeshop/laporan/kinerja-siswa',
        allowedRoles: ['guru_koordinator', 'guru_pendamping'],
        description: 'Rekap kinerja siswa yang bertugas di Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Laporan', path: '#' },
          { name: 'Kinerja Siswa', path: null },
        ],
      },
    ],
  },
  {
    name: 'Log',
    description: 'Log riwayat aktivitas seluruh pengguna pada modul Coffee Shop.',
    icon: Icons.pulse,
    allowedRoles: ['guru_koordinator', 'guru_pendamping', 'waiter', 'kitchen', 'barista', 'kasir'],
    children: LOG_MENU_CHILDREN,
  },
]

const CASHIER_MENU_ITEMS = [
  {
    name: 'Profile',
    path: '/coffeeshop/profile',
    description: 'Lihat informasi akun, jadwal hari ini, dan ubah password Coffee Shop.',
    icon: Icons.user,
    breadcrumb: [
      { name: 'Profile', path: null },
    ],
  },
  {
    name: 'Presensi',
    path: '/coffeeshop/presensi',
    description: 'Pantau presensi operasional Coffee Shop.',
    icon: Icons.calendar,
    breadcrumb: [
      { name: 'Presensi', path: null },
    ],
  },
  {
    name: 'Pesanan',
    icon: Icons.clipboard,
    description: 'Kelola pesanan Dine In, Pre Order, dan Buat Pesanan.',
    children: [
      {
        name: 'Dine In',
        path: '/coffeeshop/penyerahan-pesanan',
        exact: true,
        description: 'Kelola pesanan pelanggan dine in Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Pesanan', path: '#' },
          { name: 'Dine In', path: null },
        ],
      },
      {
        name: 'Pre Order',
        path: '/coffeeshop/pre-order',
        exact: true,
        description: 'Pantau pesanan pre-order Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Pesanan', path: '#' },
          { name: 'Pre Order', path: null },
        ],
      },
      {
        name: 'Buat Pesanan',
        path: '/coffeeshop/menu',
        exact: true,
        description: 'Buat pesanan manual kasir dari daftar menu operasional Coffee Shop.',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Pesanan', path: '#' },
          { name: 'Buat Pesanan', path: null },
        ],
      },
    ],
  },
  {
    name: 'Penjadwalan',
    path: '/coffeeshop/jadwal',
    description: 'Lihat jadwal operasional harian Coffee Shop.',
    icon: Icons.calendar,
    breadcrumb: [
      { name: 'Penjadwalan', path: null },
    ],
  },
  {
    name: 'Log Inventaris',
    path: '/coffeeshop/inventaris/log',
    description: 'Pantau riwayat log inventaris area Coffee Shop.',
    icon: Icons.cube,
    breadcrumb: [
      { name: 'Log Inventaris', path: null },
    ],
  },
  {
    name: 'Log',
    description: 'Log riwayat aktivitas seluruh pengguna pada modul Coffee Shop.',
    icon: Icons.pulse,
    children: LOG_MENU_CHILDREN.map((item) => ({
      ...item,
      breadcrumb: [
        { name: 'Log', path: '#' },
        { name: item.name, path: null },
      ],
    })),
  },
]

const ROLE_LABELS = {
  kitchen: 'Kitchen',
  kasir: 'Kasir',
  barista: 'Barista',
  waiter: 'Waiter',
  guru_pendamping: 'Guru Pendamping',
  guru_pendamping_dapur: 'Guru Pendamping Dapur',
  guru_pendamping_front: 'Guru Pendamping Front',
  guru_koordinator: 'Guru Koordinator',
}

const DIRECT_LOG_INVENTARIS_ROLES = ['waiter', 'kitchen', 'barista', 'kasir']

const canAccessMenu = (role, allowedRoles) =>
  !Array.isArray(allowedRoles) || allowedRoles.length === 0 || allowedRoles.includes(role)

const filterMenuItems = (items, role) =>
  items
    .map((item) => {
      if (!canAccessMenu(role, item.allowedRoles)) {
        return null
      }

      if (Array.isArray(item.children)) {
        const children = filterMenuItems(item.children, role)
        if (children.length === 0) {
          return null
        }

        return { ...item, children }
      }

      return item
    })
    .filter(Boolean)

const transformMenuItemsForRole = (items, role) =>
  items.map((item) => {
    if (
      item?.name === 'Inventaris'
      && DIRECT_LOG_INVENTARIS_ROLES.includes(role)
    ) {
      return {
        ...item,
        path: '/coffeeshop/inventaris/log',
        breadcrumb: [
          { name: 'Dashboard', path: '/coffeeshop/dashboard' },
          { name: 'Log Inventaris', path: null },
        ],
        children: undefined,
      }
    }

    if (Array.isArray(item?.children)) {
      return {
        ...item,
        children: transformMenuItemsForRole(item.children, role),
      }
    }

    return item
  })

const flattenMenuItems = (items) =>
  items.flatMap((item) => (Array.isArray(item.children) ? flattenMenuItems(item.children) : [item]))

const getInitials = (name) =>
  String(name || 'CS')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

const isPathActive = (pathname, path, exact = false) => {
  if (!path) {
    return false
  }

  if (exact) {
    return pathname === path
  }

  return pathname === path || pathname.startsWith(`${path}/`)
}

function CoffeeshopAuthenticatedLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { preferences, togglePreference } = useAccessibility()
  const { actor, role, loading, isAuthenticated, logout } = useCoffeeshopAuth()
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [showA11yModal, setShowA11yModal] = useState(false)
  const [openSubmenus, setOpenSubmenus] = useState({})

  const visibleMenuItems = useMemo(() => {
    const menuSource = role === 'kasir' ? CASHIER_MENU_ITEMS : MENU_ITEMS
    const filteredItems = filterMenuItems(menuSource, role)
    return transformMenuItemsForRole(filteredItems, role)
  }, [role])
  const flatMenuItems = useMemo(() => flattenMenuItems(visibleMenuItems), [visibleMenuItems])

  const activeMenuItem = useMemo(() => {
    const pathname = location.pathname

    return (
      flatMenuItems.find((item) => item.path === pathname)
      || flatMenuItems.find((item) => pathname.startsWith(`${item.path}/`))
      || null
    )
  }, [flatMenuItems, location.pathname])

  useEffect(() => {
    document.title = activeMenuItem ? `${activeMenuItem.name} - Coffee Shop` : 'Coffee Shop - SIMS'
  }, [activeMenuItem])

  const isMenuActive = (menu) =>
    Boolean(menu.path)
    && isPathActive(location.pathname, menu.path, menu.exact === true)

  const isGroupActive = (menu) =>
    Array.isArray(menu.children) && menu.children.some((child) => isMenuActive(child))

  const toggleSubmenu = (menuName) => {
    setOpenSubmenus((prev) => ({
      ...prev,
      [menuName]: !prev[menuName],
    }))
  }

  const pageTitle = activeMenuItem?.name || 'Coffee Shop'
  const pageDescription =
    activeMenuItem?.description || 'Halaman operasional khusus Coffee Shop SMK BOPKRI 2 Yogyakarta.'
  const breadcrumbItems =
    activeMenuItem?.breadcrumb || [{ name: 'Dashboard', path: '/coffeeshop/dashboard' }]
  const actorName = actor?.name || actor?.username || 'Pengguna Coffee Shop'
  const roleLabel = ROLE_LABELS[role] || 'Coffee Shop User'

  const handleLogout = async () => {
    await logout()
    navigate('/coffeeshop/login', { replace: true })
  }

  const renderLink = (menu, indent = false) => {
    const isActive = isMenuActive(menu)
    const linkStyle = {
      color: isActive ? '#ffffff' : '#334155',
      textDecoration: 'none',
      backgroundColor: isActive ? '#2f67a6' : 'transparent',
      outline: 'none',
      boxShadow: isActive ? '0 2px 8px rgba(47, 103, 166, 0.18)' : 'none',
      WebkitTapHighlightColor: 'transparent',
    }

    return (
      <li
        key={menu.path}
        className={`mb-1 transition-all duration-300 ${isSidebarOpen ? 'mx-3' : 'mx-0'}`}
        title={!isSidebarOpen ? menu.name : ''}
      >
        <Link
          to={menu.path}
          onClick={() => {
            if (window.innerWidth < 768) {
              setIsSidebarOpen(false)
            } else if (!isSidebarOpen) {
              setIsSidebarOpen(true)
            }
          }}
          className={`no-underline flex w-full items-center text-left transition-all duration-200 focus:outline-none active:outline-none ${isSidebarOpen ? 'rounded-lg' : 'rounded-none'
            } ${isSidebarOpen
              ? indent
                ? 'py-2.5 pr-3 pl-7 text-sm'
                : 'py-2.5 px-3 text-base'
              : 'justify-center py-3 px-0 w-full'
            } ${isActive
              ? '!text-white font-medium hover:!text-white active:!text-white'
              : '!text-slate-700 hover:bg-slate-100 hover:!text-slate-900 active:bg-slate-100 active:!text-slate-900 font-medium'
            }`}
          style={linkStyle}
        >
          <span className={`flex h-5 w-5 flex-shrink-0 items-center justify-center ${!isSidebarOpen && !indent ? 'scale-110' : ''}`}>
            {indent ? (
              isActive ? (
                <svg className="h-2 w-2" fill="currentColor" viewBox="0 0 8 8">
                  <circle cx="4" cy="4" r="3" />
                </svg>
              ) : (
                <svg className="h-2 w-2" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 8 8">
                  <circle cx="4" cy="4" r="3" />
                </svg>
              )
            ) : (
              menu.icon
            )}
          </span>
          {isSidebarOpen ? <span className="ml-3 overflow-hidden truncate whitespace-nowrap">{menu.name}</span> : null}
        </Link>
      </li>
    )
  }

  const renderSubmenu = (menu) => {
    const groupActive = isGroupActive(menu)
    const isOpen = openSubmenus[menu.name] !== undefined ? openSubmenus[menu.name] : groupActive
    const visibleChildren = Array.isArray(menu.children)
      ? menu.children.filter((child) => !child.hiddenInSidebar)
      : []
    const submenuStyle = {
      color: '#334155',
      backgroundColor: groupActive ? '#f1f5f9' : 'transparent',
      outline: 'none',
      WebkitTapHighlightColor: 'transparent',
    }

    return (
      <li
        key={menu.name}
        className={`mb-1 transition-all duration-300 ${isSidebarOpen ? 'mx-3' : 'mx-0'}`}
        title={!isSidebarOpen ? menu.name : ''}
      >
        <button
          type="button"
          onClick={() => {
            if (isSidebarOpen) {
              toggleSubmenu(menu.name)
            } else {
              setIsSidebarOpen(true)
              setOpenSubmenus((prev) => ({ ...prev, [menu.name]: true }))
            }
          }}
          className={`flex w-full items-center transition-all duration-200 text-left focus:outline-none active:outline-none ${isSidebarOpen ? 'px-3 py-2.5 rounded-lg' : 'justify-center py-3 px-0 rounded-none'
            } ${groupActive && !isOpen
              ? 'text-slate-900 font-semibold'
              : groupActive
                ? 'text-slate-900 font-semibold'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 font-medium'
            }`}
          style={submenuStyle}
        >
          <div className={`flex min-w-0 flex-1 items-center ${!isSidebarOpen ? 'justify-center w-full' : ''}`}>
            <span className={`flex-shrink-0 flex items-center justify-center ${!isSidebarOpen ? 'scale-110' : ''}`}>
              {menu.icon}
            </span>
            {isSidebarOpen ? <span className="ml-3 overflow-hidden truncate whitespace-nowrap">{menu.name}</span> : null}
          </div>
          {isSidebarOpen ? (
            <span className={`ml-auto transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </span>
          ) : null}
        </button>
        {isOpen && isSidebarOpen ? <ul className="list-none overflow-hidden p-0 py-1">{visibleChildren.map((child) => renderLink(child, true))}</ul> : null}
      </li>
    )
  }

  if (loading) {
    return (
      <SessionStatePage
        title="Menyiapkan Sesi Coffee Shop"
        description="Sedang memeriksa autentikasi dan akses Coffee Shop Anda."
        showSpinner
      />
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/coffeeshop/login" replace />
  }

  if (!role) {
    return (
      <SessionStatePage
        title="Role Belum Tersedia"
        description="Akun Anda berhasil login, tetapi belum memiliki role atau jadwal aktif untuk modul Coffee Shop."
        actionLabel="Kembali ke Login"
        onAction={() => navigate('/coffeeshop/login', { replace: true })}
      />
    )
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 font-roboto text-gray-900">
      <a href="#main-content" className="skip-to-content">Loncati ke konten utama</a>

      {isSidebarOpen ? (
        <div
          className="fixed inset-0 z-[95] bg-black/50 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-[1100] flex flex-col border-r border-slate-200 bg-white text-slate-700 shadow-xl transition-all duration-300 ease-in-out md:z-[1000] ${isSidebarOpen ? 'translate-x-0 w-80' : 'w-20 -translate-x-full md:translate-x-0'
          }`}
      >
        <div className={`relative flex h-16 items-center border-b border-slate-200 bg-white transition-all duration-300 ${isSidebarOpen ? 'pl-4 pr-12 md:px-4 gap-3' : 'justify-center px-0'
          }`}>
          <div className={`flex items-center justify-center transition-all duration-300 ${isSidebarOpen ? '' : 'w-full'}`}>
            <img
              src="/logo_school.png"
              alt="Logo School"
              className={`flex-shrink-0 object-contain transition-all duration-300 ${isSidebarOpen ? 'h-10 w-10' : 'h-12 w-12'}`}
              title="SMK BOPKRI 2 Yogyakarta"
            />
          </div>

          <div className={`flex min-w-0 flex-1 flex-col overflow-hidden transition-all duration-300 ${isSidebarOpen ? 'ml-3 opacity-100' : 'ml-0 w-0 opacity-0'
            }`}>
            <span className="block whitespace-normal font-montserrat text-md font-bold uppercase leading-tight tracking-tight text-brand-primary-500" title="SMK BOPKRI 2 Yogyakarta">
              SMK BOPKRI 2 Yogyakarta
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            className="position-absolute end-0 me-3 d-md-none"
            aria-label="Tutup sidebar"
          >
            <i className="bi bi-x-lg"></i>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 custom-scrollbar">
          <ul className="m-0 list-none p-0">
            {visibleMenuItems.map((menu) => (menu.children ? renderSubmenu(menu) : renderLink(menu)))}
          </ul>
        </nav>

        <div className={`border-t border-slate-200 bg-slate-50 p-4 transition-all duration-300 ${!isSidebarOpen ? 'px-0' : ''}`}>
          <button
            type="button"
            onClick={handleLogout}
            className={`group flex w-full items-center font-medium text-slate-600 transition-all duration-200 hover:bg-red-50 hover:text-red-600 ${isSidebarOpen ? 'rounded-lg px-3 py-2.5' : 'justify-center rounded-none px-0 py-3'
              }`}
            title="Keluar dari Aplikasi"
          >
            <div className={`flex items-center ${!isSidebarOpen ? 'justify-center w-full' : ''}`}>
              <svg className={`h-5 w-5 flex-shrink-0 text-slate-400 transition-colors group-hover:text-red-600 ${isSidebarOpen ? 'mr-3' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              {isSidebarOpen ? <span className="overflow-hidden truncate whitespace-nowrap">Keluar dari Aplikasi</span> : null}
            </div>
          </button>
        </div>
      </aside>

      <div className={`flex flex-1 flex-col overflow-hidden transition-[margin-left] duration-300 ${isSidebarOpen ? 'md:ml-80' : 'md:ml-20 ml-0'}`}>
        <nav className="app-header navbar navbar-expand h-16 flex-shrink-0 border-bottom-0 bg-white shadow-sm z-[999]">
          <div className="container-fluid">
            <ul className="navbar-nav">
              <li className="nav-item">
                <a
                  className="nav-link text-dark no-outline"
                  href="#"
                  role="button"
                  onClick={(event) => {
                    event.preventDefault()
                    setIsSidebarOpen((prev) => !prev)
                  }}
                >
                  <i className="bi bi-list fs-5"></i>
                </a>
              </li>
              <li className="nav-item d-none d-md-block">
                <span className="nav-link text-dark fw-medium">Sistem Informasi Coffee Shop</span>
              </li>
            </ul>

            <ul className="navbar-nav">
              <li className="nav-item dropdown user-menu">
                <a href="#" className="nav-link dropdown-toggle text-dark d-flex align-items-center gap-2 no-outline" data-bs-toggle="dropdown">
                  <div
                    className="d-flex align-items-center justify-content-center rounded-circle bg-primary text-white fw-bold flex-shrink-0"
                    style={{ width: 32, height: 32, fontSize: 13 }}
                  >
                    {getInitials(actorName)}
                  </div>
                  <span className="d-none d-md-inline fw-medium text-dark">{actorName}</span>
                </a>
                <ul className="dropdown-menu dropdown-menu-lg dropdown-menu-end shadow-sm border-0">
                  <li className="user-header bg-light text-dark d-flex flex-column align-items-center justify-content-center py-4 border-bottom">
                    <div
                      className="d-flex align-items-center justify-content-center rounded-circle bg-primary text-white fw-bold mb-3 overflow-hidden shadow-sm"
                      style={{ width: 72, height: 72, fontSize: 28 }}
                    >
                      {getInitials(actorName)}
                    </div>
                    <p className="mb-0 fw-bold fs-5 text-dark">
                      {actorName}
                    </p>
                    <small className="text-muted text-center px-3">
                      {roleLabel}
                    </small>
                  </li>
                  <li className="user-footer p-3 bg-white d-flex flex-column gap-2">
                    <Link
                      to="/coffeeshop/profile"
                      className="btn btn-outline-primary w-100 text-start"
                    >
                      <i className="bi bi-person me-2"></i>Profile Saya
                    </Link>
                    <button
                      type="button"
                      className="btn btn-outline-secondary w-100 text-start"
                      onClick={() => setShowA11yModal(true)}
                    >
                      <i className="bi bi-universal-access me-2"></i>Aksesibilitas
                    </button>
                    <hr className="my-2" />
                    <button
                      onClick={handleLogout}
                      className="btn btn-outline-danger w-100 text-start"
                    >
                      <i className="bi bi-box-arrow-right me-2"></i>Logout
                    </button>
                  </li>
                </ul>
              </li>
            </ul>
          </div>
        </nav>

        <main id="main-content" className="relative flex flex-1 flex-col overflow-y-auto bg-slate-50" tabIndex="-1">
          <div className="relative flex min-h-full flex-1 flex-col pb-4">
            <div className="app-content-header py-3">
              <div className="container-fluid px-4">
                <div className="row align-items-center">
                  <div className="col-sm-8 text-start">
                    <h3 className="mb-0 text-dark fw-bold">{pageTitle}</h3>
                    {pageDescription ? (
                      <p className="mt-1 mb-0 text-sm text-muted">{pageDescription}</p>
                    ) : null}
                  </div>
                  <div>
                    <ol className="breadcrumb mb-0">
                      {breadcrumbItems.map((item, index) => {
                        const isLast = index === breadcrumbItems.length - 1

                        return (
                          <li
                            key={`${item.name}-${index}`}
                            className={`breadcrumb-item ${isLast ? 'active text-muted' : ''}`}
                          >
                            {isLast || !item.path || item.path === '#' ? (
                              item.name
                            ) : (
                              <Link to={item.path}>{item.name}</Link>
                            )}
                          </li>
                        )
                      })}
                    </ol>
                  </div>
                </div>
              </div>
            </div>

            <div className="app-content flex-1 pt-2 pb-4">
              <div className="container-fluid px-3">
                <div className="row">
                  <div className="col-12">
                    <Outlet />
                  </div>
                </div>
              </div>
            </div>

            <footer className="mt-auto flex-shrink-0 border-top bg-white py-3 text-center">
              <small className="text-muted">
                &copy; {new Date().getFullYear()} Coffee Shop SMK BOPKRI 2 Yogyakarta
              </small>
            </footer>
          </div>
        </main>
      </div>

      <Modal
        show={showA11yModal}
        onClose={() => setShowA11yModal(false)}
        title="Pilihan Aksesibilitas"
        size="sm"
      >
        <div className="d-flex flex-column gap-3 py-2 text-start">
          <div className="d-flex justify-content-between align-items-center">
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-contrast text-muted fs-5"></i>
              <span className="text-sm font-semibold text-slate-700">Kontras Tinggi</span>
            </div>
            <button
              onClick={() => togglePreference('highContrast')}
              className={`btn btn-sm ${preferences.highContrast ? 'btn-primary' : 'btn-outline-secondary'}`}
            >
              {preferences.highContrast ? 'Aktif' : 'Nonaktif'}
            </button>
          </div>
          <div className="d-flex justify-content-between align-items-center">
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-zoom-in text-muted fs-5"></i>
              <span className="text-sm font-semibold text-slate-700">Teks Besar</span>
            </div>
            <button
              onClick={() => togglePreference('largeText')}
              className={`btn btn-sm ${preferences.largeText ? 'btn-primary' : 'btn-outline-secondary'}`}
            >
              {preferences.largeText ? 'Aktif' : 'Nonaktif'}
            </button>
          </div>
          <div className="d-flex justify-content-between align-items-center">
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-fonts text-muted fs-5"></i>
              <span className="text-sm font-semibold text-slate-700">Font Disleksia</span>
            </div>
            <button
              onClick={() => togglePreference('dyslexiaFont')}
              className={`btn btn-sm ${preferences.dyslexiaFont ? 'btn-primary' : 'btn-outline-secondary'}`}
            >
              {preferences.dyslexiaFont ? 'Aktif' : 'Nonaktif'}
            </button>
          </div>
          <div className="d-flex justify-content-between align-items-center">
            <div className="d-flex align-items-center gap-2">
              <i className="bi bi-hourglass-split text-muted fs-5"></i>
              <span className="text-sm font-semibold text-slate-700">Kurangi Animasi</span>
            </div>
            <button
              onClick={() => togglePreference('reduceMotion')}
              className={`btn btn-sm ${preferences.reduceMotion ? 'btn-primary' : 'btn-outline-secondary'}`}
            >
              {preferences.reduceMotion ? 'Aktif' : 'Nonaktif'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default CoffeeshopAuthenticatedLayout
