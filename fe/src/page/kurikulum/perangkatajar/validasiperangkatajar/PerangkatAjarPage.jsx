/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, ClipboardCheck, FileText, Layers3 } from "lucide-react";

import { fetchProta } from "../../../../api/kurikulum/apiProta";
import { fetchProsem } from "../../../../api/kurikulum/apiProsem";
import { fetchKkt } from "../../../../api/kurikulum/apiKriteriaKetuntasan";

import { useAuth } from "../../../../context/AuthContext";
import { useAlert } from "../../../../hooks/useAlert";

import ValidasiProta from "./ValidasiProta";
import ValidasiProsem from "./ValidasiProsem";
import ValidasiKriteriaKetuntasa from "./ValidasiKriteriaKetuntasa";
import MapelTable from "../../../../components/kurikulum/MapelTable";
import SearchInput from "../../../../components/ui/SearchInput";

const perangkatItems = [
  { id: "prota", label: "Prota", icon: FileText },
  { id: "prosem", label: "Prosem", icon: Layers3 },
  { id: "kktp", label: "KKTP", icon: ClipboardCheck },
];

const perangkatLabels = {
  prota: "Prota",
  prosem: "Prosem",
  kktp: "KKTP",
};

const semesterTabs = [
  { id: "Ganjil", label: "Semester Ganjil" },
  { id: "Genap", label: "Semester Genap" },
];

function slugifyMapelName(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/&/g, " dan ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getMapelInfoFromPerangkat(row = {}) {
  const mapel =
    row.atp?.guru?.mapel ||
    row.prota?.atp?.guru?.mapel ||
    {};
  const guru = row.atp?.guru || row.prota?.atp?.guru || {};
  const ta = mapel.tahun_ajaran?.TA || mapel.tahunAjaran?.TA || row.ALOKASI_TA || row.prota?.ALOKASI_TA || "";
  const semester =
    mapel.SEMESTER_MAPEL ||
    mapel.tahun_ajaran?.SEMESTER ||
    mapel.tahunAjaran?.SEMESTER ||
    row.ALOKASI_SEMESTER ||
    row.SEMESTER ||
    "";

  return {
    kodeMapel: mapel.KODE_MAPEL || guru.KODE_MAPEL || row.KODE_MAPEL || "",
    namaMapel: mapel.NAMA_MAPEL || row.NAMA_MAPEL || row.prota?.NAMA_MAPEL || guru.KODE_MAPEL || "-",
    ta: ta ? String(ta) : "",
    semester: semester ? String(semester) : "",
  };
}

function buildMapelRowsFromPerangkat(perangkatData = {}) {
  const grouped = new Map();
  const allRows = [
    ...(perangkatData.prota || []),
    ...(perangkatData.prosem || []),
    ...(perangkatData.kktp || []),
  ];

  allRows.forEach((row) => {
    const info = getMapelInfoFromPerangkat(row);
    const key = info.namaMapel.trim().toLowerCase();
    if (!key || key === "-") return;

    if (!grouped.has(key)) {
      grouped.set(key, {
        id: slugifyMapelName(info.namaMapel),
        title: info.namaMapel,
        namaMapel: info.namaMapel,
        kodeMapels: [],
        taList: [],
        semesters: [],
      });
    }

    const current = grouped.get(key);
    if (info.kodeMapel && !current.kodeMapels.includes(info.kodeMapel)) {
      current.kodeMapels.push(info.kodeMapel);
    }
    if (info.ta && !current.taList.includes(info.ta)) {
      current.taList.push(info.ta);
    }
    if (info.semester && !current.semesters.includes(info.semester)) {
      current.semesters.push(info.semester);
    }
  });

  return Array.from(grouped.values()).map((item) => ({
    ...item,
    subtitle: [
      item.kodeMapels.length ? `${item.kodeMapels.length} kode mapel` : null,
      item.taList.length ? `TA ${item.taList.join(" / ")}` : null,
      item.semesters.length ? `Semester ${item.semesters.join(" / ")}` : null,
    ]
      .filter(Boolean)
      .join(" - "),
    kodeMapelList: item.kodeMapels.join(","),
  }));
}

function PerangkatSidebar({ activePerangkat, onChange }) {
  return (
    <aside className="card border-0 shadow-sm p-3 bg-white" style={{ borderRadius: "12px" }}>
      <div className="px-2 py-2 text-xs font-bold uppercase tracking-wider text-muted mb-2">
        Perangkat Ajar
      </div>
      <div className="nav flex-column nav-pills gap-1">
        {perangkatItems.map((item) => {
          const Icon = item.icon;
          const active = activePerangkat === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              className={`w-100 border-0 py-2.5 px-3 d-flex align-items-center gap-3 transition-colors justify-content-start ${
                active
                  ? "bg-primary text-white font-semibold shadow-sm"
                  : "text-dark bg-transparent hover:bg-light"
              }`}
              style={{ borderRadius: "8px", cursor: "pointer", fontWeight: active ? "600" : "500", justifyContent: "flex-start" }}
            >
              <Icon size={18} />
              {item.label}
            </button>
          );
        })}
      </div>
    </aside>
  );
}

