import dayjs from "dayjs";
import { useMemo } from "react";
import {
  buildWeekEventLayout,
  DEFAULT_SLOT_BOUNDARIES,
  formatDateLabel,
  formatMinutesToLabel,
  PIXELS_PER_MINUTE,
  timeToMinutes,
} from "./jadwalUtils.js";
import "./jadwalMapelView.css";

function WeekView({ rows, weekDays, onSelectEvent }) {
  const timelineData = useMemo(() => {
    const defaultBoundaries = DEFAULT_SLOT_BOUNDARIES.map((time) => timeToMinutes(time)).filter(
      (value) => Number.isFinite(value),
    );

    if (defaultBoundaries.length < 2) {
      return {
        boundaries: [420, 465, 510, 555, 600, 645],
        minStart: 420,
        maxEnd: 645,
      };
    }

    return {
      boundaries: defaultBoundaries,
      minStart: defaultBoundaries[0],
      maxEnd: defaultBoundaries[defaultBoundaries.length - 1],
    };
  }, [rows]);

  const slotRanges = useMemo(() => {
    const slots = [];
    for (let index = 0; index < timelineData.boundaries.length - 1; index += 1) {
      slots.push({
        start: timelineData.boundaries[index],
        end: timelineData.boundaries[index + 1],
      });
    }
    return slots;
  }, [timelineData.boundaries]);

  const timelineHeight = (timelineData.maxEnd - timelineData.minStart) * PIXELS_PER_MINUTE;
  const slotHeight = timelineHeight / Math.max(1, slotRanges.length);

  const positionedEventsByDay = useMemo(
    () => buildWeekEventLayout(rows, weekDays),
    [rows, weekDays],
  );

  return (
    <section className="jadwal-view-shell" style={{ "--jadwal-slot-height": `${slotHeight}px` }}>
      <div className="overflow-x-auto">
        <div className="jadwal-week-shell">
          <div className="jadwal-week-grid jadwal-week-header">
            <div className="jadwal-week-headcell jadwal-week-headcell-sesi">
              Sesi
            </div>
            {weekDays.map((dayItem) => (
              <div key={dayItem.dateValue} className="jadwal-week-headcell text-center">
                <div className="jadwal-week-headlabel">
                  {dayItem.label}
                </div>
                <div className="jadwal-week-headdate">
                  {formatDateLabel(dayItem.dateValue, "DD MMM")}
                </div>
              </div>
            ))}
          </div>

          <div className="jadwal-week-grid">
            <div className="relative jadwal-week-time-col">
              <div className="relative jadwal-week-time" style={{ height: `${timelineHeight}px` }}>
                {slotRanges.map((slot) => {
                  const top = (slot.start - timelineData.minStart) * PIXELS_PER_MINUTE;
                  return (
                    <div key={`${slot.start}-${slot.end}`}>
                      <div
                        className="absolute left-0 right-0 border-t border-[var(--color-border-subtle)]"
                        style={{ top: `${top}px` }}
                      />
                      <p className="jadwal-week-time-label" style={{ top: `${top + 8}px` }}>
                        {formatMinutesToLabel(slot.start)} - {formatMinutesToLabel(slot.end)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {weekDays.map((dayItem) => {
              const positionedEvents = positionedEventsByDay[dayItem.dateValue] || [];

              return (
                <div
                  key={dayItem.dateValue}
                  className={`jadwal-week-day relative ${dayjs(dayItem.dateValue).isSame(dayjs(), "day") ? "is-today" : ""}`}
                  style={{ height: `${timelineHeight}px` }}
                >
                  {slotRanges.map((slot) => {
                    const top = (slot.start - timelineData.minStart) * PIXELS_PER_MINUTE;
                    return (
                      <div
                        key={`${dayItem.dateValue}-${slot.start}`}
                        className="jadwal-week-slot-line"
                        style={{ top: `${top}px` }}
                      />
                    );
                  })}

                  {positionedEvents.map(({ item, start, end, laneIndex, laneCount }) => {
                    const top = (start - timelineData.minStart) * PIXELS_PER_MINUTE + 4;
                    const height = Math.max(slotHeight - 8, (end - start) * PIXELS_PER_MINUTE - 8);
                    const width = 100 / Math.max(1, laneCount);
                    const left = laneIndex * width;
                    const dense = laneCount >= 3;

                    return (
                      <article
                        key={`${item.TGL_JADWAL}-${item.ID_TR_JADWAL}-${start}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => onSelectEvent(item)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            onSelectEvent(item);
                          }
                        }}
                        className="jadwal-week-event"
                        style={{
                          top: `${top}px`,
                          left: `calc(${left}% + 4px)`,
                          width: `calc(${width}% - 8px)`,
                          height: `${height}px`,
                          zIndex: laneIndex + 2,
                        }}
                      >
                        <div className="jadwal-week-event-title line-clamp-2">
                          {item.mapel?.NAMA_MAPEL || item.KODE_MAPEL || "-"}
                        </div>
                        <p className="jadwal-week-event-meta line-clamp-1">
                          {item.karyawan?.NAMA_KARYAWAN || item.NIP_KARYAWAN || "-"}
                        </p>
                        <p className="jadwal-week-event-meta line-clamp-1">
                          {item.RUANGAN_MAPEL || "-"}
                        </p>
                        {!dense ? (
                          <p className="jadwal-week-event-meta line-clamp-1">
                            {item.kelas?.KODE_KELAS || item.KELAS || item.NAMA_KELAS || "-"}
                          </p>
                        ) : null}
                        <div className="jadwal-week-event-foot">
                          Klik untuk detail
                        </div>
                      </article>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export default WeekView;
