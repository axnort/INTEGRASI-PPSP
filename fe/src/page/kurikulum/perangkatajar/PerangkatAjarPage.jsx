import { useEffect, useMemo, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import MapelTable from "../../../components/kurikulum/MapelTable.jsx";
import NavbarMenu from "../../../components/kurikulum/NavbarMenu.jsx";
import PerangkatAjarFilters from "../../../components/kurikulum/perangkatajar/PerangkatAjarFilters.jsx";
import Button from "../../../components/ui/Button.jsx";
import { fetchGuruMapel } from "../../../api/kurikulum/apiGuruMapel.js";

import ArahTujuanPembelajaranPage from "./ArahTujuanPembelajaranPage.jsx";
import ProtaPage from "./ProtaPage.jsx";
import ProsemPage from "./ProsemPage.jsx";
import KriteriaKetuntasanPage from "./KriteriaKetuntasanPage.jsx";
import ModulAjarPage from "./ModulAjarPage.jsx";

function slugifyMapelName(value) {
  return normalizeMapelName(value)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeMapelName(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/&/g, " dan ")
    .replace(/\bdan\b/g, " dan ")
    .replace(/\s+/g, " ");
}

function uniqueOptions(values) {
  return Array.from(new Set(values.filter(Boolean))).map((value) => ({
    value,
    label: value,
  }));
}

function groupGuruMapel(rows) {
  const grouped = new Map();

  rows.forEach((item) => {
    const mapel = item?.mapel || {};
    const namaMapel = mapel?.NAMA_MAPEL || item?.NAMA_MAPEL || mapel?.KODE_MAPEL || item?.KODE_MAPEL || "-";
    const key = normalizeMapelName(namaMapel);
    const taLabel =
      mapel?.tahun_ajaran?.TA ||
      mapel?.tahunAjaran?.TA ||
      item?.tahun_ajaran?.TA ||
      item?.tahunAjaran?.TA ||
      "";
    const semester =
      mapel?.SEMESTER_MAPEL ||
      item?.SEMESTER_MAPEL ||
      mapel?.tahun_ajaran?.SEMESTER ||
      mapel?.tahunAjaran?.SEMESTER ||
      item?.tahun_ajaran?.SEMESTER ||
      item?.tahunAjaran?.SEMESTER ||
      "";

    if (!grouped.has(key)) {
      grouped.set(key, {
        ...item,
        id: slugifyMapelName(namaMapel),
        title: namaMapel,
        namaMapel,
        kodeMapels: [mapel?.KODE_MAPEL || item?.KODE_MAPEL].filter(Boolean),
        guruMapelIds: [item?.ID_GURU_MAPEL].filter(Boolean),
        taList: taLabel ? [{ value: String(taLabel), label: String(taLabel) }] : [],
        semesters: semester ? [semester] : [],
        subtitle: "",
      });
      return;
    }

    const current = grouped.get(key);
    const kodeMapel = mapel?.KODE_MAPEL || item?.KODE_MAPEL;
    if (kodeMapel && !current.kodeMapels.includes(kodeMapel)) {
      current.kodeMapels = [...current.kodeMapels, kodeMapel];
    }
    if (item?.ID_GURU_MAPEL && !current.guruMapelIds.includes(item.ID_GURU_MAPEL)) {
      current.guruMapelIds = [...current.guruMapelIds, item.ID_GURU_MAPEL];
    }
    if (taLabel && !current.taList.some((option) => option.value === String(taLabel))) {
      current.taList = [...current.taList, { value: String(taLabel), label: String(taLabel) }];
    }
    if (semester && !current.semesters.includes(semester)) {
      current.semesters = [...current.semesters, semester];
    }
  });

  return Array.from(grouped.values()).map((item) => ({
    ...item,
    subtitle: [
      item.taList?.length ? `${item.taList.length} TA` : null,
      item.semesters?.length ? `Semester ${item.semesters.join(" / ")}` : null,
    ]
      .filter(Boolean)
      .join(" - "),
    taOptions: item.taList || [],
    semesterOptions: uniqueOptions(item.semesters || []),
  }));
}

function PerangkatAjarPage() {
  const { user } = useAuth();
  const alert = useAlert();
  const [searchParams, setSearchParams] = useSearchParams();

  const userMenus = useMemo(
    () => (user && Array.isArray(user.menus) ? user.menus.map((m) => m?.nama_menu).filter(Boolean) : []),
    [user]
  );

  const canView =
    userMenus.includes("atp_read") ||
    userMenus.includes("prota_read") ||
    userMenus.includes("prosem_read") ||
    userMenus.includes("kktp_read") ||
    userMenus.includes("modul_ajar_read");

  const [loading, setLoading] = useState(false);
  const [rows, setRows] = useState([]);
  const [selectedMapel, setSelectedMapel] = useState(null);
  const [activeTab, setActiveTab] = useState("atp");
  const [filterTa, setFilterTa] = useState("");
  const [filterSemester, setFilterSemester] = useState("Ganjil");

  const loadData = useCallback(async () => {
    if (!canView) return;
    setLoading(true);
    try {
      const response = await fetchGuruMapel({ by_guru: true });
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

  const mapelIdFromUrl = searchParams.get("mapel");
  const tabFromUrl = searchParams.get("tab");

  const resolvedSelectedMapel = useMemo(() => {
    if (selectedMapel) return selectedMapel;
    if (!mapelIdFromUrl || !groupedMapelRows.length) return null;
    return groupedMapelRows.find((m) => m.id === mapelIdFromUrl) || null;
  }, [selectedMapel, mapelIdFromUrl, groupedMapelRows]);

  const resolvedActiveTab = tabFromUrl || activeTab;

  useEffect(() => {
    if (!resolvedSelectedMapel) return;

    const taValues = resolvedSelectedMapel.taOptions?.map((o) => o.value) || [];
    if (!filterTa && taValues.length > 0) {
      Promise.resolve().then(() => {
        setFilterTa(taValues[0]);
      });
    }

    const semesterValues = resolvedSelectedMapel.semesterOptions?.map((o) => o.value) || [];
    if (!filterSemester || (semesterValues.length > 0 && !semesterValues.includes(filterSemester))) {
      Promise.resolve().then(() => {
        setFilterSemester(semesterValues.includes("Ganjil") ? "Ganjil" : semesterValues[0] || "Ganjil");
      });
    }
  }, [resolvedSelectedMapel, filterTa, filterSemester]);

  const tabs = useMemo(() => {
    return [
      ...(userMenus.includes("atp_read") ? [{ id: "atp", label: "ATP" }] : []),
      ...(userMenus.includes("prota_read") ? [{ id: "prota", label: "Prota" }] : []),
      ...(userMenus.includes("prosem_read") ? [{ id: "prosem", label: "Prosem" }] : []),
      ...(userMenus.includes("kktp_read") ? [{ id: "kktp", label: "KKTP" }] : []),
      ...(userMenus.includes("modul_ajar_read") ? [{ id: "modul", label: "Modul Ajar" }] : []),
    ];
  }, [userMenus]);

  const selectedMapelNama = resolvedSelectedMapel?.namaMapel || resolvedSelectedMapel?.title || "";
  const selectedMapelKodeList = resolvedSelectedMapel?.kodeMapels?.join(",") || "";
  const selectedGuruMapelId = resolvedSelectedMapel?.ID_GURU_MAPEL || "";

  if (loading && rows.length === 0) {
    return <div className="p-4 text-center text-muted">Memuat data mapel...</div>;
  }

  return (
    <div className="p-3">
      {!resolvedSelectedMapel ? (
        <div className="mt-3">
          <MapelTable
            data={groupedMapelRows}
            loading={loading}
            emptyMessage="Tidak ada mapel yang terhubung ke akun guru ini."
            onSelectMapel={(item) => {
              setSelectedMapel(item);
              const defaultTab = tabs[0]?.id || "atp";
              setActiveTab(defaultTab);
              setFilterTa(item.taOptions?.[0]?.value || "");
              setFilterSemester(item.semesters?.includes("Ganjil") ? "Ganjil" : item.semesters?.[0] || "Ganjil");
              setSearchParams({
                mapel: item.id,
                tab: defaultTab,
              });
            }}
          />
        </div>
      ) : (
        <div className="mt-3">
          <div className="mb-4">
            <Button
              onClick={() => {
                setSelectedMapel(null);
                setFilterTa("");
                setFilterSemester("Ganjil");
                setSearchParams({});
              }}
              variant="outline"
              className="btn btn-outline-secondary d-flex align-items-center gap-2"
            >
              <ArrowLeft size={16} />
              <span>Kembali</span>
            </Button>
          </div>

          <div className="card border overflow-hidden bg-white shadow-sm">
            <div className="card-header p-0">
              <NavbarMenu
                tabs={tabs}
                activeTab={resolvedActiveTab}
                onTabChange={(tab) => {
                  setActiveTab(tab);
                  setSearchParams({
                    mapel: resolvedSelectedMapel?.id,
                    tab,
                  });
                }}
              />
            </div>

            {resolvedActiveTab !== "prota" && (
              <div className="border-b px-4 py-3 bg-light">
                <PerangkatAjarFilters
                  semester={filterSemester}
                  onSemesterChange={setFilterSemester}
                  semesterOptions={[
                    { value: "Ganjil", label: "Semester Ganjil" },
                    { value: "Genap", label: "Semester Genap" },
                  ]}
                />
              </div>
            )}

            <div className="card-body p-4">
              {resolvedActiveTab === "atp" && (
                <ArahTujuanPembelajaranPage
                  selectedGuruMapelId={selectedGuruMapelId}
                  selectedMapelNama={selectedMapelNama}
                  selectedMapelKodeList={selectedMapelKodeList}
                  selectedTa={filterTa}
                  selectedSemester={filterSemester}
                  taOptions={resolvedSelectedMapel?.taOptions || []}
                  onTaChange={setFilterTa}
                />
              )}
              {resolvedActiveTab === "prota" && (
                <ProtaPage
                  selectedGuruMapelId={selectedGuruMapelId}
                  selectedMapelNama={selectedMapelNama}
                  selectedMapelKodeList={selectedMapelKodeList}
                  selectedTa={filterTa}
                  taOptions={resolvedSelectedMapel?.taOptions || []}
                  onTaChange={setFilterTa}
                />
              )}
              {resolvedActiveTab === "prosem" && (
                <ProsemPage
                  selectedGuruMapelId={selectedGuruMapelId}
                  selectedMapelNama={selectedMapelNama}
                  selectedMapelKodeList={selectedMapelKodeList}
                  selectedTa={filterTa}
                  selectedSemester={filterSemester}
                  taOptions={resolvedSelectedMapel?.taOptions || []}
                  onTaChange={setFilterTa}
                />
              )}
              {resolvedActiveTab === "kktp" && (
                <KriteriaKetuntasanPage
                  selectedGuruMapelId={selectedGuruMapelId}
                  selectedMapelNama={selectedMapelNama}
                  selectedMapelKodeList={selectedMapelKodeList}
                  selectedTa={filterTa}
                  selectedSemester={filterSemester}
                  taOptions={resolvedSelectedMapel?.taOptions || []}
                  onTaChange={setFilterTa}
                />
              )}
              {resolvedActiveTab === "modul" && (
                <ModulAjarPage
                  selectedGuruMapelId={selectedGuruMapelId}
                  selectedMapelNama={selectedMapelNama}
                  selectedMapelKodeList={selectedMapelKodeList}
                  selectedTa={filterTa}
                  selectedSemester={filterSemester}
                  taOptions={resolvedSelectedMapel?.taOptions || []}
                  onTaChange={setFilterTa}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PerangkatAjarPage;
