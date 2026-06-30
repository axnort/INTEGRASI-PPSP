import { useEffect, useMemo, useRef, useState } from "react";

function JadwalFilterField({
  name = "",
  value = "",
  onChange,
  options = [],
  placeholder = "Pilih",
  required = false,
  disabled = false,
  maxVisibleOptions = 3,
  className = "",
  error = false,
}) {
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);

  const normalizedValue = value ?? "";
  const normalizedOptions = useMemo(
    () =>
      (options || []).map((option) => ({
        value: String(option.value ?? ""),
        label: option.label ?? String(option.value ?? ""),
        className: option.className ?? "",
      })),
    [options],
  );
  const hasEmptyOption = normalizedOptions.some((option) => option.value === "");
  const isEmptyState = normalizedOptions.length === 0 && !hasEmptyOption;

  const selectedOption = normalizedOptions.find(
    (option) => option.value === String(normalizedValue),
  );

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  useEffect(() => {
    if (disabled && open) {
      setOpen(false);
    }
  }, [disabled, open]);

  const dropdownMaxHeight = Math.max(1, maxVisibleOptions) * 44;

  return (
    <div ref={rootRef} className={`relative ${className}`.trim()}>
      <select
        name={name}
        value={String(normalizedValue)}
        onChange={() => {}}
        required={required}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute h-0 w-0 opacity-0"
      >
        {!required && !hasEmptyOption ? <option value="">{placeholder}</option> : null}
        {normalizedOptions.map((option) => (
          <option key={`hidden-${option.value}`} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={() => {
          if (disabled || isEmptyState) return;
          setOpen((prev) => !prev);
        }}
        disabled={disabled || isEmptyState}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-lg border px-3 text-left outline-none transition disabled:cursor-not-allowed disabled:bg-[var(--color-surface-subtle)] disabled:text-[var(--color-text-disabled)] ${
          error
            ? "border-[var(--color-error)] bg-[var(--color-surface-danger-subtle)] text-gray-900 focus:border-[var(--color-error)] focus:ring-2 focus:ring-[var(--color-error)]/20"
            : "border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-[var(--color-text-high-emphasis)] focus:ring-2 focus:ring-[var(--color-brand-primary-500)]/30"
        }`}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span
          className={`truncate ${selectedOption?.className || ""} ${
            error && !selectedOption ? "text-red-300" : ""
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <span className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true">
          ▼
        </span>
      </button>

      {open && !isEmptyState ? (
        <div
          role="listbox"
          className="absolute z-30 mt-1 w-full overflow-y-auto rounded-md border border-[var(--color-border-subtle)] bg-[var(--color-surface)] py-1 shadow-lg"
          style={{ maxHeight: `${dropdownMaxHeight}px` }}
        >
          {!required && !hasEmptyOption ? (
            <button
              type="button"
              onClick={() => {
                onChange?.("");
                setOpen(false);
              }}
              className={`block w-full px-3 py-2 text-left text-sm hover:bg-[var(--color-interactive-hover)] ${
                normalizedValue === ""
                  ? "bg-[var(--color-surface-subtle)] font-medium text-[#222222]"
                  : "text-[#222222]"
              }`}
            >
              {placeholder}
            </button>
          ) : null}

          {normalizedOptions.length ? (
            normalizedOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange?.(option.value);
                  setOpen(false);
                }}
                className={`block w-full px-3 py-2 text-left text-sm hover:bg-[var(--color-interactive-hover)] ${
                  String(normalizedValue) === option.value
                    ? "bg-[var(--color-surface-subtle)] font-medium"
                    : ""
                } ${option.className || "text-[var(--color-text-high-emphasis)]"}`}
              >
                {option.label}
              </button>
            ))
          ) : (
            <div className="px-3 py-2 text-sm text-[var(--color-text-low-emphasis)]">
              Tidak ada opsi
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default JadwalFilterField;
