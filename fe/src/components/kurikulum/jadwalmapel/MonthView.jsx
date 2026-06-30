import { useMemo } from "react";
import dayjs from "dayjs";
import {
  buildMonthCells,
  formatDateLabel,
  normalizeDateValue,
  timeToMinutes,
} from "./jadwalUtils.js";
import "./jadwalMapelView.css";

function MonthView({ rows, selectedDate, onSelectDate }) {
  const monthCells = useMemo(() => buildMonthCells(selectedDate), [selectedDate]);

  const eventsByDay = useMemo(() => {
    return rows.reduce((accumulator, item) => {
      const dateValue = normalizeDateValue(item.TGL_JADWAL);
      if (!dateValue) return accumulator;

      if (!accumulator[dateValue]) {
        accumulator[dateValue] = [];
      }

      accumulator[dateValue].push(item);
      accumulator[dateValue].sort((left, right) => {
        const leftStart = timeToMinutes(left.JAM_MULAI_MAPEL) ?? 0;
        const rightStart = timeToMinutes(right.JAM_MULAI_MAPEL) ?? 0;
        return leftStart - rightStart;
      });

      return accumulator;
    }, {});
  }, [rows]);

  const monthTitle = useMemo(() => dayjs(selectedDate).format("MMMM YYYY"), [selectedDate]);
  const weeks = [];
  for (let index = 0; index < monthCells.length; index += 6) {
    weeks.push(monthCells.slice(index, index + 6));
  }

  return (
    <section className="jadwal-view-shell">
      <div className="jadwal-view-header">
        <div>
          <h3 className="jadwal-view-title">{monthTitle}</h3>
          <p className="jadwal-view-subtitle">Klik tanggal untuk pindah ke week view.</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="jadwal-month-shell">
          <div className="jadwal-month-weekdays">
            {["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"].map((label) => (
              <div key={label} className="jadwal-month-weekday">
                {label}
              </div>
            ))}
          </div>

          <div className="jadwal-month-grid">
            {weeks.flat().map((cell) => {
              const events = eventsByDay[cell.dateValue] || [];
              const visibleEvents = events.slice(0, 2);
              const extraCount = Math.max(0, events.length - visibleEvents.length);
              const isSelected = normalizeDateValue(selectedDate) === cell.dateValue;

              return (
                <button
                  key={cell.dateValue}
                  type="button"
                  onClick={() => onSelectDate(cell.dateValue)}
                  className={`jadwal-month-cell ${cell.isCurrentMonth ? "" : "is-outside"} ${isSelected ? "is-selected" : ""}`}
                >
                  <div className="jadwal-month-top">
                    <span className={`jadwal-month-number ${cell.isToday ? "is-today" : ""}`}>
                      {cell.label}
                    </span>
                    <span className="jadwal-month-day-label">
                      {formatDateLabel(cell.dateValue, "ddd")}
                    </span>
                  </div>

                  <div className="jadwal-month-event-list">
                    {visibleEvents.map((item) => (
                      <div key={`${cell.dateValue}-${item.ID_TR_JADWAL}`} className="jadwal-month-event">
                        <div className="jadwal-month-event-title">
                          {item.mapel?.NAMA_MAPEL || item.KODE_MAPEL || "-"}
                        </div>
                        <div className="jadwal-month-event-meta">
                          {formatDateLabel(`2000-01-01 ${item.JAM_MULAI_MAPEL}`, "HH:mm")} -{" "}
                          {formatDateLabel(`2000-01-01 ${item.JAM_SELESAI_MAPEL}`, "HH:mm")}
                        </div>
                      </div>
                    ))}

                    {extraCount ? (
                      <div className="jadwal-month-more">+{extraCount} jadwal lainnya</div>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export default MonthView;
