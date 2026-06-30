import { useEffect, useMemo, useState, useCallback } from "react";
import { useAlert } from "../../hooks/useAlert.js";
import DataTable from "../../components/ui/DataTable.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Button from "../../components/ui/Button.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import { fetchPresensiSiswaDetail } from "../../api/kurikulum/apiPresensiSiswa.js";

export default function PresensiPage() {
  const alert = useAlert();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  const [keyword, setKeyword] = useState("");
  const [filterInput, setFilterInput] = useState("");
  const [filterMapel, setFilterMapel] = useState("");

  const [showDetail, setShowDetail] = useState(false);
  const [selectedRow, setSelectedRow] = useState(null);

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (keyword.trim()) {
        params.NAMA_MAPEL = keyword.trim();
      }
      const resp = await fetchPresensiSiswaDetail(params);
      const rawData = resp?.data || resp || [];
      setData(rawData);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal memuat data presensi.");
    } finally {
      setLoading(false);
    }
  }, [keyword, alert]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!active) return;
      await loadData();
    };
    run();
    return () => {
      active = false;
    };
  }, [loadData]);

  const mapelOptions = useMemo(() => {
    const list = Array.isArray(data) ? data : [];
    return list
      .map((row) => ({
        value: row.NAMA_MAPEL || "",
        label: row.NAMA_MAPEL || "-",
      }))
      .filter(
        (option, index, self) =>
          option.value && self.findIndex((item) => item.value === option.value) === index
      );
  }, [data]);

  const filteredRows = useMemo(() => {
    const list = Array.isArray(data) ? data : [];
    const normalizedFilter = filterMapel.trim().toLowerCase();
    if (!normalizedFilter) return list;

    return list.filter(
      (row) => String(row.NAMA_MAPEL || "").toLowerCase() === normalizedFilter
    );
  }, [data, filterMapel]);

  const presensiRows = useMemo(() => {
    return filteredRows.flatMap((row, rowIndex) => {
      const details = Array.isArray(row.detail_presensi) ? row.detail_presensi : [];

      return details.map((detail, detailIndex) => ({
        id: detail.ID_PRESENSI_SISWA || `${row.KODE_MAPEL || "mapel"}-${rowIndex}-${detailIndex}`,
        mapel: row.NAMA_MAPEL || row.KODE_MAPEL || "-",
        kelas: row.kelas || "-",
        kodeTa: row.kode_ta || "-",
        tanggal: detail.tanggal_jadwal || "-",
        hari: detail.hari_jadwal || "-",
        jam: detail.jam_mulai || detail.jam_selesai
          ? `${detail.jam_mulai || "-"} - ${detail.jam_selesai || "-"}`
          : "-",
        status: detail.status_presensi || "-",
        raw: {
          ...detail,
          KODE_MAPEL: row.KODE_MAPEL,
          NAMA_MAPEL: row.NAMA_MAPEL,
          kelas: row.kelas,
          kode_ta: row.kode_ta,
        },
      }));
    });
  }, [filteredRows]);

  const summary = useMemo(() => {
    return presensiRows.reduce(
      (acc, row) => {
        const status = String(row.status || "").trim().toLowerCase();
        if (["hadir", "h"].includes(status)) acc.total_hadir += 1;
        if (["alpha", "a"].includes(status)) acc.total_alpha += 1;
        if (["sakit", "s"].includes(status)) acc.total_sakit += 1;
        if (["izin", "i"].includes(status)) acc.total_izin += 1;
        acc.total_presensi += 1;
        return acc;
      },
      {
        total_hadir: 0,
        total_alpha: 0,
        total_sakit: 0,
        total_izin: 0,
        total_presensi: 0,
      }
    );
  }, [presensiRows]);

  const persentaseKehadiran = useMemo(() => {
    if (summary.total_presensi === 0) return 0;
    return Math.round((summary.total_hadir / summary.total_presensi) * 10000) / 100;
  }, [summary]);

  const meta = useMemo(() => {
    return {
      current_page: page,
      per_page: perPage,
      last_page: Math.max(1, Math.ceil(presensiRows.length / perPage)),
      total: presensiRows.length,
    };
  }, [presensiRows, page, perPage]);

  const paginatedRows = useMemo(() => {
    const startIndex = (page - 1) * perPage;
    return presensiRows.slice(startIndex, startIndex + perPage);
  }, [presensiRows, page, perPage]);

  const tableColumns = [
    { key: "no", label: "No", align: "center" },
    { key: "mapel", label: "Mata Pelajaran", align: "left" },
    { key: "kelas", label: "Kelas", align: "center" },
    { key: "kodeTa", label: "Tahun Ajaran", align: "center" },
    { key: "tanggal", label: "Tanggal", align: "center" },
    { key: "hari", label: "Hari", align: "center" },
    { key: "jam", label: "Jam", align: "center" },
    {
      key: "status",
      label: "Status",
      align: "center",
      render: (val) => {
        let badgeClass = "bg-secondary text-white";
        const normalized = String(val).toLowerCase();
        if (["hadir", "h"].includes(normalized)) badgeClass = "bg-success text-white";
        else if (["alpha", "a"].includes(normalized)) badgeClass = "bg-danger text-white";
        else if (["sakit", "s"].includes(normalized)) badgeClass = "bg-warning text-dark";
        else if (["izin", "i"].includes(normalized)) badgeClass = "bg-primary text-white";
        return <span className={`badge ${badgeClass}`}>{val}</span>;
      },
    },
    {
      key: "aksi",
      label: "Aksi",
      align: "center",
      render: (_, row) => {
        const actions = [
          {
            label: "Detail",
            onClick: () => {
              setSelectedRow(row);
              setShowDetail(true);
            },
            color: "var(--brand-primary-500)",
          },
        ];
        return (
          <div onClick={(e) => e.stopPropagation()}>
            <ActionMenu actions={actions} />
          </div>
        );
      },
    },
  ];

  return (
    <div className="p-0">
      {/* Summary Cards */}
      <div className="row g-3 mb-4 text-start">
        <div className="col-6 col-md-4 col-xl-2">
          <div className="card border-0 shadow-sm p-3 bg-white" style={{ borderRadius: "8px" }}>
            <small className="text-muted d-block mb-1">Hadir</small>
            <h4 className="fw-bold mb-0 text-success">{summary.total_hadir}</h4>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <div className="card border-0 shadow-sm p-3 bg-white" style={{ borderRadius: "8px" }}>
            <small className="text-muted d-block mb-1">Alpha</small>
            <h4 className="fw-bold mb-0 text-danger">{summary.total_alpha}</h4>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <div className="card border-0 shadow-sm p-3 bg-white" style={{ borderRadius: "8px" }}>
            <small className="text-muted d-block mb-1">Sakit</small>
            <h4 className="fw-bold mb-0 text-warning">{summary.total_sakit}</h4>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <div className="card border-0 shadow-sm p-3 bg-white" style={{ borderRadius: "8px" }}>
            <small className="text-muted d-block mb-1">Izin</small>
            <h4 className="fw-bold mb-0 text-primary">{summary.total_izin}</h4>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <div className="card border-0 shadow-sm p-3 bg-white" style={{ borderRadius: "8px" }}>
            <small className="text-muted d-block mb-1">Total</small>
            <h4 className="fw-bold mb-0 text-dark">{summary.total_presensi}</h4>
          </div>
        </div>
        <div className="col-6 col-md-4 col-xl-2">
          <div className="card border-0 shadow-sm p-3 bg-white" style={{ borderRadius: "8px" }}>
            <small className="text-muted d-block mb-1">Kehadiran</small>
            <h4 className="fw-bold mb-0 text-info">{persentaseKehadiran}%</h4>
          </div>
        </div>
      </div>

      <div className="alert alert-success text-start mt-3 mb-3" role="alert">
        Riwayat ini menampilkan setiap presensi pada kelas dan tahun ajaran yang terhubung dengan akun siswa.
      </div>

      <DataTable
        title="Daftar Riwayat Presensi"
        columns={tableColumns}
        data={paginatedRows}
        loading={loading}
        emptyText="Data presensi tidak tersedia."
        meta={meta}
        onPageChange={(nextPage) => setPage(nextPage)}
        onPageSizeChange={(nextSize) => {
          setPerPage(nextSize);
          setPage(1);
        }}
        searchActions={
          <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
            <SearchInput
              placeholder="Cari mapel..."
              value={filterInput}
              onChange={(val) => {
                setFilterInput(val);
                if (val === "") {
                  setKeyword("");
                }
              }}
              onSearch={() => {
                setKeyword(filterInput);
                setPage(1);
              }}
              className="w-auto"
            />
          </div>
        }
        headerActions={
          <div className="d-flex flex-wrap align-items-center gap-2 w-100">
            <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
              <FormSelect
                value={filterMapel}
                onChange={(e) => {
                  setFilterMapel(e.target.value);
                  setPage(1);
                }}
                options={[{ value: "", label: "Semua Mapel" }, ...mapelOptions.map(opt => ({ value: opt.value, label: opt.label }))]}
                placeholder={null}
                wrapperClassName="mb-0"
                style={{ width: "200px" }}
              />
            </div>
          </div>
        }
      />

      {/* Detail Modal */}
      {showDetail && selectedRow && (
        <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title="Detail Presensi" size="md">
          <div className="table-responsive text-start">
            <table className="table table-striped table-sm">
              <tbody>
                <tr>
                  <th style={{ width: "40%" }}>Mata Pelajaran</th>
                  <td>{selectedRow.raw?.NAMA_MAPEL || "-"}</td>
                </tr>
                <tr>
                  <th>Kelas</th>
                  <td>{selectedRow.raw?.kelas || "-"}</td>
                </tr>
                <tr>
                  <th>Tahun Ajaran</th>
                  <td>{selectedRow.raw?.kode_ta || "-"}</td>
                </tr>
                <tr>
                  <th>Tanggal</th>
                  <td>{selectedRow.raw?.tanggal_jadwal || "-"}</td>
                </tr>
                <tr>
                  <th>Hari</th>
                  <td>{selectedRow.raw?.hari_jadwal || "-"}</td>
                </tr>
                <tr>
                  <th>Jam Mulai</th>
                  <td>{selectedRow.raw?.jam_mulai || "-"}</td>
                </tr>
                <tr>
                  <th>Jam Selesai</th>
                  <td>{selectedRow.raw?.jam_selesai || "-"}</td>
                </tr>
                <tr>
                  <th>Status</th>
                  <td>
                    <span className={`badge ${
                      ["hadir", "h"].includes(String(selectedRow.raw?.status_presensi).toLowerCase()) ? "bg-success" : "bg-danger"
                    }`}>
                      {selectedRow.raw?.status_presensi || "-"}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="d-flex justify-content-end mt-3">
            <Button variant="secondary" onClick={() => setShowDetail(false)}>
              Tutup
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
