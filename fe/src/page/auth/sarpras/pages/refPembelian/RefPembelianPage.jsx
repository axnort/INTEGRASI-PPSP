import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../../../../context/AuthContext";
import TreeTable from "../../../../../components/ui/TreeTable";
import FormModal from "../../../../../components/ui/FormModal";
import PageContainer from "../../../../../components/ui/PageContainer";
import FormInput from "../../../../../components/ui/FormInput";
import FormSelect from "../../../../../components/ui/FormSelect";
import FormAlert from "../../../../../components/ui/FormAlert";
import {
  ButtonAdd,
  ButtonEdit,
  ButtonDelete,
  ActionGroup,
} from "../../../../../components/ui/Buttons";

import {
  getRefPembelianList,
  createRefPembelian,
  updateRefPembelian,
  deleteRefPembelian,
  getMstCoaList,
} from "../../../../../api/sarpras/pembelianApi";
import { useDisclosure } from "../../../../../hooks";
import { useAlert } from "../../../../../hooks/useAlert";

const RefPembelianPage = () => {
  const alert = useAlert();
  const { user } = useAuth();
  const userMenus = Array.isArray(user?.menus)
    ? user.menus.map((m) => m.nama_menu)
    : [];
  const isSuperAdmin =
    Array.isArray(user?.jabatan) &&
    user.jabatan.some((j) => j.deskripsi_jabatan === "Super Admin");

  const canAdd =
    isSuperAdmin || userMenus.includes("sarpras_pembelian_create");
  const canEdit =
    isSuperAdmin || userMenus.includes("sarpras_pembelian_update");
  const canDelete =
    isSuperAdmin || userMenus.includes("sarpras_pembelian_delete");

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const { isOpen: showForm, open: openForm, close: closeForm } = useDisclosure(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [coaOptions, setCoaOptions] = useState([]);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    deskripsi: "",
    kodeCoa: "",
  });

  // ================= FETCH =================
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getRefPembelianList();
      const list = Array.isArray(res) ? res : res?.data ?? [];
      setData(list);
    } catch (err) {
      console.error("Fetch error:", err);
      setData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Fetch COA untuk dropdown
  const loadCoaOptions = async () => {
    try {
      const res = await getMstCoaList();
      const list = res?.data ?? res ?? [];
      setCoaOptions(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error("Load COA error:", err);
      setCoaOptions([]);
    }
  };

  // ================= HANDLERS =================
  const handleAdd = () => {
    setErrors({});
    loadCoaOptions();
    setSelectedItem(null);
    setFormData({ deskripsi: "", kodeCoa: "" });
    openForm();
  };

  const handleEdit = (item) => {
    setErrors({});
    loadCoaOptions();
    setSelectedItem(item);
    setFormData({
      deskripsi: item.DESKRIPSI_PEMBELIAN || "",
      kodeCoa: item.KODE_COA || "",
    });
    openForm();
  };

  const handleSave = async () => {
    try {
      setErrors({});

      const result = await alert.confirm({
        title: "Konfirmasi Simpan",
        message: "Apakah Anda yakin ingin menyimpan data ini?",
        confirmText: "Ya, Simpan",
      });
      if (!result) return;

      const payload = {
        DESKRIPSI_PEMBELIAN: formData.deskripsi,
        KODE_COA: formData.kodeCoa || null,
      };

      if (selectedItem) {
        await updateRefPembelian(selectedItem.ID_REF_PEMBELIAN, payload);
      } else {
        await createRefPembelian(payload);
      }

      await loadData();
      closeForm();
      alert.success("Data Ref Pembelian berhasil disimpan.");
    } catch (err) {
      const res = err.response?.data;
      if (res?.errors) {
        setErrors({ ...res.errors, general: null });
      } else {
        setErrors({
          general: res?.message || "Terjadi kesalahan saat menyimpan data.",
        });
      }
    }
  };

  const handleDelete = async (row) => {
    const result = await alert.confirm({
      title: "Konfirmasi Hapus",
      confirmClassName: "btn-danger",
      message: `Yakin ingin menghapus Ref Pembelian "${row.DESKRIPSI_PEMBELIAN}"?`,
      confirmText: "Ya, Hapus!",
    });

    if (result) {
      try {
        await deleteRefPembelian(row.ID_REF_PEMBELIAN);
        await loadData();
        alert.success("Data Ref Pembelian berhasil dihapus.");
      } catch (err) {
        console.error("Delete error:", err);
        const res = err.response?.data;
        alert.error(res?.message || "Gagal menghapus data.");
      }
    }
  };

  // ================= TABLE COLUMNS =================
  const columns = [
    {
      key: "DESKRIPSI_PEMBELIAN",
      label: "Deskripsi Pembelian",
    },
    {
      key: "KODE_COA",
      label: "Kode COA",
      render: (_, row) =>
        row.KODE_COA ? (
          <span>
            {row.KODE_COA}
            {row.coa ? ` - ${row.coa.DESKRIPSI_COA}` : ""}
          </span>
        ) : (
          <span className="text-muted fst-italic">-</span>
        ),
    },
  ];

  if (canAdd || canEdit || canDelete) {
    columns.push({
      key: "actions",
      label: "Aksi",
      align: "center",
      render: (_, row) => (
        <ActionGroup>
          {canEdit && <ButtonEdit onClick={() => handleEdit(row)} />}
          {canDelete && <ButtonDelete onClick={() => handleDelete(row)} />}
        </ActionGroup>
      ),
    });
  }

  // Options untuk dropdown KODE_COA
  const coaDropdownOptions = coaOptions.map((coa) => ({
    value: coa.KODE_COA,
    label: `${coa.KODE_COA} - ${coa.DESKRIPSI_COA}`,
  }));

  // ================= RENDER =================
  return (
    <>
      <PageContainer>
        <TreeTable
          title="Data Ref Pembelian"
          columns={columns}
          data={data}
          rowKey="ID_REF_PEMBELIAN"
          loading={loading}
          emptyText="Tidak ada data Ref Pembelian."
          headerActions={
            <>{canAdd && <ButtonAdd onClick={handleAdd} />}</>
          }
        />
      </PageContainer>

      {/* Form Modal */}
      <FormModal
        show={showForm}
        onClose={closeForm}
        onSubmit={handleSave}
        title={`${selectedItem ? "Edit" : "Tambah"} Ref Pembelian`}
        loading={loading}
      >
        <FormInput
          label="Deskripsi Pembelian"
          value={formData.deskripsi}
          onChange={(e) =>
            setFormData({ ...formData, deskripsi: e.target.value })
          }
          placeholder="Contoh: Pengadaan Proyektor"
          error={errors.DESKRIPSI_PEMBELIAN}
        />

        <FormSelect
          label="Kode COA (dari Keuangan)"
          value={formData.kodeCoa}
          onChange={(e) =>
            setFormData({ ...formData, kodeCoa: e.target.value })
          }
          placeholder="-- Pilih Kode COA --"
          options={coaDropdownOptions}
          error={errors.KODE_COA}
        />

        <FormAlert message={errors.general} />
      </FormModal>
    </>
  );
};

export default RefPembelianPage;
