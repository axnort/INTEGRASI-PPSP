import { CalendarDays, Check, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useLayoutEffect, useRef } from "react";

import ActionButton from "../../ui/ActionButton.jsx";
import { formatVisitDate } from "../../../../utils/perpustakaan/presensi/presensi.js";

export default function PeminjamanEditModal({
  isOpen,
  row,
  form,
  errorMessage = "",
  isSaving = false,
  canExtend = true,
  onClose,
  onChange,
  onExtendDueDate,
  onSubmit,
}) {
  const contentRef = useRef(null);

  useLayoutEffect(() => {
    if (isOpen && contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [isOpen, row?.idPeminjaman]);

  if (!isOpen || !row) return null;

  return createPortal(
    <div className="peminjaman-modal fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[rgba(15,23,42,0.45)] px-3 py-4 backdrop-blur-[1px] sm:px-4 sm:py-8">
      <style>{modalTextOverrides}</style>
      <div className="relative flex max-h-[calc(100vh-32px)] w-full max-w-[680px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.15)]">
        <div className="border-b border-slate-200 bg-[#265F9C] px-4 py-3 sm:px-6">
          <div className="pr-10 !font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-white sm:pr-12 sm:!text-[18px]">
            Edit Data Peminjaman
          </div>
          <p className="!mb-0 !mt-0.5 pr-10 !text-[11px] !leading-4 text-white/75 sm:pr-12 sm:!text-[12px] sm:!leading-5">
            Perbarui informasi transaksi peminjaman buku.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-2 inline-flex h-8 w-8 items-center justify-center rounded text-white transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/40 sm:right-4 sm:h-9 sm:w-9"
          aria-label="Tutup modal"
        >
          <X size={20} strokeWidth={2} />
        </button>

        <div ref={contentRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-6">
          <section className="rounded-lg border border-slate-200 p-3 sm:p-4">
            <SectionTitle text="Informasi Peminjaman" />
            <p className="mb-3 text-[12px] leading-5 text-slate-500">
              Field abu-abu hanya informasi dan tidak dapat diedit.
            </p>

            <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
              <ReadOnlyField label="Nama Anggota" value={row.memberName} />
              <ReadOnlyField label="Judul Koleksi" value={row.judulBuku} />
              <ReadOnlyField label="Tanggal Pinjam" value={formatVisitDate(row.borrowDate)} />
              <ReadOnlyField label="Jatuh Tempo" value={formatDateOnly(form.dueDate)} />
            </div>
          </section>

          <section className="rounded-lg border border-blue-100 bg-blue-50/60 p-3 sm:p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-[14px] font-semibold leading-5 text-blue-900">
                  Perpanjang Masa Peminjaman
                </div>
                <p className="mt-0.5 text-[12px] leading-5 text-blue-600">
                  Tambahkan 7 hari dari jatuh tempo saat ini.
                </p>
              </div>

              <button
                type="button"
                onClick={onExtendDueDate}
                disabled={!canExtend || isSaving}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded bg-[#265F9C] px-3 text-[12px] font-semibold text-white transition hover:bg-[#1f4f83] disabled:cursor-not-allowed disabled:bg-blue-300 sm:h-10 sm:px-4 sm:text-[14px]"
              >
                <CalendarDays size={17} />
                {canExtend ? "Perpanjang 7 Hari" : "Sudah Diperpanjang"}
              </button>
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 p-3 sm:p-4">
            <SectionTitle text="Edit Transaksi" />
            <p className="mb-3 text-[12px] leading-5 text-slate-500">
              Keterangan dapat diubah sebelum menyimpan perubahan.
            </p>

            <div className="space-y-3">
              <ReadOnlyField label="Status Peminjaman" value={form.status || "Dipinjam"} />

              <label className="block w-full">
                <span className="mb-1 block text-[12px] font-medium text-slate-500">
                  Keterangan
                </span>
                <textarea
                  value={form.keterangan}
                  onChange={(event) => onChange("keterangan", event.target.value)}
                  placeholder="Tambahkan catatan terkait peminjaman..."
                  className="block min-h-[80px] w-full resize-none rounded border border-slate-300 bg-white px-3 py-2 text-[14px] leading-5 text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#265F9C] focus:ring-2 focus:ring-[#265F9C]/20"
                  style={{ width: "100%" }}
                />
              </label>
            </div>
          </section>

          {errorMessage && (
            <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-medium text-red-700">
              {errorMessage}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:flex sm:justify-end sm:px-6">
          <ActionButton
            text="Batal"
            color="gray"
            onClick={onClose}
            disabled={isSaving}
            className="!h-8 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!h-10 sm:!w-auto sm:min-w-[88px] sm:!text-[14px]"
          />
          <ActionButton
            text={isSaving ? "Menyimpan..." : "Simpan Perubahan"}
            icon={Check}
            color="blue"
            onClick={onSubmit}
            disabled={isSaving}
            className="!h-8 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!h-10 sm:!w-auto sm:min-w-[160px] sm:!text-[14px]"
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}

function SectionTitle({ text }) {
  return (
    <div className="!font-heading !text-[14px] !font-semibold !leading-5 !tracking-normal text-slate-900 sm:!text-[16px] sm:!leading-6">
      {text}
    </div>
  );
}

function ReadOnlyField({ label, value }) {
  return (
    <div className="w-full">
      <div className="mb-1 text-[12px] font-medium leading-5 text-slate-500">
        {label}
      </div>
      <div className="flex min-h-10 w-full items-center rounded border border-slate-300 bg-slate-100 px-3 py-2 text-[14px] font-medium leading-5 text-slate-700">
        {value || "-"}
      </div>
    </div>
  );
}

function formatDateOnly(value) {
  if (!value) return "-";
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}/${month}/${year}` : value;
}

const modalTextOverrides = `
  body.large-text .peminjaman-modal p,
  body.large-text .peminjaman-modal span,
  body.large-text .peminjaman-modal label,
  body.large-text .peminjaman-modal input,
  body.large-text .peminjaman-modal textarea,
  body.large-text .peminjaman-modal button {
    font-size: 14px !important;
  }

  .swal2-container {
    z-index: 10000 !important;
  }
`;
