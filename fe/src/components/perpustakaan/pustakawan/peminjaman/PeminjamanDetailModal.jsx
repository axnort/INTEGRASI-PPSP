import { BookOpen, Copy, FileText, X } from "lucide-react";
import { createPortal } from "react-dom";
import { createElement } from "react";
import { useLayoutEffect, useRef } from "react";

import { formatVisitDate } from "../../../../utils/perpustakaan/presensi/presensi.js";

export default function PeminjamanDetailModal({ isOpen, row, onClose }) {
  const contentRef = useRef(null);

  useLayoutEffect(() => {
    if (isOpen && contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [isOpen, row?.idPeminjaman]);

  if (!isOpen || !row) return null;

  const identityLabel = row.tipePeminjam === "Guru" ? "NIP" : "NISN";
  const identityValue = row.tipePeminjam === "Guru" ? row.nip : row.nisn;
  const borrowedCollections = Array.isArray(row.koleksi)
    ? row.koleksi
    : [row];
  const loanDuration = getLoanDurationLabel(row.borrowDate, row.dueDate);

  return createPortal(
    <div className="peminjaman-modal fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[rgba(15,23,42,0.45)] px-3 py-4 backdrop-blur-[1px] sm:px-4 sm:py-8">
      <style>{modalTextOverrides}</style>
      <div className="relative flex max-h-[calc(100vh-32px)] w-full max-w-[620px] flex-col overflow-hidden rounded-lg bg-white shadow-[0_4px_8px_rgba(0,0,0,0.15)]">
        <div className="border-b border-slate-200 bg-[#265F9C] px-4 py-3 sm:px-6">
          <div className="pr-10 !font-heading !text-[16px] !font-semibold !leading-6 !tracking-normal text-white sm:pr-12 sm:!text-[18px]">
            Detail Peminjaman
          </div>
          <p className="!mb-0 !mt-0.5 pr-10 !text-[11px] !leading-4 text-white/75 sm:pr-12 sm:!text-[12px] sm:!leading-5">
            Ringkasan transaksi peminjaman yang dipilih.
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

        <div ref={contentRef} className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <section>
            <SectionTitle>Data Anggota</SectionTitle>
            <DetailList
              items={[
                { label: "Nama", value: row.memberName },
                { label: identityLabel, value: identityValue },
                { label: "Peminjam", value: row.tipePeminjam },
                { label: "ID Peminjaman", value: row.idPeminjaman },
              ]}
            />
          </section>

          <section className="mt-4 border-t border-slate-200 pt-4">
            <SectionTitle>Ringkasan Transaksi</SectionTitle>
            <DetailList
              items={[
                { label: "Tanggal Pinjam", value: formatVisitDate(row.borrowDate) },
                { label: "Jatuh Tempo", value: formatVisitDate(row.dueDate) },
                { label: "Durasi", value: loanDuration },
                { label: "Status", value: row.statusLabel },
                { label: "Kondisi Buku", value: row.kondisiBuku },
                { label: "Denda", value: formatCurrency(row.denda) },
              ]}
            />
          </section>

          <section className="mt-4 border-t border-slate-200 pt-4">
            <SectionTitle>Koleksi Dipinjam</SectionTitle>
            <ul className="space-y-2">
              {borrowedCollections.map((collection, index) => (
                <li
                  key={collection.idCopy || `${collection.judulBuku}-${index}`}
                  className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#265F9C] text-white">
                    {collection.collectionType === "laporan" ? (
                      <FileText size={18} strokeWidth={2.2} />
                    ) : (
                      <BookOpen size={18} strokeWidth={2.2} />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                      <div className="text-[14px] font-semibold leading-5 text-slate-800">
                        {collection.judulBuku || "-"}
                      </div>
                      <span className="inline-flex w-fit shrink-0 items-center rounded bg-white px-2 py-1 text-[11px] font-semibold leading-none text-[#265F9C] ring-1 ring-blue-100">
                        {collection.collectionType === "laporan" ? "Laporan PKL" : "Buku"}
                      </span>
                    </div>
                    <div className="mt-2 grid gap-2 text-[12px] leading-5 text-slate-600 sm:grid-cols-2">
                      <CollectionMeta
                        icon={Copy}
                        label="ID Copy"
                        value={collection.idCopy}
                      />
                      {collection.collectionType === "laporan" ? (
                        <CollectionMeta
                          icon={FileText}
                          label="ID MST Laporan"
                          value={collection.idLaporan}
                        />
                      ) : (
                        <CollectionMeta
                          icon={BookOpen}
                          label="ISBN"
                          value={collection.isbn}
                        />
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-3">
              <DetailList items={[{ label: "Keterangan", value: row.keterangan }]} />
            </div>
          </section>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 items-center justify-center rounded border border-slate-300 bg-white px-3 text-[12px] font-medium text-slate-700 shadow-sm transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 sm:h-10 sm:px-4 sm:text-[14px]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function CollectionMeta({ icon, label, value }) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded border border-slate-200 bg-white px-2.5 py-1.5">
      {createElement(icon, {
        size: 14,
        className: "shrink-0 text-[#265F9C]",
        strokeWidth: 2.2,
      })}
      <span className="shrink-0 text-slate-500">{label}:</span>
      <span className="min-w-0 break-words font-semibold text-slate-800">
        {value || "-"}
      </span>
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <div className="mb-2 !font-heading !text-[14px] !font-semibold !leading-5 !tracking-normal text-slate-900 sm:!text-[16px] sm:!leading-6">
      {children}
    </div>
  );
}

function DetailList({ items }) {
  return (
    <ul className="space-y-1.5">
      {items.map((item) => (
        <li
          key={item.label}
          className="grid grid-cols-[8px_100px_minmax(0,1fr)] items-start gap-x-2 !text-[12px] !leading-5 sm:grid-cols-[8px_135px_minmax(0,1fr)] sm:!text-[14px] sm:!leading-6"
        >
          <span className="mt-[9px] h-1.5 w-1.5 rounded-full bg-slate-400" />
          <span className="text-slate-500">{item.label}:</span>
          <span className="break-words font-semibold text-slate-800">
            {item.value || "-"}
          </span>
        </li>
      ))}
    </ul>
  );
}

function formatCurrency(value) {
  const amount = Number(value || 0);

  if (!Number.isFinite(amount) || amount <= 0) return "Rp 0";

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function getLoanDurationLabel(borrowDateValue, dueDateValue) {
  const borrowDate = parseDateOnly(borrowDateValue);
  const dueDate = parseDateOnly(dueDateValue);

  if (!borrowDate || !dueDate) {
    return "-";
  }

  const durationInDays = Math.round(
    (dueDate.getTime() - borrowDate.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (!Number.isFinite(durationInDays) || durationInDays < 0) {
    return "-";
  }

  return `${durationInDays} hari`;
}

function parseDateOnly(value) {
  if (!value) {
    return null;
  }

  const dateText = String(value).slice(0, 10);
  const [year, month, day] = dateText.split("-").map(Number);

  if (!year || !month || !day) {
    return null;
  }

  const date = new Date(year, month - 1, day);

  return Number.isNaN(date.getTime()) ? null : date;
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
`;