function NavbarMenu({ tabs, activeTab, onTabChange }) {
  return (
    <ul className="nav nav-tabs px-3 pt-2 bg-light border-bottom">
      {tabs.map((tab, index) => (
        <li className="nav-item" key={`${tab.id}-${index}`}>
          <button
            type="button"
            onClick={() => onTabChange(tab.id)}
            className={`nav-link border-0 border-bottom border-2 bg-transparent py-2.5 px-4 font-semibold text-sm ${
              activeTab === tab.id
                ? "active text-primary fw-bold border-primary"
                : "text-muted"
            }`}
            style={{
              borderBottom: activeTab === tab.id ? "2px solid #007bff" : "2px solid transparent",
              cursor: "pointer",
            }}
          >
            {tab.label}
          </button>
        </li>
      ))}
    </ul>
  );
}

function SubTabNav({ tabs = [], activeTab, onChange, className }) {
  return (
    <div className={`d-flex gap-1 rounded bg-light p-1 ${className || "mb-4"}`} style={{ width: "fit-content" }}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`btn btn-sm border-0 font-semibold px-3 py-1.5 transition-all ${
              isActive
                ? "btn-primary text-white shadow-sm"
                : "text-secondary bg-transparent"
            }`}
            style={{ borderRadius: "6px", cursor: "pointer", fontSize: "0.85rem" }}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}



