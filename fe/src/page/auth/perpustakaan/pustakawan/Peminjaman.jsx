import { useCallback, useEffect, useState } from "react";
import { motion as Motion } from "framer-motion";
import { showPerpustakaanAlert } from "../../../../utils/perpustakaan/sweetalert.js";

import PeminjamanFilter from "../../../../components/perpustakaan/pustakawan/peminjaman/PeminjamanFilter.jsx";
import PeminjamanTable from "../../../../components/perpustakaan/pustakawan/peminjaman/PeminjamanTable.jsx";
import PeminjamanEditModal from "../../../../components/perpustakaan/pustakawan/peminjaman/PeminjamanEditModal.jsx";
import PeminjamanDetailModal from "../../../../components/perpustakaan/pustakawan/peminjaman/PeminjamanDetailModal.jsx";
import PeminjamanDownloadModal from "../../../../components/perpustakaan/pustakawan/peminjaman/PeminjamanDownloadModal.jsx";
import SearchInput from "../../../../components/perpustakaan/ui/SearchInput.jsx";
import {
  cancelPeminjaman,
  downloadPeminjamanPdf,
  getPeminjamanEntries,
  updatePeminjaman,
} from "../../../../api/perpustakaan/peminjaman-api.js";
import {
  addDays,
  combineDateInputWithExistingTime,
  formatDateTimeForPayload,
  mapTransaksiRow,
  parseDateTimeValue,
  parseDateInputValue,
  toDateInputValue,
} from "../../../../utils/perpustakaan/peminjaman/peminjaman.js";

const pageVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.45,
      ease: "easeOut",
      staggerChildren: 0.08,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.42,
      ease: [0.16, 1, 0.3, 1],
    },
  },
};

//fungsi untuk memperpanjang tanggal jatuh tempo
function hasPendingDueDateExtension(row, dueDateValue) {
  //tanggal jatuh tempo/ TGL_HARUS_KEMBALI kalau ada di database, ubah formatnya jadi objek Date
  const currentDueDate = parseDateTimeValue(row?.dueDate);
  //lalu ubah tanggalnya itu agar jamnya (0,0,0,0). agar tanggal bisa dibandingkan nantinya
  const nextDueDate = parseDateInputValue(dueDateValue);

  //kalau gk ada TGL_JATUH_TEMP return
  if (!currentDueDate || Number.isNaN(currentDueDate.getTime()) || !nextDueDate) {
    return false;
  }

  //ubah formatnya jadi (0,0,0,0) juga
  currentDueDate.setHours(0, 0, 0, 0);

  //setelah formatnya sama. bandingkan
  return nextDueDate.getTime() > currentDueDate.getTime();
}

function getDefaultDueDate(row) {
  const existingDueDate = parseDateTimeValue(row?.dueDate);

  if (existingDueDate) {
    return existingDueDate;
  }

  const borrowDate = parseDateTimeValue(row?.borrowDate);

  if (borrowDate) {
    return addDays(borrowDate, 7);
  }

  return addDays(new Date(), 7);
}

//untuk cek apakah peminajman ini sudah pernah diperpanjaang?
function hasUsedDueDateExtension(row) {
  const status = String( (row && row.raw && row.raw.STATUS_PEMINJAMAN) || (row && row.rawStatus) || "" )
    .trim()
    .toLowerCase();

  return status === "diperpanjang";
}

function isPeminjamanAktif(item) {
  const status = String(
    item?.status_peminjaman ?? item?.STATUS_PEMINJAMAN ?? ""
  ).trim().toLowerCase();
  const tanggalKembali = item?.tgl_kembali ?? item?.TGL_KEMBALI;

  return (
    !tanggalKembali &&
    ["dipinjam", "diperpanjang", "terlambat"].includes(status)
  );
}

function isTerlambat(row) {
  if (!row?.dueDate || row?.returnDate) {
    return false;
  }

  const hariIni = new Date();
  hariIni.setHours(0, 0, 0, 0);

  const tanggalJatuhTempo = parseDateTimeValue(row.dueDate);
  if (!tanggalJatuhTempo) {
    return false;
  }
  tanggalJatuhTempo.setHours(0, 0, 0, 0);

  return tanggalJatuhTempo.getTime() < hariIni.getTime();
}

