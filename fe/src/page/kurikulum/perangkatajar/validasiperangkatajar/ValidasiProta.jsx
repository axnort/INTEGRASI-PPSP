/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState, useCallback } from "react";
import { fetchProta, searchProta, verifyProta } from "../../../../api/kurikulum/apiProta";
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
  return row.NAMA_MAPEL || row.atp?.guru?.mapel?.NAMA_MAPEL || row.atp?.guru?.KODE_MAPEL || "-";
}

function getGuruName(row) {
  if (!row) return "-";
  return row.atp?.guru?.karyawan?.NAMA_KARYAWAN || row.atp?.guru?.NIP_KARYAWAN || "-";
}

function ValidasiProta({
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

  const canView = hasMenuAccess("prota_read");
  const hasValidateAccess = hasMenuAccess("prota_validate");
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
      ...(semesterFilter ? { SEMESTER: semesterFilter } : {}),
      ...(statusFilter ? { STATUS_PROTA: statusFilter } : {}),
    }),
    [page, perPage, selectedMapelKode, selectedMapelKodeList, semesterFilter, statusFilter],
  );

  const loadData = useCallback(async () => {
    if (!canView) return;
    setIsLoading(true);
    try {
      const response = appliedKeyword.trim()
        ? await searchProta(appliedKeyword.trim(), queryParams)
        : await fetchProta(queryParams);

      setRows(Array.isArray(response?.data) ? response.data : []);
      setMeta(response?.meta || null);
    } catch (error) {
      const msg = error?.response?.data?.message || error?.message || "Gagal mengambil data Prota.";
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
    if (!selectedRow?.ID_PROTA) return;
    setIsActionLoading(true);
    try {
      await verifyProta(selectedRow.ID_PROTA, status);
      alert.success(`Status Prota berhasil diperbarui menjadi ${status}.`);
      setShowConfirm(false);
      setSelectedRow(null);
      loadData();
    } catch (error) {
      const msg = error?.response?.data?.message || "Gagal memverifikasi Prota.";
      alert.error(msg);
    } finally {
      setIsActionLoading(false);
    }
  };

  const tableRows = useMemo(
    () =>
      rows.map((row, index) => ({
        no: (page - 1) * perPage + index + 1,
        id: row.ID_PROTA || index + 1,
        materi: row.POKOK_MATERI || "-",
        atp: row.atp?.DESKRIPSI_ATP || "-",
        mapel: getMapelName(row),
        guru: getGuruName(row),
        jp: row.ALOKASI_JP || "-",
        ta: row.ALOKASI_TA || "-",
        status: row.STATUS_PROTA || "-",
        raw: row,
      })),
    [rows, page, perPage],
  );

  const columns = [
    { key: "no", label: "No", align: "center" },
    { key: "materi", label: "Pokok Materi" },
    { key: "atp", label: "ATP" },
    { key: "mapel", label: "Mata Pelajaran" },
    { key: "guru", label: "Guru" },
    { key: "jp", label: "JP", align: "center" },
    { key: "ta", label: "Tahun Ajaran", align: "center" },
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
        emptyText="Data Prota tidak tersedia."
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
        title="Detail Prota"
        subtitle="Ringkasan data program tahunan"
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
                <td>{selectedRow?.POKOK_MATERI || "-"}</td>
              </tr>
              <tr>
                <th>ATP</th>
                <td>{selectedRow?.atp?.DESKRIPSI_ATP || "-"}</td>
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
                <th>Alokasi JP</th>
                <td>{selectedRow?.ALOKASI_JP || "-"}</td>
              </tr>
              <tr>
                <th>Tahun Ajaran</th>
                <td>{selectedRow?.ALOKASI_TA || "-"}</td>
              </tr>
              <tr>
                <th>Status</th>
                <td>
                  <span
                    className={`badge bg-${
                      selectedRow?.STATUS_PROTA === "Terverifikasi"
                        ? "success"
                        : selectedRow?.STATUS_PROTA === "Revisi"
                        ? "warning text-dark"
                        : "info text-white"
                    }`}
                  >
                    {selectedRow?.STATUS_PROTA || "-"}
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
        title="Verifikasi Prota"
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
          <strong>"{selectedRow?.POKOK_MATERI}"</strong>.
        </p>
      </Modal>
    </div>
  );
}

export default ValidasiProta;
