import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext';
import DataTable from '../../../components/ui/DataTable';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FormAlert from '../../../components/ui/FormAlert';
import { fetchInventarisPerencanaan } from '../../../api/keuangan/inventaris.api';
import { useServerTable } from '../../../hooks';

const HalamanInventaris = () => {
    const { user } = useAuth();
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(user?.jabatan) && user.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");
    const canView = (isSuperAdmin || userMenus.includes('inventaris_read'));

    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const {
        page,
        setPage,
        search,
        setSearch,
        sort,
        handleSort,
        buildParams,
        limit,
        setLimit,
    } = useServerTable();

    const loadData = useCallback(async (currentPage = 1) => {
        try {
            setLoading(true);
            const params = buildParams({}, { page: currentPage });
            const response = await fetchInventarisPerencanaan(params);
            if (response.success) {
                setData(response.data);
                setMeta(response.meta);
            }
        } catch (error) {
            console.error('Failed to fetch inventaris data:', error);
        } finally {
            setLoading(false);
        }
    }, [buildParams]);

    useEffect(() => {
        if (canView) {
            loadData(page);
        }
    }, [loadData, page, canView, limit]);

    const formatCurrency = (amount) => {
        if (!amount) return 'Rp 0';
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount);
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        const d = new Date(dateStr);
        return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    if (!canView) {
        return (
            <PageContainer>
                <FormAlert
                    message="Anda tidak memiliki hak akses untuk menampilkan Inventaris."
                    type="danger"
                />
            </PageContainer>
        );
    }

    const columns = [
        {
            key: 'kode_coa',
            label: 'Kode COA',
            render: (_, row) => row.KODE_COA || '-',
        },
        {
            key: 'nama_kegiatan',
            label: 'Nama Kegiatan',
            render: (_, row) => row.NAMA_KEGIATAN || row.KEGIATAN || '-',
        },
        {
            key: 'periode',
            label: 'Periode',
            render: (_, row) => `${formatDate(row.TGL_AWAL)} s/d ${formatDate(row.TGL_AKHIR)}`,
        },
        {
            key: 'qty',
            label: 'Qty & Volume',
            render: (_, row) => `${row.QTY || 0} x ${row.VOLUME || 0} ${row.SATUAN || ''}`,
        },
        {
            key: 'harga_satuan',
            label: 'Harga Satuan',
            render: (_, row) => formatCurrency(row.HARGA_SATUAN),
        },
        {
            key: 'total',
            label: 'Total Nilai',
            render: (_, row) => formatCurrency(row.TOTAL_PROGKER || row.NOMINAL),
        },
    ];

    return (
        <>
            
            <PageContainer>
                <FormAlert
                    message="Data ini bersumber secara otomatis dari Rencana Kerja (RKT) yang menggunakan Master COA terkait inventaris barang. Anda hanya dapat melihat dan mencari data perencanaan di halaman ini."
                    type="info"
                    className="mb-4"
                />

                <DataTable
                    title="Data Perencanaan Inventaris"
                    columns={columns}
                    data={data}
                    meta={meta}
                    sort={sort}
                    loading={loading}
                    onPageChange={setPage}
                    onPageSizeChange={setLimit}
                    onSort={handleSort}
                    
                    searchActions={<SearchInput
                            value={search}
                            onChange={setSearch}
                            placeholder="Cari Barang/Kegiatan/COA..."
                        />}
                    
                />
            </PageContainer>
        </>
    );
};

export default HalamanInventaris;
