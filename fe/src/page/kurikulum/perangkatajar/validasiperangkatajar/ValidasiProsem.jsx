/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState, useCallback } from "react";
import { fetchProsem, searchProsem, verifyProsem } from "../../../../api/kurikulum/apiProsem";
import DataTable from "../../../../components/ui/DataTable";
import Modal from "../../../../components/ui/Modal";
import ActionMenu from "../../../../components/ActionMenu";
import { useAuth } from "../../../../context/AuthContext";
import { useAlert } from "../../../../hooks/useAlert";

const WAITING_STATUS = "Menunggu Verifikasi";

const collectRoleNames = (user) => {
  const names = [];

  if (Array.isArray(user?.jabatan_roles)) {
      user.jabatan_roles.forEach((role) => {
          names.push(role?.deskripsi_jabatan, role?.DESKRIPSI_JABATAN, role?.name);
      });
  }

  if (Array.isArray(user?.jabatan)) {
      user.jabatan.forEach((role) => {
          names.push(role?.deskripsi_jabatan, role?.DESKRIPSI_JABATAN, role?.name);
      });
  }

  names.push(
      user?.jabatan_aktif?.deskripsi_jabatan,
      user?.jabatan_aktif?.DESKRIPSI_JABATAN,
      user?.jabatan_fungsional,
      user?.role,
  );

  return names.filter(Boolean).map((name) => String(name).toLowerCase());
};

function getMapelName(row) {
  if (!row) return "-";
  return row.prota?.NAMA_MAPEL || row.prota?.atp?.guru?.mapel?.NAMA_MAPEL || row.prota?.atp?.guru?.KODE_MAPEL || "-";
}

function getGuruName(row) {
  if (!row) return "-";
  return row.prota?.atp?.guru?.karyawan?.NAMA_KARYAWAN || row.prota?.atp?.guru?.NIP_KARYAWAN || "-";
}

function formatJadwal(row) {
  if (!row) return "-";
  const jadwal = Array.isArray(row.jadwal_prosem) ? row.jadwal_prosem : [];
  if (jadwal.length) {
    return jadwal.map((item) => `${item.ALOKASI_BULAN} minggu ${item.ALOKASI_MINGGU}`).join(", ");
  }
  return [row.ALOKASI_BULAN, row.ALOKASI_MINGGU ? `minggu ${row.ALOKASI_MINGGU}` : null]
    .filter(Boolean)
    .join(" ");
}

function getJadwalRows(row) {
  if (!row) return [];
  const jadwal = Array.isArray(row.jadwal_prosem) ? row.jadwal_prosem : [];
  if (jadwal.length) {
    return jadwal
      .map((item, index) => ({
        id: `${item.ALOKASI_BULAN || item.bulan || "bulan"}-${item.ALOKASI_MINGGU || item.minggu || index}`,
        bulan: item.ALOKASI_BULAN || item.bulan || "-",
        minggu: item.ALOKASI_MINGGU || item.minggu || "-",
      }))
      .filter((item) => item.bulan !== "-" || item.minggu !== "-");
  }

  if (row.ALOKASI_BULAN || row.ALOKASI_MINGGU) {
    return [
      {
        id: "alokasi-utama",
        bulan: row.ALOKASI_BULAN || "-",
        minggu: row.ALOKASI_MINGGU || "-",
      },
    ];
  }

  return [];
}

