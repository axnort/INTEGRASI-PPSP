import { useEffect, useMemo, useState, useCallback } from "react";
import { RefreshCw, Download } from "lucide-react";
import { useAlert } from "../../../hooks/useAlert.js";

import {
  fetchRekapPresensiKelasWali,
  exportRekapPresensiKelasWali,
} from "../../../api/kurikulum/apiPresensiSiswa.js";
import { fetchTahunAjaranAktif } from "../../../api/kurikulum/apiTahunAjaran.js";

import Button from "../../../components/ui/Button.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";

const PAGE_SIZE = 10;

function RekapPresensi() {
  const alert = useAlert();

  const [filterInput, setFilterInput] = useState("");
  const [appliedFilter, setAppliedFilter] = useState("");
  const [filterKelas, setFilterKelas] = useState("");
  const [activeKodeTa, setActiveKodeTa] = useState("");
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(PAGE_SIZE);

  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const handleSort = (key, direction) => {
    setSortConfig({ key, direction });
  };

  const getSortValue = useCallback((item, key) => {
    const valueMap = {
      namaSiswa: item.namaSiswa,
      nisn: item.nisn,
      kelas: item.kelas,
      hadir: isNaN(item.hadir) ? 0 : Number(item.hadir),
      alpha: isNaN(item.alpha) ? 0 : Number(item.alpha),
      sakit: isNaN(item.sakit) ? 0 : Number(item.sakit),
      izin: isNaN(item.izin) ? 0 : Number(item.izin),
      totalPresensi: isNaN(item.totalPresensi) ? 0 : Number(item.totalPresensi),
      persentaseKehadiran: (() => {
        const val = String(item.persentaseKehadiran || "").replace("%", "");
        return isNaN(val) ? 0 : Number(val);
      })(),
    };
    return valueMap[key] ?? "";
  }, []);

  const loadData = async () => {
      setIsLoading(true);

      try {
        const activeTaResponse = await fetchTahunAjaranAktif();
        const activeTa = activeTaResponse?.data || {};
        const kodeTa = activeTa?.KODE_TA ? String(activeTa.KODE_TA) : activeTa?.kode_ta ? String(activeTa.kode_ta) : "";

        if (!kodeTa) {
          throw new Error("Tahun ajaran aktif belum tersedia.");
        }

        const rekap = await fetchRekapPresensiKelasWali({ KODE_TA: kodeTa });

        setActiveKodeTa(kodeTa);
        setData(rekap);
      } catch (error) {
        setData(null);
        alert.error(error?.response?.data?.message || error?.message || "Gagal mengambil rekap presensi.");
      } finally {
        setIsLoading(false);
      }
    };

  useEffect(() => {
    let isMounted = true;

    const initialLoad = async () => {
      if (!isMounted) return;
      await loadData();
    };

    initialLoad();

    return () => {
      isMounted = false;
    };
  }, [alert]);

  const rows = useMemo(
    () => (Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : []),
    [data],
  );

  const kelasOptions = useMemo(
    () =>
      rows
        .map((row) => ({
          value: row.kelas || "",
          label: row.kelas || "-",
        }))
        .filter(
          (option, index, self) =>
            option.value &&
            self.findIndex((item) => item.value === option.value) === index,
        ),
    [rows],
  );

  const filteredRows = useMemo(() => {
    const normalizedKeyword = appliedFilter.trim().toLowerCase();
    const normalizedKelas = filterKelas.trim().toLowerCase();

    return rows.filter((row) => {
      const matchesKeyword =
        !normalizedKeyword ||
        [
          row.nama_siswa,
          row.nisn_siswa,
          row.kelas,
          row.kode_ta,
        ].some((value) =>
          String(value || "").toLowerCase().includes(normalizedKeyword),
        );

      const matchesKelas =
        !normalizedKelas ||
        String(row.kelas || "").toLowerCase() === normalizedKelas;

      return matchesKeyword && matchesKelas;
    });
  }, [rows, appliedFilter, filterKelas]);

  const totalRows = filteredRows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / perPage));

  const handleSearch = () => {
    setPage(1);
    setAppliedFilter(filterInput);
  };

  const openDetail = (row) => {
    setSelectedRow(row);
    setShowDetailModal(true);
  };

  const handleExport = async () => {
    setIsExporting(true);

    try {
      const response = await exportRekapPresensiKelasWali({ KODE_TA: activeKodeTa });
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `rekap_presensi_kelas_wali_${activeKodeTa}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      alert.success("Berhasil mengunduh rekap presensi kelas.");
    } catch (error) {
      alert.error(error?.response?.data?.message || error?.message || "Gagal export rekap presensi kelas.");
    } finally {
      setIsExporting(false);
    }
  };

  const tableRows = useMemo(
    () =>
      filteredRows.map((row, index) => ({
        no: index + 1,
        id: row.ID_SISWA_KELAS || `${row.ID_SISWA_TETAP || "siswa"}-${index}`,
        namaSiswa: row.nama_siswa || "-",
        nisn: row.nisn_siswa || "-",
        kelas: row.kelas || "-",
        hadir: row.hadir ?? 0,
        alpha: row.alpha ?? 0,
        sakit: row.sakit ?? 0,
        izin: row.izin ?? 0,
        totalPresensi: row.total_presensi ?? 0,
        persentaseKehadiran: `${row.persentase_kehadiran ?? 0}%`,
        raw: row,
      })),
    [filteredRows],
  );

  const sortedTableRows = useMemo(() => {
    if (!sortConfig.key) return tableRows;

    return [...tableRows].sort((a, b) => {
      let aValue = getSortValue(a, sortConfig.key);
      let bValue = getSortValue(b, sortConfig.key);

      if (aValue === null || aValue === undefined) aValue = "";
      if (bValue === null || bValue === undefined) bValue = "";

      if (typeof aValue === "string") aValue = aValue.toLowerCase();
      if (typeof bValue === "string") bValue = bValue.toLowerCase();

      if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [tableRows, sortConfig, getSortValue]);

  const paginatedRows = useMemo(() => {
    const startIndex = (page - 1) * perPage;

    return sortedTableRows
      .slice(startIndex, startIndex + perPage)
      .map((row, index) => ({
        ...row,
        no: startIndex + index + 1,
      }));
  }, [sortedTableRows, page, perPage]);

  const tableColumns = [
    { key: "no", label: "No", align: "center", sortable: false },
    { key: "namaSiswa", label: "Nama Siswa", sortable: true, render: (value) => value || "-" },
    { key: "nisn", label: "NISN", align: "center", sortable: true, render: (value) => value || "-" },
    { key: "kelas", label: "Kelas", align: "center", sortable: true },
    { key: "hadir", label: "Hadir", align: "center", sortable: true },
    { key: "alpha", label: "Alpha", align: "center", sortable: true },
    { key: "sakit", label: "Sakit", align: "center", sortable: true },
    { key: "izin", label: "Izin", align: "center", sortable: true },
    { key: "totalPresensi", label: "Total", align: "center", sortable: true },
    { key: "persentaseKehadiran", label: "% Kehadiran", align: "center", sortable: true },
    {
      key: "actions",
      label: "Aksi",
      align: "center",
      sortable: false,
      render: (_, row) => {
        const actions = [
          {
            label: "Detail",
            onClick: () => openDetail(row.raw),
            color: "var(--brand-primary-500)",
          },
        ];

        return (
          <div onClick={(event) => event.stopPropagation()}>
            <ActionMenu actions={actions} />
          </div>
        );
      },
    },
  ];

  return (
    <div className="p-3 p-lg-4">
      <div className="mx-auto" style={{ maxWidth: "1280px" }}>

      <DataTable
        columns={tableColumns}
        data={paginatedRows}
        onSort={handleSort}
        sort={{ key: sortConfig.key, dir: sortConfig.direction }}
        loading={isLoading}
        title="Rekap Presensi Siswa"
        emptyText="Data rekap presensi tidak tersedia."
        searchActions={(
            <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
                <SearchInput
                    value={filterInput}
                    onChange={(value) => {
                        setFilterInput(value);
                        if (value === "") {
                            setPage(1);
                            setAppliedFilter("");
                        }
                    }}
                    onSearch={handleSearch}
                    placeholder="Cari Nama/NISN..."
                    className="w-auto"
                />
            </div>
        )}
        headerActions={
            <div className="d-flex flex-wrap align-items-center gap-2 w-100">
                <Button
                    type="button"
                    variant="outline"
                    onClick={handleExport}
                    disabled={isExporting || rows.length === 0}
                >
                    <div className="flex items-center">
                        <Download size={16} className="me-2" />
                        {isExporting ? "Mengunduh..." : "Unduh"}
                    </div>
                </Button>
                <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
                    <FormSelect
                        value={filterKelas}
                        onChange={(e) => {
                            setFilterKelas(e.target.value);
                            setPage(1);
                        }}
                        options={kelasOptions}
                        placeholder="Semua Kelas"
                        wrapperClassName="mb-0"
                        className="form-select-sm"
                        style={{ width: "170px" }}
                    />
                </div>
            </div>
        }
        meta={{
            current_page: page,
            per_page: perPage,
            last_page: totalPages,
            total: totalRows
        }}
        onPageChange={(p) => setPage(p)}
        onPageSizeChange={(sz) => {
            setPerPage(sz);
            setPage(1);
        }}
      />

      <Modal
        isOpen={showDetailModal}
        onClose={() => setShowDetailModal(false)}
        title="Detail Rekap Presensi"
        subtitle="Rincian presensi per mata pelajaran"
        size="xl"
      >
        <div className="row g-3 mb-4">
            <div className="col-12 col-md-3">
                <div className="text-muted small">Nama Siswa</div>
                <div className="fw-semibold">{selectedRow?.nama_siswa || "-"}</div>
            </div>
            <div className="col-12 col-md-3">
                <div className="text-muted small">NISN</div>
                <div className="fw-semibold">{selectedRow?.nisn_siswa || "-"}</div>
            </div>
            <div className="col-12 col-md-3">
                <div className="text-muted small">Kelas</div>
                <div className="fw-semibold">{selectedRow?.kelas || "-"}</div>
            </div>
            <div className="col-12 col-md-3">
                <div className="text-muted small">Tahun Ajaran</div>
                <div className="fw-semibold">{selectedRow?.kode_ta || "-"}</div>
            </div>
        </div>

        <div className="table-responsive">
            <table className="table table-bordered table-striped mb-0">
                <thead className="table-light">
                    <tr>
                        <th>Mata Pelajaran</th>
                        <th className="text-center">Semester</th>
                        <th className="text-center">Hadir</th>
                        <th className="text-center">Alpha</th>
                        <th className="text-center">Sakit</th>
                        <th className="text-center">Izin</th>
                        <th className="text-center">Total</th>
                        <th className="text-center">% Hadir</th>
                    </tr>
                </thead>
                <tbody>
                    {Array.isArray(selectedRow?.detail_mapel) && selectedRow.detail_mapel.length > 0 ? (
                        selectedRow.detail_mapel.map((item, index) => (
                            <tr key={`${item.KODE_MAPEL || "mapel"}-${index}`}>
                                <td>{item.NAMA_MAPEL || "-"}</td>
                                <td className="text-center">{item.SEMESTER_MAPEL || "-"}</td>
                                <td className="text-center">{item.hadir ?? 0}</td>
                                <td className="text-center">{item.alpha ?? 0}</td>
                                <td className="text-center">{item.sakit ?? 0}</td>
                                <td className="text-center">{item.izin ?? 0}</td>
                                <td className="text-center fw-bold">{item.total_presensi ?? 0}</td>
                                <td className="text-center text-primary fw-bold">{item.persentase_kehadiran ?? 0}%</td>
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan={8} className="text-center text-muted py-4">
                                Detail presensi per mata pelajaran tidak tersedia.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
      </Modal>
      </div>
    </div>
  );
}

export default RekapPresensi;
