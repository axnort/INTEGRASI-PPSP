import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import MapelTable from "../../../components/kurikulum/MapelTable.jsx";
import { fetchJadwalPresensiGuru } from "../../../api/kurikulum/apiJadwal.js";

function cardMapel(rows) {
  const grouped = new Map();

  rows.forEach((item) => {
    const kelas = item?.kelas || {};
    const mapel = item?.mapel || {};
    const kodeMapel = mapel?.KODE_MAPEL || item?.KODE_MAPEL || "-";
    const tingkatId = mapel?.ID_TINGKAT || kelas?.ID_TINGKAT || "-";
    const tingkatLabel =
      mapel?.tingkat?.NAMA_TINGKATAN ||
      mapel?.tingkat?.NAMA_TINGKAT ||
      kelas?.tingkat?.NAMA_TINGKATAN ||
      kelas?.tingkat?.NAMA_TINGKAT ||
      "-";
    const semester = mapel?.SEMESTER_MAPEL || "-";
    const key = [kodeMapel, tingkatId, semester].join("|");

    if (!grouped.has(key)) {
      grouped.set(key, {
        ...item,
        title: mapel?.NAMA_MAPEL || kodeMapel,
        subtitle: [
          tingkatLabel,
          semester !== "-" ? `Semester ${semester}` : null,
        ]
          .filter(Boolean)
          .join(" - "),
      });
    }
  });

  return Array.from(grouped.values());
}

function PresensiPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const alert = useAlert();

  const userMenus = useMemo(
    () => (user && Array.isArray(user.menus) ? user.menus.map((m) => m?.nama_menu).filter(Boolean) : []),
    [user]
  );

  const canView = userMenus.includes("presensi_siswa_read");

  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([]);

  const loadData = useCallback(async () => {
    if (!canView) return;
    setLoading(true);
    try {
      const response = await fetchJadwalPresensiGuru({
        by_guru: true,
        per_page: 100,
        all_records: true,
      });
      setRows(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal memuat mata pelajaran.");
    } finally {
      setLoading(false);
    }
  }, [canView, alert]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadData();
    });
  }, [loadData]);

  const groupedMapelRows = useMemo(() => cardMapel(rows), [rows]);

  return (
    <div className="p-3">

      <div className="mt-3">
        <MapelTable
          data={groupedMapelRows}
          loading={loading}
          emptyMessage="Tidak ada mapel yang terhubung ke akun guru ini."
          onSelectMapel={(item) => {
            navigate(`/kurikulum/presensi/mapel/${item.KODE_MAPEL}`, {
              state: {
                mapel: item,
              },
            });
          }}
        />
      </div>
    </div>
  );
}

export default PresensiPage;
