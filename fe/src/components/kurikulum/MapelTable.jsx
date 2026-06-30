import { useEffect, useMemo, useState } from "react";
import CardMapel from "./CardMapel";

function MapelTable({
  data = [],
  loading = false,
  emptyMessage = "Data mapel tidak tersedia.",
  onSelectMapel,
  activeMapelId,
  initialPerPage = 6,
  perPageOptions = [6, 12, 48, 64],
}) {
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(initialPerPage);

  useEffect(() => {
    setPage(1);
  }, [data]);

  const totalPages = Math.max(1, Math.ceil(data.length / perPage));

  const paginatedData = useMemo(() => {
    const start = (page - 1) * perPage;
    return data.slice(start, start + perPage);
  }, [data, page, perPage]);

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-white shadow-sm">
      <div className="p-4 md:p-6">
        {loading ? (
          <div className="py-12 text-center text-sm text-[var(--color-text-low-emphasis)]">
            Memuat data...
          </div>
        ) : paginatedData.length === 0 ? (
          <div className="py-12 text-center text-sm text-[var(--color-text-low-emphasis)]">
            {emptyMessage}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {paginatedData.map((item) => (
              <CardMapel
                key={
                  item.id ||
                  item.ID_GURU_MAPEL ||
                  item.ID_KELAS ||
                  item.KODE_MAPEL ||
                  item.title
                }
                title={item.title}
                subtitle={item.subtitle}
                active={activeMapelId === (item.id || item.ID_GURU_MAPEL || item.ID_KELAS)}
                onClick={() => onSelectMapel?.(item)}
              />
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 items-center gap-2 border-t border-[var(--color-border-subtle)] px-4 py-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-[var(--color-text-low-emphasis)]">Tampilkan</span>
          <select
            value={perPage}
            onChange={(event) => {
              setPerPage(Number(event.target.value));
              setPage(1);
            }}
            className="h-7 rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-2 outline-none focus:ring-2 focus:ring-[var(--color-brand-primary-500)]/30"
          >
            {perPageOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <span className="text-[var(--color-text-low-emphasis)]">data</span>
        </div>

        <div className="flex items-center justify-center gap-2">
          {Array.from({ length: totalPages }).map((_, idx) => {
            const currentPage = idx + 1;
            const active = currentPage === page;
            return (
              <button
                key={currentPage}
                type="button"
                onClick={() => setPage(currentPage)}
                className={`h-6 min-w-6 rounded-md px-1.5 ${active
                  ? "bg-[var(--color-brand-primary-500)] text-[var(--color-text-invert)]"
                  : "text-[var(--color-text-activity)] hover:bg-[var(--color-interactive-hover)]"
                }`}
              >
                {currentPage}
              </button>
            );
          })}

          {page < totalPages ? (
            <button
              type="button"
              onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
              className="text-[var(--color-text-activity)] hover:text-[var(--color-brand-primary-600)]"
            >
              &gt;&gt;
            </button>
          ) : null}
        </div>

        <div />
      </div>
    </div>
  );
}

export default MapelTable;