function AlokasiTable({ row }) {
  const jadwalRows = getJadwalRows(row);

  if (!jadwalRows.length) {
    return "-";
  }

  return (
    <div className="table-responsive border rounded" style={{ maxWidth: "400px" }}>
      <table className="table table-bordered table-striped table-sm m-0" style={{ fontSize: "0.85rem" }}>
        <thead className="table-light">
          <tr>
            <th className="text-center" style={{ width: "60px" }}>No</th>
            <th>Bulan</th>
            <th className="text-center" style={{ width: "100px" }}>Minggu</th>
          </tr>
        </thead>
        <tbody>
          {jadwalRows.map((item, index) => (
            <tr key={item.id}>
              <td className="text-center">{index + 1}</td>
              <td>{item.bulan}</td>
              <td className="text-center">{item.minggu}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ValidasiProsem({
  selectedMapelKode = "",
  selectedMapelKodeList = "",
  semesterFilter,
  statusFilter,
  appliedKeyword = "",
}) {
  const alert = useAlert();
  const { user } = useAuth();

  const userMenus = useMemo(
      () => (Array.isArray(user?.menus) ? user.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []),
      [user]
  );

  const hasMenuAccess = useCallback(
      (...menuNames) => menuNames.some((menuName) => userMenus.includes(menuName)),
      [userMenus]
  );

  const canView = hasMenuAccess("prosem_read");
  const hasValidateAccess = hasMenuAccess("prosem_validate");
  const isKepsekRole = collectRoleNames(user).some((roleName) => (
      roleName.includes("kepala sekolah") || roleName.includes("kepsek")
  ));
  const canValidate = hasValidateAccess || (isKepsekRole && canView);

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const [selectedRow, setSelectedRow] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const queryParams = useMemo(
    () => ({
      page,
      per_page: perPage,
      all_records: true,
      ...(selectedMapelKode ? { KODE_MAPEL: selectedMapelKode } : {}),
      ...(selectedMapelKodeList ? { KODE_MAPEL_LIST: selectedMapelKodeList } : {}),
      ...(semesterFilter ? { ALOKASI_SEMESTER: semesterFilter } : {}),
      ...(statusFilter ? { STATUS_PROSEM: statusFilter } : {}),
    }),
    [page, perPage, selectedMapelKode, selectedMapelKodeList, semesterFilter, statusFilter],
  );

  const loadData = useCallback(async () => {
    if (!canView) return;
    setIsLoading(true);
    try {
      const response = appliedKeyword.trim()
        ? await searchProsem(appliedKeyword.trim(), queryParams)
        : await fetchProsem(queryParams);

      setRows(Array.isArray(response?.data) ? response.data : []);
      setMeta(response?.meta || null);
    } catch (error) {
      const msg = error?.response?.data?.message || error?.message || "Gagal mengambil data Prosem.";
      alert.error(msg);
    } finally {
      setIsLoading(false);
    }
  }, [canView, appliedKeyword, queryParams, alert]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadData();
    });
  }, [queryParams, appliedKeyword]);

  useEffect(() => {
    Promise.resolve().then(() => {
      setPage(1);
    });
  }, [appliedKeyword, selectedMapelKode, selectedMapelKodeList, semesterFilter, statusFilter]);

  const handleVerify = async (status) => {
    if (!selectedRow?.ID_PROSEM) return;
    setIsActionLoading(true);
    try {
      await verifyProsem(selectedRow.ID_PROSEM, status);
      alert.success(`Status Prosem berhasil diperbarui menjadi ${status}.`);
      setShowConfirm(false);
      setSelectedRow(null);
      loadData();
    } catch (error) {
      const msg = error?.response?.data?.message || "Gagal memverifikasi Prosem.";
      alert.error(msg);
    } finally {
      setIsActionLoading(false);
    }
  };

  const tableRows = useMemo(
    () =>
      rows.map((row, index) => ({
        no: (page - 1) * perPage + index + 1,
        id: row.ID_PROSEM || index + 1,
        materi: row.prota?.POKOK_MATERI || "-",
        semester: row.ALOKASI_SEMESTER || row.SEMESTER || "-",
        jadwal: formatJadwal(row) || "-",
        mapel: getMapelName(row),
        guru: getGuruName(row),
        status: row.STATUS_PROSEM || "-",
        raw: row,
      })),
    [rows, page, perPage],
  );

  const columns = [
    { key: "no", label: "No", align: "center" },
    { key: "materi", label: "Pokok Materi" },
    { key: "semester", label: "Semester", align: "center" },
    { key: "jadwal", label: "Alokasi" },
    { key: "mapel", label: "Mata Pelajaran" },
    { key: "guru", label: "Guru" },
    {
      key: "status",
      label: "Status",
      align: "center",
      render: (val) => {
        let badgeClass = "badge bg-secondary";
        if (val === "Terverifikasi") badgeClass = "badge bg-success";
        else if (val === "Revisi") badgeClass = "badge bg-warning text-dark";
        else if (val === "Menunggu Verifikasi") badgeClass = "badge bg-info text-white";
        return <span className={badgeClass}>{val}</span>;
      }
    },
    {
      key: "actions",
      label: "Aksi",
      align: "center",
      render: (_, row) => {
        const actions = [
          {
            label: "Detail",
            onClick: () => {
              setSelectedRow(row.raw);
              setShowDetail(true);
            },
          },
          ...(canValidate && statusFilter === WAITING_STATUS && row.status === WAITING_STATUS
            ? [
                {
                  label: "Verifikasi",
                  onClick: () => {
                    setSelectedRow(row.raw);
                    setShowConfirm(true);
                  },
                  color: "var(--brand-secondary-500)",
                },
              ]
            : []),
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
    <div className="space-y-4">
      <DataTable
        columns={columns}
        data={tableRows}
        loading={isLoading || isActionLoading}
        emptyText="Data Prosem tidak tersedia."
        meta={meta}
        onPageChange={setPage}
        onPageSizeChange={(nextPerPage) => {
          setPerPage(nextPerPage);
          setPage(1);
        }}
      />

      {/* Modal Detail */}
      <Modal
        isOpen={showDetail}
        onClose={() => {
          setShowDetail(false);
          setSelectedRow(null);
        }}
        title="Detail Prosem"
        subtitle="Ringkasan data program semester"
        footer={
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setShowDetail(false);
              setSelectedRow(null);
            }}
          >
            Tutup
          </button>
        }
      >
        <div className="table-responsive">
          <table className="table table-bordered table-striped m-0">
            <tbody>
              <tr>
                <th style={{ width: "35%" }}>Pokok Materi</th>
                <td>{selectedRow?.prota?.POKOK_MATERI || "-"}</td>
              </tr>
              <tr>
                <th>Semester</th>
                <td>{selectedRow?.ALOKASI_SEMESTER || selectedRow?.SEMESTER || "-"}</td>
              </tr>
              <tr>
                <th>Alokasi</th>
                <td><AlokasiTable row={selectedRow} /></td>
              </tr>
              <tr>
                <th>Mata Pelajaran</th>
                <td>{getMapelName(selectedRow)}</td>
              </tr>
              <tr>
                <th>Guru</th>
                <td>{getGuruName(selectedRow)}</td>
              </tr>
              <tr>
                <th>Status</th>
                <td>
                  <span
                    className={`badge bg-${
                      selectedRow?.STATUS_PROSEM === "Terverifikasi"
                        ? "success"
                        : selectedRow?.STATUS_PROSEM === "Revisi"
                        ? "warning text-dark"
                        : "info text-white"
                    }`}
                  >
                    {selectedRow?.STATUS_PROSEM || "-"}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Modal>

      {/* Modal Verifikasi */}
      <Modal
        isOpen={showConfirm}
        onClose={() => {
          setShowConfirm(false);
          setSelectedRow(null);
        }}
        title="Verifikasi Prosem"
        subtitle="Ambil tindakan verifikasi untuk data ini"
        footer={
          <div className="d-flex justify-content-end gap-2">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setShowConfirm(false);
                setSelectedRow(null);
              }}
              disabled={isActionLoading}
            >
              Batal
            </button>
            <button
              type="button"
              className="btn btn-warning text-dark"
              onClick={() => handleVerify("Revisi")}
              disabled={isActionLoading}
            >
              Revisi
            </button>
            <button
              type="button"
              className="btn btn-success"
              onClick={() => handleVerify("Terverifikasi")}
              disabled={isActionLoading}
            >
              Verifikasi
            </button>
          </div>
        }
      >
        <p className="mb-0">
          Pilih tindakan keputusan verifikasi untuk pokok materi:{" "}
          <strong>"{selectedRow?.prota?.POKOK_MATERI}"</strong>.
        </p>
      </Modal>
    </div>
  );
}

export default ValidasiProsem;
