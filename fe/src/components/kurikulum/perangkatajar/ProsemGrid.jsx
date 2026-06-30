import { useCallback, useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";

const BULAN_GANJIL = ["Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const BULAN_GENAP = ["Januari", "Februari", "Maret", "April", "Mei", "Juni"];
const MINGGU_PER_BULAN = [1, 2, 3, 4, 5];

function buildSnapshot(data) {
  return data.map((row) => ({ ...(row.gridData?.minggu || row.minggu) }));
}

function ProsemGrid({ data = [], onChange, onDelete, canDelete = false, semester = "Ganjil" }) {
  const bulanList = semester?.toLowerCase() === "genap" ? BULAN_GENAP : BULAN_GANJIL;
  // Ubah angka 3 menjadi 4 karena kita menambahkan kolom "Status"
  const totalColumns = 4 + bulanList.length * MINGGU_PER_BULAN.length + (canDelete ? 1 : 0);

  const [localMinggu, setLocalMinggu] = useState(() => buildSnapshot(data));
  const prevDataRef = useRef(data);

  useEffect(() => {
    if (prevDataRef.current !== data) {
      setLocalMinggu(buildSnapshot(data));
      prevDataRef.current = data;
    }
  }, [data]);

  const handleToggle = useCallback(
    (rowIndex, bulan, minggu, checked) => {
      const cellKey = `${bulan}-${minggu}`;

      // Optimistic update — immediately flip the checkbox
      setLocalMinggu((prev) => {
        const next = prev.map((m) => ({ ...m }));
        if (!next[rowIndex]) next[rowIndex] = {};
        if (checked) {
          next[rowIndex][cellKey] = true;
        } else {
          delete next[rowIndex][cellKey];
        }
        return next;
      });

      // Notify parent (triggers API mutation)
      onChange?.(rowIndex, bulan, minggu, checked);
    },
    [onChange],
  );

  return (
    <div className="overflow-x-auto pb-4">
      <table className="min-w-[1500px] w-full border-collapse text-xs">
        <thead className="bg-[var(--color-surface-subtle)] text-[var(--color-text-high-emphasis)]">
          <tr>
            <th rowSpan={2} className="border border-[var(--color-border-subtle)] px-2 py-2 text-center font-semibold w-[50px] min-w-[50px]">No</th>
            <th rowSpan={2} className="border border-[var(--color-border-subtle)] px-3 py-2 text-left font-semibold w-[250px] min-w-[250px]">Pokok Materi</th>
            <th rowSpan={2} className="border border-[var(--color-border-subtle)] px-3 py-2 text-left font-semibold w-[350px] min-w-[350px]">ATP</th>
            <th rowSpan={2} className="border border-[var(--color-border-subtle)] px-4 py-2 text-center font-medium">Status</th>
            {bulanList.map((bulan) => (
              <th
                key={bulan}
                colSpan={MINGGU_PER_BULAN.length}
                className="border border-[var(--color-border-subtle)] px-1 py-2 text-center font-semibold"
              >
                {bulan}
              </th>
            ))}
            {canDelete ? (
              <th rowSpan={2} className="border border-[var(--color-border-subtle)] px-2 py-2 text-center font-semibold w-[72px] min-w-[72px]">
                Aksi
              </th>
            ) : null}
          </tr>
          {/* Minggu */}
          <tr>
            {bulanList.map((bulan) =>
              MINGGU_PER_BULAN.map((minggu) => (
                <th
                  key={`${bulan}-${minggu}`}
                  className="border border-[var(--color-border-subtle)] px-1 py-1.5 text-center text-[10px] font-medium text-[var(--color-text-low-emphasis)] w-[30px]"
                >
                  {minggu}
                </th>
              ))
            )}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td
                colSpan={totalColumns}
                className="border border-[var(--color-border-subtle)] px-3 py-4 text-center text-sm text-[var(--color-text-low-emphasis)]"
              >
                Tidak ada data minggu.
              </td>
            </tr>
          ) : (
            data.map((row, rowIndex) => (
              <tr key={row.id ?? rowIndex} className="border-t border-[var(--color-border-subtle)] odd:bg-[var(--color-surface-subtle)]">
                <td className="border border-[var(--color-border-subtle)] px-2 py-2 text-center">{row.no}</td>
                <td className="border border-[var(--color-border-subtle)] px-3 py-2 text-left align-top">
                  <span className="font-medium text-[var(--color-text-high-emphasis)]">{row.pokokMateri}</span>
                </td>
                <td className="border border-[var(--color-border-subtle)] px-3 py-2 text-left align-top text-[var(--color-text-low-emphasis)]">
                  {row.atp}
                </td>
                <td className="px-3 py-2 border border-[var(--color-border-subtle)] text-center">
                  <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                    row.status === "Terverifikasi" ? "bg-green-100 text-green-700" :
                    row.status === "Revisi" ? "bg-red-100 text-red-700" :
                    "bg-yellow-100 text-yellow-700"
                  }`}>
                    {row.status}
                  </span>
                </td>
                {bulanList.map((bulan) =>
                  MINGGU_PER_BULAN.map((minggu) => {
                    const cellKey = `${bulan}-${minggu}`;
                    const checked = !!(localMinggu[rowIndex] && localMinggu[rowIndex][cellKey]);
                    return (
                      <td
                        key={cellKey}
                        className="border border-[var(--color-border-subtle)] px-0 py-1 text-center"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={row.isLocked}
                          onChange={(e) => handleToggle(rowIndex, bulan, minggu, e.target.checked)}
                          className={`h-3.5 w-3.5 rounded border-[var(--color-border-subtle)] text-[var(--color-brand-primary-500)] accent-[var(--color-brand-primary-500)] focus:ring-1 focus:ring-[var(--color-brand-primary-500)]/30 ${
                            row.isLocked ? "cursor-not-allowed opacity-50 bg-gray-200" : "cursor-pointer"
                          }`}
                        />
                      </td>
                    );
                  })
                )}
                
                {/* --- BAGIAN AKSI YANG SUDAH DIGABUNG --- */}
                {canDelete ? (
                  <td className="border border-[var(--color-border-subtle)] px-2 py-2 text-center">
                    {row.isLocked ? (
                      <span className="text-[var(--color-text-low-emphasis)] text-xs italic">Terkunci</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onDelete?.(row.raw || row)}
                        className="btn-delete-prosem inline-flex h-8 w-8 items-center justify-center rounded-lg transition focus:outline-none focus:ring-2 focus:ring-red-500/30"
                        aria-label="Hapus Prosem"
                        title="Hapus"
                      >
                        <Trash2 size={15} strokeWidth={2.2} />
                      </button>
                    )}
                  </td>
                ) : null}
                {/* -------------------------------------- */}

              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export { BULAN_GANJIL, BULAN_GENAP, MINGGU_PER_BULAN };
export default ProsemGrid;
