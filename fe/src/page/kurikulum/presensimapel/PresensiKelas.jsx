import { useEffect, useMemo, useState, useCallback } from "react";
import { ArrowLeft } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import MapelTable from "../../../components/kurikulum/MapelTable.jsx";
import { fetchJadwalPresensiGuru } from "../../../api/kurikulum/apiJadwal.js";
import Button from "../../../components/ui/Button.jsx";

function groupKelas(rows = []) {
  const grouped = new Map();

  rows.forEach((item) => {
    const kelas = item?.kelas || {};
    const idKelas = item?.ID_KELAS || kelas?.ID_KELAS;
    const kodeKelas = kelas?.KODE_KELAS || item?.KODE_KELAS || `Kelas ${idKelas}`;
    const programKeahlian =
      kelas?.programKeahlian?.NAMA_PROG_KEAHLIAN ||
      kelas?.program_keahlian?.NAMA_PROG_KEAHLIAN ||
      "-";
    const tingkatLabel =
      kelas?.tingkat?.NAMA_TINGKATAN ||
      kelas?.tingkat?.NAMA_TINGKAT ||
      "-";
    const tingkatSort = Number(kelas?.ID_TINGKAT || 0) || 0;
    const semester = item?.mapel?.SEMESTER_MAPEL || "-";
    const key = String(idKelas || kodeKelas);

    if (!grouped.has(key)) {
      grouped.set(key, {
        ...item,
        id: idKelas || key,
        ID_KELAS: idKelas,
        title: kodeKelas,
        programKeahlian,
        tingkatLabel,
        tingkatSort,
        kodeKelas,
        sortKey: [
          String(programKeahlian || "").toLowerCase(),
          String(tingkatSort || 0).padStart(4, "0"),
          String(kodeKelas || "").toLowerCase(),
        ].join("|"),
        subtitle: [programKeahlian, tingkatLabel, semester !== "-" ? `Semester ${semester}` : null]
          .filter(Boolean)
          .join(" - "),
      });
    }
  });

  return Array.from(grouped.values()).sort((a, b) => String(a.sortKey).localeCompare(String(b.sortKey)));
}

function PresensiKelas() {
  const { user } = useAuth();
  const alert = useAlert();
  const navigate = useNavigate();
  const location = useLocation();
  const { kodeMapel } = useParams();

  const userMenus = useMemo(
    () => (user && Array.isArray(user.menus) ? user.menus.map((m) => m?.nama_menu).filter(Boolean) : []),
    [user]
  );

  const canView = userMenus.includes("presensi_siswa_read");

  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([]);

  const selectedMapel = location.state?.mapel || null;

  const loadData = useCallback(async () => {
    if (!canView || !kodeMapel) return;
    setLoading(true);
    try {
      const response = await fetchJadwalPresensiGuru({
        by_guru: true,
        KODE_MAPEL: kodeMapel,
        per_page: 100,
        all_records: true,
      });
      setRows(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal memuat daftar kelas.");
    } finally {
      setLoading(false);
    }
  }, [canView, kodeMapel, alert]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadData();
    });
  }, [loadData]);

  const classCards = useMemo(() => groupKelas(rows), [rows]);
  
  return (
    <div className="p-3">


      <div className="mb-4 flex items-center justify-between gap-3">
        <Button
          type="button"
          onClick={() => navigate("/kurikulum/presensi")}
          variant="secondary"
          className="d-flex align-items-center gap-1.5"
        >
          <ArrowLeft size={16} />
          Kembali
        </Button>
      </div>

      <div className="mt-3">
        <MapelTable
          data={classCards}
          loading={loading}
          emptyMessage="Belum ada kelas yang terhubung ke mata pelajaran ini."
          onSelectMapel={(item) => {
            navigate(`/kurikulum/presensi/mapel/${kodeMapel}/kelas/${item.ID_KELAS}`, {
              state: {
                mapel: selectedMapel || rows[0] || null,
                kelas: item,
              },
            });
          }}
        />
      </div>
    </div>
  );
}

export default PresensiKelas;
