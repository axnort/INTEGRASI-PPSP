import { useEffect, useState, useMemo, useCallback } from "react";
import api from "../../../../../api/sarpras/axiosInstance";
import { useAuth } from "../../../../../hooks/sarpras/useAuth";
import DataTable from "../../../../../components/ui/DataTable.jsx";
import SearchInput from "../../../../../components/ui/SearchInput.jsx";
import FormSelect from "../../../../../components/ui/FormSelect.jsx";
import Badge from "../../../../../components/ui/Badge.jsx";
import Button from "../../../../../components/ui/Button.jsx";

const KONDISI_OPT = ["Semua", "Baik", "Rusak"];

export default function DaftarFasilitas() {
  const { roleCode } = useAuth();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [kondisiFilter, setKondisiFilter] = useState("Semua");
  const [activeStatFilter, setActiveStatFilter] = useState(null); // tracks which stat card is active
  const [expandedRoom, setExpandedRoom] = useState(null);
  const [viewMode, setViewMode] = useState("grid"); // "grid" or "table"

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/mst-ruang/fasilitas");
      setData(Array.isArray(res.data) ? res.data : []);
    } catch {
      setData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();

    const intervalId = setInterval(() => {
      fetchData();
    }, 15000);

    const handleFocus = () => {
      fetchData();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchData();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [fetchData]);

  // Handle stat card click — sets both the chip filter and stat highlight
  const handleStatClick = (statKey) => {
    if (activeStatFilter === statKey) {
      // Toggle off — reset to Semua
      setActiveStatFilter(null);
      setKondisiFilter("Semua");
    } else {
      setActiveStatFilter(statKey);
      if (statKey === "total" || statKey === "inventaris") {
        setKondisiFilter("Semua");
      } else if (statKey === "baik") {
        setKondisiFilter("Baik");
      } else if (statKey === "rusak") {
        setKondisiFilter("Rusak");
      }
    }
  };

  // Sync: when chip is clicked, clear stat highlight
  const handleChipClick = (k) => {
    setKondisiFilter(k);
    setActiveStatFilter(null);
  };

  const filtered = useMemo(() =>
    data.filter(d => {
      const matchSearch = !search ||
        d.NAMA_RUANG?.toLowerCase().includes(search.toLowerCase()) ||
        String(d.ID_RUANG).includes(search);
      let matchKondisi;
      if (kondisiFilter === "Semua") {
        matchKondisi = true;
      } else if (kondisiFilter === "Rusak") {
        matchKondisi = d.KONDISI_RUANGAN === "Rusak";
      } else {
        matchKondisi = d.KONDISI_RUANGAN === kondisiFilter;
      }
      return matchSearch && matchKondisi;
    }),
    [data, search, kondisiFilter]);

  const stats = useMemo(() => ({
    totalRuangan: data.length,
    totalInventaris: data.reduce((sum, d) => sum + (d.jumlah_inventaris || 0), 0),
    baik: data.filter(d => d.KONDISI_RUANGAN === "Baik").length,
    rusak: data.filter(d => d.KONDISI_RUANGAN === "Rusak").length,
  }), [data]);

  const kondisiBadge = (k) => ({
    "Baik": "kondisi-baik",
    "Rusak": "kondisi-berat",
  }[k] || "kondisi-unknown");

  const kondisiIcon = (k) => ({
    "Baik": "✅",
    "Rusak": "🔴",
  }[k] || "❓");

  const invKondisiBadge = (k) => ({
    "Baik": "text-bg-success",
    "Rusak": "text-bg-danger",
  }[k] || "text-bg-secondary");

  const toggleExpand = (id) => {
    setExpandedRoom(expandedRoom === id ? null : id);
  };

  const badgeVariant = (value) => ({ "Baik": "success", "Rusak": "danger" }[value] || "secondary");

  const columns = [
    { key: "ID_RUANG", label: "ID", align: "center", render: (value) => <code className="adminlte-code">{value}</code> },
    { key: "NAMA_RUANG", label: "Nama Ruangan", render: (value) => <span className="fw-semibold">{value}</span> },
    { key: "LUAS", label: "Luas", render: (value) => value ? `${value} m2` : "-" },
    { key: "KAPASITAS", label: "Kapasitas", render: (value) => value ? `${value} orang` : "-" },
    { key: "KONDISI_RUANGAN", label: "Kondisi", render: (value) => <Badge variant={badgeVariant(value)}>{value || "-"}</Badge> },
    { key: "jumlah_inventaris", label: "Inventaris", align: "center", render: (value) => <span className="badge text-bg-secondary">{value || 0} item</span> },
    {
      key: "actions",
      label: "Aksi",
      sortable: false,
      align: "center",
      render: (_, room) => (
        <button type="button" className="btn btn-sm btn-info text-white" onClick={() => toggleExpand(room.ID_RUANG)}>
          {expandedRoom === room.ID_RUANG ? "Tutup" : "Detail"}
        </button>
      ),
    },
  ];

  const selectedRoom = filtered.find(room => room.ID_RUANG === expandedRoom);

  return (
    <div style={{ padding: 0 }}>
      {!loading && (
        <div className="row g-3 mb-3">
          {[
            { key: "total", label: "Total Ruangan", value: stats.totalRuangan, icon: "bi-building" },
            { key: "inventaris", label: "Total Inventaris", value: stats.totalInventaris, icon: "bi-box-seam" },
            { key: "baik", label: "Kondisi Baik", value: stats.baik, icon: "bi-check-circle" },
            { key: "rusak", label: "Ruangan Rusak", value: stats.rusak, icon: "bi-exclamation-triangle" },
          ].map((stat) => (
            <div className="col-sm-6 col-xl-3" key={stat.key}>
              <button type="button" className="card shadow-sm border-0 w-100 text-start" style={{ borderRadius: 8 }} onClick={() => handleStatClick(stat.key)}>
                <div className="card-body d-flex align-items-center gap-3">
                  <div className="rounded bg-primary text-white d-inline-flex align-items-center justify-content-center" style={{ width: 42, height: 42 }}>
                    <i className={`bi ${stat.icon}`}></i>
                  </div>
                  <div>
                    <div className="h4 mb-0 fw-bold">{stat.value}</div>
                    <div className="text-muted small">{stat.label}</div>
                  </div>
                </div>
              </button>
            </div>
          ))}
        </div>
      )}

      <DataTable
        columns={columns}
        data={filtered}
        loading={loading}
        emptyText="Tidak ada fasilitas ditemukan."
        title="Daftar Fasilitas"
        searchActions={
          <div className="d-flex flex-wrap align-items-center gap-2">
            <SearchInput placeholder="Cari nama ruangan atau ID..." value={search} onChange={setSearch} onSearch={setSearch} />
            <FormSelect value={kondisiFilter} onChange={e => handleChipClick(e.target.value)} options={KONDISI_OPT.map(k => ({ value: k, label: k }))} wrapperClassName="mb-0" className="form-select-sm" style={{ width: 140 }} />
            <Button variant="secondary" size="sm" onClick={fetchData}>Refresh</Button>
            <span className="badge text-bg-secondary">{filtered.length} ruangan</span>
          </div>
        }
      />

      {selectedRoom && (
        <div className="card shadow-sm border-0 mt-3" style={{ borderRadius: 8 }}>
          <div className="card-header bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
              <h3 className="card-title mb-0 fw-bold">Inventaris {selectedRoom.NAMA_RUANG}</h3>
              <small className="text-muted">ID: {selectedRoom.ID_RUANG}</small>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setExpandedRoom(null)}>Tutup</Button>
          </div>
          <div className="card-body p-0">
            {selectedRoom.inventaris && selectedRoom.inventaris.length > 0 ? (
              <div className="table-responsive">
                <table className="table table-striped-even table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th className="px-3 py-2">Nama</th>
                      <th className="px-3 py-2">Kode</th>
                      <th className="px-3 py-2">Merek</th>
                      <th className="px-3 py-2">Kondisi</th>
                      <th className="px-3 py-2">Lokasi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedRoom.inventaris.map((inv, idx) => (
                      <tr key={inv.ID_INVENTARIS || idx}>
                        <td className="px-3 py-2 fw-semibold">{inv.NAMA_INVENTARIS || "-"}</td>
                        <td className="px-3 py-2"><code className="adminlte-code">{inv.KODE_INVENTARIS || "-"}</code></td>
                        <td className="px-3 py-2">{inv.MEREK_INV || "-"}</td>
                        <td className="px-3 py-2"><Badge variant={badgeVariant(inv.KONDISI_TERAKHIR_INV)}>{inv.KONDISI_TERAKHIR_INV || "-"}</Badge></td>
                        <td className="px-3 py-2">{selectedRoom.NAMA_RUANG}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center text-muted py-4">Belum ada inventaris di ruangan ini</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
