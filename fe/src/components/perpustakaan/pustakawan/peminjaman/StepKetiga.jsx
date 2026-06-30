import { BookOpen, X } from "lucide-react";
import { showPerpustakaanAlert } from "../../../../utils/perpustakaan/sweetalert.js";

import ActionButton from "../../ui/ActionButton.jsx";
import IconButton from "../../ui/IconButton.jsx";
import PeminjamanStepIndicator from "./PeminjamanStepIndicator.jsx";
import { createPeminjaman } from "../../../../api/perpustakaan/peminjaman-api.js";
import { formatVisitDate } from "../../../../utils/perpustakaan/presensi/presensi.js";
import { formatDateTimeForPayload } from "../../../../utils/perpustakaan/peminjaman/peminjaman.js";
import { useState } from "react";
import {
  getPeminjamanAnggotaPayload,
  getRingkasanAnggota,
} from "../../../../utils/perpustakaan/peminjaman/anggotaUtils.js";

export default function StepKetiga({
  isOpen,
  onClose,
  onBack,
  onSuccess,
  siswa,
  copyBuku,
}) {
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const copyBukus = Array.isArray(copyBuku)
    ? copyBuku
    : copyBuku
      ? [copyBuku]
      : [];

  const tanggalPinjam = new Date();
  const tanggalJatuhTempo = addDays(tanggalPinjam, 7);
  const ringkasanAnggota = getRingkasanAnggota(siswa);

  const handleKonfirmasi = async () => {
    if (isSaving) {
      return;
    }

    const result = await showPerpustakaanAlert({
      title: "Simpan peminjaman?",
      text: "Pastikan data siswa dan buku sudah benar.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Ya, simpan",
      cancelButtonText: "Batal",
      confirmButtonColor: "#2563eb",
      cancelButtonColor: "#6b7280",
    });

    if (!result.isConfirmed) return;

    try {
      setIsSaving(true);

      const basePayload = {
        ...getPeminjamanAnggotaPayload(siswa),
        TGL_PINJAM: formatDateTimeForPayload(tanggalPinjam),
        TGL_HARUS_KEMBALI: formatDateTimeForPayload(tanggalJatuhTempo),
        STATUS_PEMINJAMAN: "Dipinjam",
        DENDA_PEMINJAMAN: 0,
      };

      const savedLoans = [];

      for (const copy of copyBukus) {
        const response = await createPeminjaman({
          ...basePayload,
          ID_CP_KOLEKSI: copy.ID_CP_KOLEKSI,
        });

        savedLoans.push(response.data);
      }

      await showPerpustakaanAlert({
        icon: "success",
        title: "Berhasil",
        text: `${savedLoans.length} data peminjaman berhasil disimpan.`,
        confirmButtonColor: "#2563eb",
      });

      onSuccess?.({
        siswa,
        copyBuku: copyBukus,
        savedLoans,
        transaksi: {
          tanggalPinjam,
          tanggalJatuhTempo,
          durasi: "7 hari",
          status: "Dipinjam",
          denda: 0,
        },
      });
    } catch (error) {
      await showPerpustakaanAlert({
        icon: "error",
        title: "Gagal menyimpan",
        text: error.message || "Terjadi kesalahan saat menyimpan peminjaman.",
        confirmButtonColor: "#2563eb",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[rgba(15,23,42,0.45)] px-3 py-4 backdrop-blur-[1px] sm:px-4 sm:py-8">
      <style>{sweetAlertLayerStyle}</style>
      <div className="flex max-h-[92vh] w-full max-w-[680px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.15)]">
        <div className="flex items-center justify-between border-b border-slate-200 bg-[#265F9C] px-4 py-3 sm:px-6">
          <div className="min-w-0 pr-2">
            <div className="!font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-white sm:!text-[18px]">
              Tambah Peminjaman Baru
            </div>

            <p className="!mb-0 !mt-1 !text-[11px] !leading-4 text-white/75 sm:!text-[13px] sm:!leading-5">
              Periksa kembali data anggota dan koleksi sebelum disimpan
            </p>
          </div>

          <IconButton
            icon={X}
            onClick={onClose}
            className="text-white hover:bg-white/15 hover:text-white focus:ring-white/40"
          />
        </div>

        <PeminjamanStepIndicator currentStep={3} />

        <div className="px-4 sm:px-6">
          <div className="mb-3 flex items-center gap-2">
            <BookOpen size={20} className="text-[#265F9C]" />
            <div className="!font-heading !text-[14px] !font-semibold !tracking-normal text-slate-900 sm:!text-[16px]">
              Konfirmasi Peminjaman
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-4 sm:px-6 sm:pb-5">
          <div className="rounded border border-slate-200 bg-white p-3 sm:p-4">
            <div className="mb-3 text-[14px] font-semibold text-slate-900 sm:mb-4 sm:text-[15px]">
              Data Peminjaman
            </div>

            <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              <Info label="Nama" value={ringkasanAnggota.namaPeminjam} />
              <Info
                label={ringkasanAnggota.identitasLabel}
                value={ringkasanAnggota.identitasPeminjam}
              />

              <Info label="Peminjam" value={ringkasanAnggota.rolePeminjam} />

              <Info label="ID Anggota" value={ringkasanAnggota.idAnggota} />

            </div>
          </div>

          <div className="mt-3 rounded border border-slate-200 bg-white p-3 sm:p-4">
            <div className="mb-3 text-[14px] font-semibold text-slate-900 sm:mb-4 sm:text-[15px]">
              Ringkasan Transaksi
            </div>

            <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              <Info
                label="Tanggal Pinjam"
                value={formatVisitDate(tanggalPinjam)}
              />

              <Info
                label="Tanggal Jatuh Tempo"
                value={formatVisitDate(tanggalJatuhTempo)}
              />

              <Info label="Durasi Peminjaman" value="7 hari" />
              <Info label="Status Transaksi" value="Dipinjam" />

              <Info label="Jumlah Koleksi" value={copyBukus.length} />
            </div>

            {copyBukus.length > 0 && (
              <div className="mt-4 border-t border-slate-200 pt-4">
                <div className="mb-3 text-[14px] font-semibold text-slate-900">
                  Daftar Koleksi Dipinjam
                </div>

                <div className="space-y-2">
                  {copyBukus.map((copy) => {
                    const itemBuku = copy?.mst_koleksi_buku;
                    const itemLaporan = copy?.mst_koleksi_laporan;

                    return (
                      <div
                        key={copy?.ID_CP_KOLEKSI}
                        className="rounded border border-slate-200 bg-slate-50 px-3 py-2.5"
                      >
                        <p className="!mb-0 text-[13px] font-semibold text-slate-900 sm:text-[14px]">
                          {itemBuku?.JUDUL_KOLEKSI ||
                            itemLaporan?.pkl_siswa?.JUDUL_LAPORAN_PKL ||
                            "-"}
                        </p>

                        <p className="!mb-0 mt-0.5 text-[11px] text-[#265F9C] sm:text-[12px]">
                          {copy?.ISBN ? `ISBN :  ${copy.ISBN}` : `ID Laporan :  ${itemLaporan?.ID_MST_LAPORAN || "-"}`}
                          {" - "}
                          ID Copy : {copy?.ID_CP_KOLEKSI || "-"}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {copyBukus.length === 0 && (
            <div className="mt-3 rounded border border-yellow-200 bg-yellow-50 px-3 py-2 text-[12px] text-yellow-700 sm:px-4 sm:py-3 sm:text-[14px]">
              Belum ada koleksi yang dipilih.
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:flex sm:justify-end sm:gap-4 sm:px-6">
          <ActionButton
            text="Kembali"
            color="gray"
            onClick={onBack}
            className="!h-8 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!h-10 sm:!w-auto sm:min-w-[92px] sm:!text-[14px]"
          />

          <ActionButton
            text={isSaving ? "Menyimpan..." : "Simpan Peminjaman"}
            color="blue"
            onClick={handleKonfirmasi}
            disabled={isSaving || copyBukus.length === 0}
            className="!h-8 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!h-10 sm:!w-auto sm:min-w-[160px] sm:!text-[14px]"
          />
        </div>
      </div>
    </div>
  );
}

function Info({ label, value, className = "" }) {
  return (
    <div className={className}>
      <p className="!mb-0.5 text-[11px] font-medium text-slate-500 sm:text-[12px]">
        {label}
      </p>

      <p className="!mb-0 text-[13px] font-semibold text-slate-800 sm:text-[14px]">
        {value || "-"}
      </p>
    </div>
  );
}

function addDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

const sweetAlertLayerStyle = `
  .swal2-container {
    z-index: 10000 !important;
  }
`;
