import { useEffect, useMemo, useState, useCallback } from "react";
import { ArrowLeft } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import DataTable from "../../../components/ui/DataTable.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import Button from "../../../components/ui/Button.jsx";
import { fetchJadwalPresensiGuru } from "../../../api/kurikulum/apiJadwal.js";

function normalizeRows(rows = []) {
  return rows
    .slice()
    .sort((a, b) => {
      const dateCompare = String(a?.TGL_JADWAL || "").localeCompare(String(b?.TGL_JADWAL || ""));
      if (dateCompare !== 0) return dateCompare;
      return String(a?.JAM_MULAI_MAPEL || "").localeCompare(String(b?.JAM_MULAI_MAPEL || ""));
    });
}

function DetailPresensiKelas() {
  const { user } = useAuth();
  const alert = useAlert();
  const navigate = useNavigate();
  const location = useLocation();
  const { kodeMapel, idKelas } = useParams();

  const userMenus = useMemo(
    () => (user && Array.isArray(user.menus) ? user.menus.map((m) => m?.nama_menu).filter(Boolean) : []),
    [user]
  );

  const canView = userMenus.includes("presensi_siswa_read");

  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const selectedMapel = location.state?.mapel || null;
  const selectedKelas = location.state?.kelas || null;

  const loadData = useCallback(async () => {
    if (!canView || !kodeMapel || !idKelas) return;
    setLoading(true);
    try {
      const response = await fetchJadwalPresensiGuru({
        by_guru: true,
        KODE_MAPEL: kodeMapel,
        ID_KELAS: idKelas,
        per_page: 100,
        all_records: true,
      });
      setRows(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal memuat detail presensi kelas.");
    } finally {
      setLoading(false);
    }
  }, [canView, kodeMapel, idKelas, alert]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadData();
    });
  }, [loadData]);

  const sortedRows = useMemo(() => normalizeRows(rows), [rows]);
  const firstRow = sortedRows[0];

  const total = sortedRows.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(page, totalPages);

  const tableRows = useMemo(() => {
    const start = (currentPage - 1) * perPage;
    return sortedRows.slice(start, start + perPage).map((row, index) => ({
      no: start + index + 1,
      id: row.ID_TR_JADWAL,
      tanggal: row.TGL_JADWAL || "-",
      hari: row.HARI_JADWAL || "-",
      jam_mulai: row.JAM_MULAI_MAPEL?.slice(0, 5) || "-",
      jam_selesai: row.JAM_SELESAI_MAPEL?.slice(0, 5) || "-",
      ruangan: row.RUANGAN_MAPEL || "-",
      guru: row.karyawan?.NAMA_KARYAWAN || row.NIP_KARYAWAN || "-",
      raw: row,
    }));
  }, [sortedRows, currentPage, perPage]);

  const columns = [
    { key: "no", label: "No", align: "center" },
    { key: "tanggal", label: "Tanggal" },
    { key: "hari", label: "Hari" },
    { key: "jam_mulai", label: "Jam Mulai", align: "center" },
    { key: "jam_selesai", label: "Jam Selesai", align: "center" },
    { key: "ruangan", label: "Ruangan" },
    {
      key: "aksi",
      label: "Aksi",
      align: "center",
      render: (_, row) => (
        <div onClick={(e) => e.stopPropagation()}>
          <ActionMenu
            actions={[
              {
                label: "Ubah Presensi",
                onClick: () => {
                  navigate(`/kurikulum/presensi/mapel/${kodeMapel}/kelas/${idKelas}/ubah/${row.id}`, {
                    state: {
                      mapel: selectedMapel || firstRow || null,
                      kelas: selectedKelas || firstRow || null,
                    },
                  });
                },
                color: "var(--brand-primary-500)",
              },
            ]}
          />
        </div>
      ),
    },
  ];

  const meta = {
    current_page: currentPage,
    per_page: perPage,
    last_page: totalPages,
    total: total,
  };

  return (
    <div className="p-3">


      <div className="mb-4 flex items-center justify-between gap-3">
        <Button
          type="button"
          onClick={() => navigate(`/kurikulum/presensi/mapel/${kodeMapel}`, { state: { mapel: selectedMapel } })}
          variant="secondary"
          className="d-flex align-items-center gap-1.5"
        >
          <ArrowLeft size={16} />
          Kembali
        </Button>
      </div>

      <div className="mt-3">
        <DataTable
          columns={columns}
          data={tableRows}
          loading={loading}
          emptyText="Belum ada jadwal presensi untuk kelas ini."
          meta={meta}
          onPageChange={(nextPage) => setPage(nextPage)}
          onPageSizeChange={(nextPerPage) => {
            setPerPage(nextPerPage);
            setPage(1);
          }}
        />
      </div>
    </div>
  );
}

export default DetailPresensiKelas;