function PerangkatAjarPage() {
  const alert = useAlert();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedMapel, setSelectedMapel] = useState(null);
  const [activePerangkat, setActivePerangkat] = useState("prota");
  const [activeSemester, setActiveSemester] = useState("Ganjil");
  const [activeSubTab, setActiveSubTab] = useState("semua");
  const [keyword, setKeyword] = useState("");
  const [appliedKeyword, setAppliedKeyword] = useState("");

  const [perangkatData, setPerangkatData] = useState({ prota: [], prosem: [], kktp: [] });
  const [isLoading, setIsLoading] = useState(false);

  const userMenus = useMemo(
      () => (Array.isArray(user?.menus) ? user.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []),
      [user]
  );

  const hasMenuAccess = useCallback(
      (...menuNames) => menuNames.some((menuName) => userMenus.includes(menuName)),
      [userMenus]
  );

  const canView = hasMenuAccess("prota_read", "prosem_read", "kktp_read", "prota_validate", "prosem_validate", "kktp_validate");

  const loadMapelData = useCallback(async () => {
    if (!canView) return;
    setIsLoading(true);
    try {
      const params = { per_page: 100, all_records: true };
      const results = await Promise.allSettled([
        fetchProta(params),
        fetchProsem(params),
        fetchKkt(params),
      ]);

      setPerangkatData({
        prota: results[0].status === "fulfilled" && Array.isArray(results[0].value?.data) ? results[0].value.data : [],
        prosem: results[1].status === "fulfilled" && Array.isArray(results[1].value?.data) ? results[1].value.data : [],
        kktp: results[2].status === "fulfilled" && Array.isArray(results[2].value?.data) ? results[2].value.data : [],
      });
    } catch {
      alert.error("Gagal memuat mata pelajaran.");
    } finally {
      setIsLoading(false);
    }
  }, [canView, alert]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadMapelData();
    });
  }, [loadMapelData]);

  const mapelRows = useMemo(() => buildMapelRowsFromPerangkat(perangkatData), [perangkatData]);
  const selectedFromUrl = useMemo(() => {
    const mapelId = searchParams.get("mapel");
    if (!mapelId) return null;
    return mapelRows.find((item) => item.id === mapelId) || null;
  }, [mapelRows, searchParams]);

  const resolvedSelectedMapel = selectedMapel || selectedFromUrl;
  const resolvedPerangkat = searchParams.get("perangkat") || activePerangkat;
  const resolvedSemester = searchParams.get("semester") || activeSemester;
  const resolvedSubTab = searchParams.get("tab") || activeSubTab;
  const statusFilter = resolvedSubTab === "menunggu" ? "Menunggu Verifikasi" : "";
  const selectedMapelKodeList = resolvedSelectedMapel?.kodeMapelList || resolvedSelectedMapel?.kodeMapels?.join(",") || "";
  const selectedMapelNama = resolvedSelectedMapel?.namaMapel || resolvedSelectedMapel?.title || "";

  const statusTabs = [
    { id: "semua", label: `Semua ${perangkatLabels[resolvedPerangkat] || "Data"}` },
    { id: "menunggu", label: "Menunggu Verifikasi" },
  ];

  const updateParams = (next = {}) => {
    const mapel = next.mapel ?? resolvedSelectedMapel?.id;
    const perangkat = next.perangkat ?? resolvedPerangkat;
    const semester = next.semester ?? resolvedSemester;
    const tab = next.tab ?? resolvedSubTab;
    setSearchParams(mapel ? { mapel, perangkat, semester, tab } : {});
  };

  const handleSelectMapel = (item) => {
    setSelectedMapel(item);
    setActivePerangkat("prota");
    setActiveSemester("Ganjil");
    setActiveSubTab("semua");
    setKeyword("");
    setAppliedKeyword("");
    setSearchParams({ mapel: item.id, perangkat: "prota", semester: "Ganjil", tab: "semua" });
  };

  const handleBack = () => {
    setSelectedMapel(null);
    setActivePerangkat("prota");
    setActiveSemester("Ganjil");
    setActiveSubTab("semua");
    setKeyword("");
    setAppliedKeyword("");
    setSearchParams({});
  };

  const handlePerangkatChange = (perangkat) => {
    setActivePerangkat(perangkat);
    setActiveSubTab("semua");
    setKeyword("");
    setAppliedKeyword("");
    updateParams({ perangkat, tab: "semua" });
  };

  const handleSemesterChange = (semester) => {
    setActiveSemester(semester);
    setActiveSubTab("semua");
    setKeyword("");
    setAppliedKeyword("");
    updateParams({ semester, tab: "semua" });
  };

  const handleSubTabChange = (tab) => {
    setActiveSubTab(tab);
    setKeyword("");
    setAppliedKeyword("");
    updateParams({ tab });
  };

  const handleSearch = (val) => {
    setAppliedKeyword(val);
  };

  if (!canView) {
    return (
      <div className="alert alert-danger m-3" role="alert">
        Akses ditolak untuk memuat perangkat ajar.
      </div>
    );
  }

  return (
    <div className="p-0">

      {!resolvedSelectedMapel ? (
        <MapelTable
          data={mapelRows}
          loading={isLoading}
          emptyMessage="Data mapel tidak tersedia."
          activeMapelId={resolvedSelectedMapel?.id}
          onSelectMapel={handleSelectMapel}
        />
      ) : (
        <div className="space-y-4">
          <div className="mb-3">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-2"
              onClick={handleBack}
              style={{ borderRadius: "8px", cursor: "pointer" }}
            >
              <ArrowLeft size={16} />
              Kembali
            </button>
          </div>

          <div className="row g-4">
            <div className="col-12 col-lg-3">
              <PerangkatSidebar
                activePerangkat={resolvedPerangkat}
                onChange={handlePerangkatChange}
              />
            </div>

            <div className="col-12 col-lg-9">
              <div className="card shadow-sm border-0 bg-white" style={{ borderRadius: "12px", overflow: "hidden" }}>
                <NavbarMenu
                  tabs={semesterTabs}
                  activeTab={resolvedSemester}
                  onTabChange={handleSemesterChange}
                />

                <div className="card-body p-4">
                  <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
                    <SubTabNav
                      tabs={statusTabs}
                      activeTab={resolvedSubTab}
                      onChange={handleSubTabChange}
                      className="mb-0"
                    />
                    <SearchInput
                      value={keyword}
                      onChange={(val) => {
                        setKeyword(val);
                        if (val === "") {
                          setAppliedKeyword("");
                        }
                      }}
                      onSearch={handleSearch}
                      placeholder={`Cari ${perangkatLabels[resolvedPerangkat] || "Data"}...`}
                      className="w-auto"
                    />
                  </div>

                  {resolvedPerangkat === "prota" ? (
                    <ValidasiProta
                      selectedMapelKodeList={selectedMapelKodeList}
                      selectedMapelNama={selectedMapelNama}
                      semesterFilter={resolvedSemester}
                      statusFilter={statusFilter}
                      appliedKeyword={appliedKeyword}
                    />
                  ) : null}
                  {resolvedPerangkat === "prosem" ? (
                    <ValidasiProsem
                      selectedMapelKodeList={selectedMapelKodeList}
                      selectedMapelNama={selectedMapelNama}
                      semesterFilter={resolvedSemester}
                      statusFilter={statusFilter}
                      appliedKeyword={appliedKeyword}
                    />
                  ) : null}
                  {resolvedPerangkat === "kktp" ? (
                    <ValidasiKriteriaKetuntasa
                      selectedMapelKodeList={selectedMapelKodeList}
                      selectedMapelNama={selectedMapelNama}
                      semesterFilter={resolvedSemester}
                      statusFilter={statusFilter}
                      appliedKeyword={appliedKeyword}
                    />
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PerangkatAjarPage;
