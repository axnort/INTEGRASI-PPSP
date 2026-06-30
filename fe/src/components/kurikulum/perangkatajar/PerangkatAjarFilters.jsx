import Select from "../../ui/Select.jsx";

const DEFAULT_SEMESTER_OPTIONS = [
  { value: "Ganjil", label: "Semester Ganjil" },
  { value: "Genap", label: "Semester Genap" },
];

function PerangkatAjarFilters({
  semester = "Ganjil",
  onSemesterChange,
  semesterOptions = DEFAULT_SEMESTER_OPTIONS,
  className = "",
}) {
  return (
    <div className={`flex flex-col gap-3 md:flex-row md:items-center ${className}`.trim()}>
      <div className="inline-flex overflow-hidden rounded-lg bg-[var(--color-surface-subtle)] p-1">
        {semesterOptions.map((option) => {
          const active = String(semester) === String(option.value);

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onSemesterChange?.(option.value)}
              className={`h-10 min-w-[140px] rounded-md px-4 text-sm font-semibold transition ${
                active
                  ? "bg-[var(--color-brand-primary-500)] text-[var(--color-text-invert)] shadow-sm"
                  : "text-[var(--color-text-high-emphasis)] hover:bg-[var(--color-interactive-hover)]"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default PerangkatAjarFilters;
