import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import MapelTable from "../../../components/kurikulum/MapelTable.jsx";
import { fetchGuruMapel } from "../../../api/kurikulum/apiGuruMapel.js";

function groupGuruMapel(rows) {
  const grouped = new Map();

  rows.forEach((item) => {
    const mapel = item?.mapel || {};
    const kodeMapel = mapel?.KODE_MAPEL || item?.KODE_MAPEL || "-";
    const programId = mapel?.ID_PROG_KEAHLIAN ?? "-";
    const programLabel =
      item?.PROGRAM_KEAHLIAN ||
      mapel?.programKeahlian?.NAMA_PROG_KEAHLIAN ||
      mapel?.programKeahlian?.NAMA_PROGRAM_KEAHLIAN ||
      "-";
    const tingkatId = mapel?.ID_TINGKAT ?? "-";
    const tingkatLabel =
      item?.TINGKAT ||
      mapel?.tingkat?.NAMA_TINGKATAN ||
      mapel?.tingkat?.NAMA_TINGKAT ||
      "-";
    const semester =
      item?.SEMESTER_MAPEL ||
      mapel?.tahunAjaran?.SEMESTER ||
      mapel?.SEMESTER_MAPEL ||
      "-";
    const key = [kodeMapel, programId, tingkatId, semester].join("|");

    if (!grouped.has(key)) {
      grouped.set(key, {
        ...item,
        title: mapel?.NAMA_MAPEL || kodeMapel,
        subtitle: [
          programLabel,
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

function NilaiPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const alert = useAlert();

  const userMenus = useMemo(
    () => (user && Array.isArray(user.menus) ? user.menus.map((m) => m?.nama_menu).filter(Boolean) : []),
    [user]
  );

  const canView = userMenus.includes("nilai_siswa_read");

  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([]);

  const loadData = useCallback(async () => {
    if (!canView) return;
    setLoading(true);
    try {
      const response = await fetchGuruMapel({
        by_guru: true,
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

  const groupedMapelRows = useMemo(() => groupGuruMapel(rows), [rows]);

  return (
    <div className="p-3">
      <div className="mt-3">
        <MapelTable
          data={groupedMapelRows}
          loading={loading}
          emptyMessage="Tidak ada mapel yang terhubung ke akun guru ini."
          onSelectMapel={(item) => {
            navigate(`/kurikulum/nilai/mapel/${item?.mapel?.KODE_MAPEL || item?.KODE_MAPEL}`, {
              state: { mapel: item },
            });
          }}
        />
      </div>
    </div>
  );
}

export default NilaiPage;