function ambilLabelStatusPeminjaman(row) {
  if (isTerlambat(row)) return "Terlambat";

  return "Dipinjam";
}

function getLatestBorrowPeriod(rows) {
  const latestDate = rows.reduce((latest, row) => {
    if (!row?.borrowDate) {
      return latest;
    }

    const date = parseDateTimeValue(row.borrowDate);

    if (!date) {
      return latest;
    }

    return !latest || date.getTime() > latest.getTime() ? date : latest;
  }, null);

  const fallbackDate = new Date();
  const date = latestDate ?? fallbackDate;

  return {
    month: String(date.getMonth() + 1),
    year: String(date.getFullYear()),
  };
}

function Peminjaman() {
  const [filters, setFilters] = useState({
    search: "",
    tipePeminjam: "",
    status: "",
    tanggal: "",
    page: 1,
    per_page: 10,
  });

  const [searchInput, setSearchInput] = useState("");
  const [rows, setRows] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [selectedDetailRow, setSelectedDetailRow] = useState(null);
  const [selectedEditRow, setSelectedEditRow] = useState(null);
  const [editForm, setEditForm] = useState({
    dueDate: "",
    status: "",
    keterangan: "",
  });
  const [editError, setEditError] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const downloadPeriod = getLatestBorrowPeriod(rows);

  //useCallback dipakai supaya function tidak dibuat ulang terus saat render React.
  const fetchPeminjaman = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");

    try {

      //fetch data peminjaman
      const data = await getPeminjamanEntries({ search: filters.search, tanggal: filters.tanggal,});

      //lalu di map, difilter dengan apakah peminjaman aktif
      const mappedRows = data.filter(isPeminjamanAktif).map((item) => {
        //trus ambil data datanya
          const row = mapTransaksiRow(item);

          //lalu return datanya
          return {
            //...row == spread operator . copy semua isi object row
            ...row,
            statusLabel: ambilLabelStatusPeminjaman(row),
          };
          //disini dia filters berdasarkan tipePeminjam, karena diatas di init "", maka dia bakal nampilin semuanya gada difilter
        }).filter((row) => {
          if (filters.tipePeminjam && row.tipePeminjam !== filters.tipePeminjam) {
            return false;
          }

          if (filters.status && row.statusLabel !== filters.status) {
            return false;
          }

          return true;
        });

        //copy semua mappedRows ke sortedRows
      const sortedRows = [...mappedRows].sort((a, b) => {
        //cek apakah a dia true, dan b juga
        const aTerlambat = a.statusLabel === "Terlambat";
        const bTerlambat = b.statusLabel === "Terlambat";

        //kalau dia a true dan b false, maka akan ditampilkan datanya dipaling awal
        //-1 dia true a terlambat
        //1 kalau b terlambat
        if (aTerlambat !== bTerlambat) {
          return aTerlambat ? -1 : 1;
        }

        //kalau datanya sama dia bakal dikurangkan tanggalnya, kalau negatif nanti a ditaruh depan, kalau tidak b ditaruh setelahnya
        return new Date(a.dueDate) - new Date(b.dueDate);
      });

      //lalu setRowsnya dengan data sortedRows ini
      setRows(sortedRows);
    } catch (error) {
      console.error("Gagal mengambil data peminjaman:", error);
      setLoadError(error.message || "Gagal mengambil data peminjaman.");
      setRows([]);
    } finally {
      setIsLoading(false);
    }
  }, [filters.search, filters.status, filters.tanggal, filters.tipePeminjam]);

  //dia bakal berubah kalo, tiap fetchPeminjaman berubah, kayak filters nya berubah
  useEffect(() => {
    // Pengambilan data pertama dan setiap filter berubah.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchPeminjaman();
  }, [fetchPeminjaman]);

  //dipake buat buka modal edit, dan mengubah form edit dengan data row yang dipilih
  const openEditModal = (row) => {
    //pas user pilih baris keberapa gitu, dia bakal simpan datanya disini
    setSelectedEditRow(row);
    //trus input  data yang akan berubah
    setEditForm({
      dueDate: toDateInputValue(getDefaultDueDate(row)),
      status: row.statusLabel || "Dipinjam",
      keterangan: row.keterangan === "-" ? "" : row.keterangan || "",
    });
    setEditError("");
  };

  //untuk menutup form edit
  const closeEditModal = () => {
    if (isSavingEdit) {
      return;
    }

    setSelectedEditRow(null);
    setEditError("");
  };

  //handle untuk edit form
  const handleEditFormChange = (field, value) => {
    setEditError("");
    setEditForm((currentForm) => ({
      ...currentForm,
      [field]: value,
    }));
  };

  //handle untuk perpanjangan tanggal jatuh tempo
  const handleExtendDueDate = () => {
    //kalau data sudah diperpanjang
    if (hasUsedDueDateExtension(selectedEditRow)) {
      setEditError("Peminjaman ini sudah pernah diperpanjang. Perpanjangan hanya bisa dilakukan 1 kali.");
      return;
    }

    if (hasPendingDueDateExtension(selectedEditRow, editForm.dueDate)) {
      setEditError("Perpanjangan 7 hari sudah disiapkan. Simpan perubahan untuk menerapkannya.");
      return;
    }

    const baseDate = parseDateTimeValue(selectedEditRow?.dueDate) ?? getDefaultDueDate(selectedEditRow);

    if (!baseDate || Number.isNaN(baseDate.getTime())) {
      setEditError("Tanggal jatuh tempo belum valid.");
      return;
    }

    const extendedDate = selectedEditRow?.dueDate ? addDays(baseDate, 7) : baseDate;

    setEditError("");
    setEditForm((currentForm) => ({
      ...currentForm,
      dueDate: toDateInputValue(extendedDate),
      status: "Diperpanjang",
    }));
  };

  const handleSubmitEdit = async () => {
    if (!selectedEditRow?.idPeminjaman) {
      return;
    }

    const isExtending = hasPendingDueDateExtension(selectedEditRow, editForm.dueDate);
    const dueDateLabel = editForm.dueDate
      ? parseDateInputValue(editForm.dueDate)?.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
      : "-";
    const result = await showPerpustakaanAlert({
      icon: "question",
      title: "Simpan perubahan?",
      text: isExtending
        ? `Tanggal jatuh tempo akan diperpanjang menjadi ${dueDateLabel}. Perpanjangan hanya bisa dilakukan 1 kali.`
        : `Data peminjaman ${selectedEditRow.idPeminjaman} akan diperbarui.`,
      showCancelButton: true,
      confirmButtonText: "Ya, simpan",
      cancelButtonText: "Batal",
      confirmButtonColor: "#2563eb",
      cancelButtonColor: "#6b7280",
    });

    if (!result.isConfirmed) {
      return;
    }

    setIsSavingEdit(true);
    setEditError("");

    try {
      const dueDate = combineDateInputWithExistingTime(
        editForm.dueDate,
        selectedEditRow.dueDate ?? selectedEditRow.borrowDate
      );

      if (!dueDate) {
        setEditError("Tanggal jatuh tempo belum valid.");
        setIsSavingEdit(false);
        return;
      }

      const updatePayload = {
        TGL_HARUS_KEMBALI: formatDateTimeForPayload(dueDate),
        KETERANGAN_PEMINJAMAN: editForm.keterangan || null,
      };

      if (isExtending) {
        updatePayload.STATUS_PEMINJAMAN = "Diperpanjang";
      }

      await updatePeminjaman(selectedEditRow.idPeminjaman, updatePayload);

      await fetchPeminjaman();
      setSelectedEditRow(null);

      await showPerpustakaanAlert({
        icon: "success",
        title: "Berhasil",
        text: `Data peminjaman ${selectedEditRow.idPeminjaman} berhasil diperbarui.`,
        confirmButtonColor: "#2563eb",
      });
    } catch (error) {
      setEditError(
        error.message || "Terjadi kesalahan saat memperbarui peminjaman."
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleTableAction = async (action, row) => {
    if (action === "detail") {
      setSelectedDetailRow(row);
      return;
    }

    if (action === "edit") {
      openEditModal(row);
      return;
    }

    if (action === "cancel") {
  const result = await showPerpustakaanAlert({
    icon: "warning",
    title: "Batalkan peminjaman?",
    text: `Peminjaman ${row.idPeminjaman} akan dibatalkan.`,
    showCancelButton: true,
    confirmButtonText: "Ya, batalkan",
    cancelButtonText: "Tidak",
    confirmButtonColor: "#dc2626",
    cancelButtonColor: "#6b7280",
  });

  if (!result.isConfirmed) {
    return;
  }

  try {
    await cancelPeminjaman(row.idPeminjaman);
    await fetchPeminjaman();

    await showPerpustakaanAlert({
      icon: "success",
      title: "Berhasil",
      text: `Peminjaman ${row.idPeminjaman} berhasil dibatalkan.`,
      confirmButtonColor: "#2563eb",
    });
  } catch (error) {
    await showPerpustakaanAlert({
      icon: "error",
      title: "Gagal",
      text: error.message || "Peminjaman gagal dibatalkan.",
      confirmButtonColor: "#dc2626",
    });
  }

  return;
}
  };

  const handleDownloadPdf = async (downloadParams) => {
    const { blob, filename } = await downloadPeminjamanPdf(downloadParams);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <Motion.main
      className="flex-1 p-0 font-roboto"
      initial="hidden"
      animate="visible"
      variants={pageVariants}
    >
      {loadError && (
        <Motion.div
          className="mb-3 rounded border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700"
          variants={itemVariants}
        >
          {loadError}
        </Motion.div>
      )}

      <Motion.div variants={itemVariants}>
        <PeminjamanTable
          data={rows}
          isLoading={isLoading}
          onAction={handleTableAction}
          title="Data Peminjaman"
          searchActions={(
            <div className="w-full sm:w-64">
              <SearchInput
                value={searchInput}
                onChange={(event) => {
                  const value = event.target.value;
                  setSearchInput(value);

                  if (value === "") {
                    setFilters((current) => ({
                      ...current,
                      search: "",
                      page: 1,
                    }));
                  }
                }}
                onSearch={() => setFilters((current) => ({
                  ...current,
                  search: searchInput.trim(),
                  page: 1,
                }))}
                placeholder="Cari nama / NISN / NIP..."
              />
            </div>
          )}
          headerActions={(
            <PeminjamanFilter
              filters={filters}
              onFilterChange={setFilters}
              onSuccess={fetchPeminjaman}
              onDownloadPdf={() => setIsDownloadModalOpen(true)}
            />
          )}
        />
      </Motion.div>

      <PeminjamanDetailModal
        isOpen={Boolean(selectedDetailRow)}
        row={selectedDetailRow}
        onClose={() => setSelectedDetailRow(null)}
      />

      <PeminjamanEditModal
        isOpen={Boolean(selectedEditRow)}
        row={selectedEditRow}
        form={editForm}
        errorMessage={editError}
        isSaving={isSavingEdit}
        canExtend={
          !hasUsedDueDateExtension(selectedEditRow) &&
          !hasPendingDueDateExtension(selectedEditRow, editForm.dueDate)
        }
        onClose={closeEditModal}
        onChange={handleEditFormChange}
        onExtendDueDate={handleExtendDueDate}
        onSubmit={handleSubmitEdit}
      />

      <PeminjamanDownloadModal
        isOpen={isDownloadModalOpen}
        onClose={() => setIsDownloadModalOpen(false)}
        onDownload={handleDownloadPdf}
        rows={rows}
        initialMonth={downloadPeriod.month}
        initialYear={downloadPeriod.year}
      />
    </Motion.main>
  );
}

export default Peminjaman;
