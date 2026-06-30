import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import DataTable from "../../../components/ui/DataTable.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import Button from "../../../components/ui/Button.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import CreatePresensiGuruModal from "./components/CreatePresensiGuruModal.jsx";
import { fetchAll, fetchMyData } from "../../../api/presensi-guru.js";

const API_URL =
  import.meta.env.VITE_API_URL ||
  import.meta.env.API_URL ||
  "http://127.0.0.1:8000/api";

const STORAGE_URL =
  import.meta.env.VITE_STORAGE_URL ||
  import.meta.env.STORAGE_URL ||
  "http://127.0.0.1:8000/storage";

function DaftarPresensiGuru({ isOwnPage = false }) {
  const { user } = useAuth();
  const alert = useAlert();

  const [allData, setAllData] = useState([]);
  const [myData, setMyData] = useState([]);
  const [loadingTable, setLoadingTable] = useState(false);
  const [currentPageAllData, setCurrentPageAllData] = useState(1);
  const [filterData, setFilterData] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [perPage, setPerPage] = useState(10);
  const [meta, setMeta] = useState(null);
  const [selectedData, setSelectedData] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  const userMenus = Array.isArray(user?.menus)
    ? user.menus.map((m) => m.nama_menu)
    : [];

  const canCreate = userMenus.includes("presensi_guru_create");
  const canUpdate = userMenus.includes("presensi_guru_update");
  const canDelete = userMenus.includes("presensi_guru_delete");
  const canValidate = userMenus.includes("presensi_guru_validasi");
  const canReject = userMenus.includes("presensi_guru_reject");

  const getPresensiId = (item) =>
    item?.id_presensi_guru ?? item?.id_presensi_karyawan ?? item?.id;

  const getRowNumber = (idx) => {
    if (!meta) return idx + 1;
    return (meta.current_page - 1) * meta.per_page + idx + 1;
  };

  const getData = useCallback(async () => {
    try {
      setLoadingTable(true);

      const response = !isOwnPage
        ? await fetchAll(currentPageAllData, perPage, filterData, filterDate)
        : await fetchMyData(currentPageAllData, perPage, filterDate);

      const responseBody = await response.json();

      if (!response.ok) {
        throw new Error(responseBody?.message || "Gagal memuat data");
      }

      const items = responseBody.data?.items || [];
      const pagination = responseBody.data?.pagination;

      const mappedMeta = {
        current_page: pagination?.currentPage || pagination?.current_page || 1,
        last_page: pagination?.lastPage || pagination?.last_page || 1,
        per_page: pagination?.perPage || pagination?.per_page || 10,
        total: pagination?.total || 0,
      };

      if (isOwnPage) {
        setMyData(items);
      } else {
        setAllData(items);
      }

      setMeta(mappedMeta);
    } catch (error) {
      console.error(error);
      alert.error(error.message || "Gagal memuat data presensi");
    } finally {
      setLoadingTable(false);
    }
  }, [alert, currentPageAllData, filterData, filterDate, isOwnPage, perPage]);

  useEffect(() => {
    getData();
  }, [getData]);

  const handleDelete = async (item) => {
    const confirmed = await alert.confirm({
      title: "Hapus Presensi",
      message: "Apakah Anda yakin ingin menghapus presensi ini?",
      confirmText: "Ya, Hapus",
      cancelText: "Batal",
      confirmClassName: "btn-danger",
    });

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API_URL}/presensi-guru/${getPresensiId(item)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
            Accept: "application/json",
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus data");
      }

      alert.success(result.message || "Data berhasil dihapus");
      await getData();
    } catch (error) {
      alert.error(error.message || "Gagal menghapus data");
    }
  };

  const updateStatus = async (item, action) => {
    const response = await fetch(
      `${API_URL}/presensi-guru/${action}/${getPresensiId(item)}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
          Accept: "application/json",
        },
      }
    );

    const responseBody = await response.json();

    if (!response.ok) {
      throw new Error(responseBody.message || "Gagal memproses data");
    }

    alert.success(responseBody.message || "Berhasil");
    await getData();
  };

  const handleValidate = async (item) => {
    const confirmed = await alert.confirm({
      title: "Validasi",
      subtitle: "Yakin ingin memvalidasi data ini?",
      confirmText: "Ya, Validasi",
      confirmClassName: "btn-primary",
    });

    if (!confirmed) return;

    try {
      await updateStatus(item, "validate");
    } catch (error) {
      alert.error(error.message || "Gagal memvalidasi data");
    }
  };

  const handleReject = async (item) => {
    const confirmed = await alert.confirm({
      title: "Tolak Presensi",
      subtitle: "Yakin ingin menolak data ini?",
      confirmText: "Ya, Tolak",
      confirmClassName: "btn-primary",
    });

    if (!confirmed) return;

    try {
      await updateStatus(item, "reject");
    } catch (error) {
      alert.error(error.message || "Gagal menolak data");
    }
  };

  const handleDownloadBukti = async (item) => {
    const fotoPath = item.foto_presensi || item.link_foto_presensi;
    if (!fotoPath) {
      alert.error("Tidak ada file bukti presensi untuk data ini.");
      return;
    }

    const alertId = alert.info("Mengunduh bukti presensi... Harap tunggu.", { duration: 0 });
    try {
      const token = localStorage.getItem("token");
      const fileUrl = fotoPath.startsWith('http') ? fotoPath : `${STORAGE_URL.replace(/\/$/, '')}/${fotoPath.replace(/^\//, '')}`;
      
      const response = await fetch(fileUrl, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Gagal mengunduh file bukti.");
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      
      const extension = fotoPath.split('.').pop() || 'jpg';
      const filename = `bukti_presensi_${item.karyawan?.nip_karyawan || item.nip_karyawan || 'data'}_${item.waktu_masuk?.split(' ')[0] || 'data'}.${extension}`;
      
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(objectUrl);

      alert.dismiss(alertId);
      alert.success("Bukti presensi berhasil diunduh.");
    } catch (error) {
      alert.dismiss(alertId);
      alert.error(error.message || "Gagal mengunduh file bukti.");
    }
  };

  const columns = [
    {
      key: "row_number",
      label: "#",
      align: "center",
      sortable: false,
      render: (_, __, idx) => getRowNumber(idx),
    },
    {
      key: "nama_lengkap_gelar",
      label: "Nama Guru",
      sortable: true,
      render: (_, item) =>
        item.karyawan?.nama_lengkap_gelar || item.nama_lengkap_gelar || "-",
    },
    {
      key: "nip_karyawan",
      label: "NIP",
      sortable: true,
      render: (_, item) => item.nip_karyawan || "-",
    },
    {
      key: "waktu_masuk",
      label: "Masuk",
      render: (val) => val || "-",
    },
    {
      key: "waktu_keluar",
      label: "Keluar",
      render: (val) => val || "-",
    },
    {
      key: "status_presensi_karyawan",
      label: "Status",
      render: (val) => {
        const statusMap = {
          Menunggu: "warning",
          Divalidasi: "primary",
          Ditolak: "danger",
          Dihapus: "secondary",
        };

        return (
          <span className={`badge bg-${statusMap[val] || "secondary"}`}>
            {val || "Hadir"}
          </span>
        );
      },
    },
    {
      key: "actions",
      label: "Aksi",
      align: "center",
      sortable: false,
      render: (_, item) => {
        const actions = [];
        if (!isOwnPage) {
          if (canUpdate) {
            actions.push({
              label: "Ubah",
              onClick: () => {
                setSelectedData(item);
                setShowEditModal(true);
              },
              color: "var(--brand-primary-500)",
            });
          }
          if (canDelete) {
            actions.push({
              label: "Hapus",
              onClick: () => handleDelete(item),
              color: "var(--text-alert)",
            });
          }
          if (canValidate) {
            actions.push({
              label: "Validasi",
              onClick: () => handleValidate(item),
              color: "var(--text-success-500)",
            });
          }
          if (canReject) {
            actions.push({
              label: "Tolak",
              onClick: () => handleReject(item),
              color: "var(--text-alert)",
            });
          }
        }

        if (item.foto_presensi || item.link_foto_presensi) {
          actions.push({
            label: "Download Bukti",
            onClick: () => handleDownloadBukti(item),
            color: "var(--success)",
          });
        }

        if (actions.length === 0) return "-";

        return (
          <div onClick={(e) => e.stopPropagation()}>
            <ActionMenu actions={actions} />
          </div>
        );
      },
    },
  ];

  return (
    <>
      {!isOwnPage && (
        <DataTable
          title="Daftar Presensi Guru"
          data={allData}
          columns={columns}
          loading={loadingTable}
          meta={meta}
          onPageChange={(page) => setCurrentPageAllData(page)}
          onPageSizeChange={(size) => {
            setPerPage(size);
            setCurrentPageAllData(1);
          }}
          searchActions={
            <SearchInput
              placeholder="Cari NIP atau Nama Guru..."
              value={filterData}
              onChange={setFilterData}
              onSearch={() => {
                setCurrentPageAllData(1);
                getData();
              }}
            />
          }
          headerActions={
            <div className="flex flex-wrap align-items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setShowCreateModal(true)}
                disabled={!canCreate}
              >
                Presensi Manual
              </Button>
              <FormInput
                type="date"
                placeholder="Tanggal"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                wrapperClassName=""
              />
            </div>
          }
        />
      )}

      {isOwnPage && (
        <DataTable
          title="Presensi Saya"
          data={myData}
          columns={columns}
          loading={loadingTable}
          meta={meta}
          onPageChange={(page) => setCurrentPageAllData(page)}
          onPageSizeChange={(size) => {
            setPerPage(size);
            setCurrentPageAllData(1);
          }}
          headerActions={
            <FormInput
              type="date"
              placeholder="Tanggal"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              wrapperClassName=""
            />
          }
        />
      )}

      <CreatePresensiGuruModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          setShowCreateModal(false);
          getData();
        }}
      />

      <CreatePresensiGuruModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedData(null);
        }}
        onSuccess={() => {
          setShowEditModal(false);
          setSelectedData(null);
          getData();
        }}
        editingData={selectedData}
        canUpdate={canUpdate}
      />
    </>
  );
}

export default DaftarPresensiGuru;
