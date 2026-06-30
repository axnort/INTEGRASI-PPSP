import { useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import "./jadwalToolbar.css";
import { ButtonAdd } from "../../ui/Buttons.jsx";
import Select from "../../ui/Select.jsx";
import { formatDateLabel } from "./jadwalUtils.js";

const viewModeOptions = [
  { value: "week", label: "Week View" },
  { value: "month", label: "Month View" },
];

function CalendarIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none">
      <rect x="3" y="5" width="18" height="16" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 3v4M16 3v4M3 9h18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M7.5 13h3M13.5 13h3M7.5 17h3M13.5 17h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function JadwalToolbar({
  totalMapel,
  viewMode,
  selectedDate,
  titleLabel,
  subtitleLabel,
  onChangeDate,
  onChangeViewMode,
  onToday,
  onPrevious,
  onNext,
  canCreate,
  onCreate,
}) {
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [displayedMonth, setDisplayedMonth] = useState(() => dayjs(selectedDate).toDate());
  const datePickerRef = useRef(null);

  const weekSelection = useMemo(() => {
    const baseDate = dayjs(selectedDate);
    const start = baseDate.startOf("isoWeek");
    const end = start.add(5, "day");

    return {
      range: {
        from: start.toDate(),
        to: end.toDate(),
      },
      selected: baseDate.toDate(),
    };
  }, [selectedDate]);

  useEffect(() => {
    if (!isDatePickerOpen) return;

    const handleClickOutside = (event) => {
      if (!datePickerRef.current?.contains(event.target)) {
        setIsDatePickerOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDatePickerOpen]);

  return (
    <div className="mb-4 flex flex-col gap-4 2xl:flex-row 2xl:items-start 2xl:justify-between">
      <div className="flex flex-1 flex-col gap-3 xl:flex-row xl:items-stretch">
        <div className="flex min-h-[96px] flex-1 flex-col justify-between rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] px-4 py-3 sm:px-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-low-emphasis)]">
            Total Mata Pelajaran
          </p>
          <p className="mt-1 text-2xl font-bold text-[var(--color-brand-primary-600)] sm:text-3xl">
            {totalMapel}
          </p>
        </div>

        <div className="flex flex-1 flex-col gap-3 md:flex-row md:items-stretch">
          <div ref={datePickerRef} className="relative flex-1">
            <button
              type="button"
              onClick={() => {
                setDisplayedMonth(dayjs(selectedDate).toDate());
                setIsDatePickerOpen((previous) => !previous);
              }}
              className="flex h-full min-h-[96px] w-full min-w-0 items-center gap-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-3 text-left shadow-sm transition hover:border-[var(--color-brand-primary-300)] hover:shadow-md md:min-w-[280px]"
            >
              <span className="rounded-lg bg-[var(--color-brand-primary-50)] p-2 text-[var(--color-brand-primary-600)]">
                <i className="bi bi-calendar3" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col justify-center">
                <span className="block text-xs font-semibold uppercase tracking-wide text-[var(--color-text-low-emphasis)]">
                  {viewMode === "week" ? "Minggu Aktif" : "Bulan Aktif"}
                </span>
                <span className="block text-sm font-semibold text-[var(--color-text-high-emphasis)]">
                  {titleLabel}
                </span>
                <span className="block text-xs text-[var(--color-text-low-emphasis)]">
                  {subtitleLabel || `Acuan: ${formatDateLabel(selectedDate)}`}
                </span>
              </span>
            </button>

            {isDatePickerOpen ? (
              <div
                className="absolute left-0 top-full z-30 mt-2 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-3 shadow-xl"
                style={{
                  backgroundColor: "#ffffff",
                  "--rdp-selected-border": "0px solid transparent",
                  "--rdp-day_button-border-radius": "0px",
                  "--rdp-accent-color": "var(--color-brand-primary-500)",
                  "--rdp-accent-background-color": "var(--color-brand-primary-50)",
                }}
              >
                <DayPicker
                  className="jm-daypicker"
                  mode="range"
                  selected={weekSelection.range}
                  month={displayedMonth}
                  onMonthChange={setDisplayedMonth}
                  weekStartsOn={1}
                  showOutsideDays
                  modifiers={{
                    activeDay: weekSelection.selected,
                  }}
                  modifiersClassNames={{
                    activeDay: "jm-active-day",
                  }}
                  styles={{
                    root: {
                      backgroundColor: "#ffffff",
                    },
                    months: {
                      backgroundColor: "#ffffff",
                    },
                    month: { color: "var(--color-text-high-emphasis)" },
                    caption_label: {
                      color: "var(--color-text-high-emphasis)",
                      fontWeight: 700,
                    },
                    nav_button: {
                      color: "var(--color-brand-primary-600)",
                    },
                    day: {
                      padding: 0,
                    },
                    day_button: {
                      width: "40px",
                      height: "40px",
                      borderRadius: "10px",
                      position: "relative",
                      zIndex: 1,
                    },
                    selected: {
                      backgroundColor: "transparent",
                      color: "inherit",
                    },
                    outside: {
                      color: "var(--color-text-low-emphasis)",
                      opacity: 0.55,
                    },
                    weekday: {
                      color: "var(--color-brand-primary-600)",
                      fontWeight: 700,
                    },
                    today: {
                      color: "var(--color-brand-primary-600)",
                      fontWeight: 700,
                    },
                  }}
                  onDayClick={(date) => {
                    if (!date) return;
                    setDisplayedMonth(dayjs(date).toDate());
                    onChangeDate(dayjs(date).format("YYYY-MM-DD"));
                    setIsDatePickerOpen(false);
                  }}
                />
              </div>
            ) : null}
          </div>

          <div className="flex min-h-[96px] min-w-0 flex-col justify-between gap-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-3 shadow-sm md:min-w-[220px]">
            <span className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-low-emphasis)]">
              Mode Tampilan
            </span>
            <Select
              name="viewMode"
              value={viewMode}
              onChange={(event) => onChangeViewMode(event.target.value)}
              className="form-select-sm"
              style={{ backgroundColor: "var(--color-surface)" }}
            >
              {viewModeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 xl:items-end">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToday}
            className="inline-flex h-10 items-center rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 text-sm font-semibold text-[var(--color-text-high-emphasis)] shadow-sm transition-all duration-200 hover:border-[var(--color-brand-primary-300)] hover:bg-[var(--color-brand-primary-50)] hover:text-[var(--color-brand-primary-700)] hover:shadow-md active:scale-[0.98]"
          >
            Hari Ini
          </button>
          <button
            type="button"
            onClick={onPrevious}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-[var(--color-text-high-emphasis)] shadow-sm transition-all duration-200 hover:border-[var(--color-brand-primary-300)] hover:bg-[var(--color-brand-primary-50)] hover:text-[var(--color-brand-primary-700)] hover:shadow-md active:scale-[0.98]"
            aria-label="Sebelumnya"
          >
            <span className="text-lg font-semibold leading-none">&lsaquo;</span>
          </button>
          <button
            type="button"
            onClick={onNext}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-[var(--color-text-high-emphasis)] shadow-sm transition-all duration-200 hover:border-[var(--color-brand-primary-300)] hover:bg-[var(--color-brand-primary-50)] hover:text-[var(--color-brand-primary-700)] hover:shadow-md active:scale-[0.98]"
            aria-label="Berikutnya"
          >
            <span className="text-lg font-semibold leading-none">&rsaquo;</span>
          </button>
        </div>

        {canCreate ? (
          <ButtonAdd onClick={onCreate} label="Tambah Jadwal" className="w-full xl:ml-auto xl:w-auto" />
        ) : null}
      </div>
    </div>
  );
}

export default JadwalToolbar;
