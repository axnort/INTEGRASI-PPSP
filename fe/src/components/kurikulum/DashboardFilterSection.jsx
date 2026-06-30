import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, Search, X } from "lucide-react";

const DASHBOARD_FILTER_STYLES = `
  .boda-searchselect-root { width: 100%; }

  .boda-searchselect-trigger {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    border-radius: var(--radius-boda-md);
    border: 1px solid rgba(38,95,156,0.18);
    background: var(--color-surface);
    box-shadow: var(--shadow-elevation-1);
    padding: 11px 14px;
    font-size: 14px;
    color: var(--color-text-high-emphasis);
    cursor: pointer;
    text-align: left;
    transition: border-color 150ms, box-shadow 150ms;
  }
  .boda-searchselect-trigger:hover,
  .boda-searchselect-trigger:focus-visible {
    border-color: var(--color-brand-primary-500);
    box-shadow: 0 0 0 3px rgba(38,95,156,0.14);
    outline: none;
  }
  .boda-searchselect-trigger:disabled {
    cursor: default;
    opacity: 1;
  }

  .boda-searchselect-value {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .boda-searchselect-icons {
    display: flex;
    align-items: center;
    gap: 4px;
    color: var(--color-text-low-emphasis);
    flex-shrink: 0;
  }

  .boda-searchselect-clear {
    display: flex;
    align-items: center;
    padding: 2px;
    border-radius: 50%;
    cursor: pointer;
    color: var(--color-text-low-emphasis);
    transition: background 150ms, color 150ms;
  }
  .boda-searchselect-clear:hover { background: rgba(198,40,40,0.1); color: #c62828; }

  .boda-searchselect-dropdown {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    right: 0;
    z-index: 50;
    background: var(--color-surface);
    border: 1px solid rgba(38,95,156,0.18);
    border-radius: var(--radius-boda-md);
    box-shadow: 0 8px 24px rgba(0,0,0,0.12), 0 2px 6px rgba(0,0,0,0.08);
    overflow: hidden;
    animation: bodaFadeUp 150ms ease-out both;
  }

  .boda-searchselect-searchbox {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    border-bottom: 1px solid rgba(38,95,156,0.1);
    background: var(--color-background-default);
  }

  .boda-searchselect-searchicon {
    flex-shrink: 0;
    color: var(--color-text-low-emphasis);
  }

  .boda-searchselect-input {
    flex: 1;
    border: none;
    outline: none;
    background: transparent;
    font-size: 13px;
    color: var(--color-text-high-emphasis);
    font-family: var(--font-body);
  }
  .boda-searchselect-input::placeholder { color: var(--color-text-disabled); }

  .boda-searchselect-searchclear {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    border: none;
    background: transparent;
    color: var(--color-text-disabled);
    cursor: pointer;
    border-radius: 50%;
  }
  .boda-searchselect-searchclear:hover {
    background: rgba(38,95,156,0.08);
    color: var(--color-brand-primary-500);
  }

  .boda-searchselect-list {
    max-height: 220px;
    overflow-y: auto;
    padding: 4px;
    list-style: none;
    margin: 0;
    scrollbar-width: thin;
    scrollbar-color: rgba(38,95,156,0.2) transparent;
  }

  .boda-searchselect-option {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 9px 12px;
    border-radius: var(--radius-boda-sm);
    font-size: 14px;
    color: var(--color-text-high-emphasis);
    cursor: pointer;
    transition: background 120ms;
  }
  .boda-searchselect-option:hover { background: rgba(38,95,156,0.07); }
  .boda-searchselect-option:focus-visible {
    outline: 2px solid rgba(38,95,156,0.4);
    outline-offset: -2px;
  }
  .boda-searchselect-option--active {
    background: rgba(38,95,156,0.1);
    color: var(--color-brand-primary-500);
    font-weight: 600;
  }

  .boda-searchselect-check {
    flex-shrink: 0;
    color: var(--color-brand-primary-500);
  }

  .boda-searchselect-empty {
    padding: 16px 12px;
    text-align: center;
    font-size: 13px;
    color: var(--color-text-low-emphasis);
  }

  @keyframes bodaFadeUp {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;

export function DashboardFilterSection({ children, className = "" }) {
  return (
    <section
      className={`rounded-[var(--radius-boda-lg)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-elevation-1)] ${className}`.trim()}
    >
      <style>{DASHBOARD_FILTER_STYLES}</style>
      {children}
    </section>
  );
}

export function DashboardFilterGrid({ children, className = "" }) {
  return (
    <div className={`grid gap-4 md:grid-cols-2 xl:max-w-[520px] ${className}`.trim()}>
      {children}
    </div>
  );
}

export function DashboardFilterField({ label, children, className = "" }) {
  return (
    <div className={`space-y-2 ${className}`.trim()}>
      <label className="text-[12px] font-bold uppercase tracking-[0.08em] text-[var(--color-text-low-emphasis)]">
        {label}
      </label>
      {children}
    </div>
  );
}

export function DashboardFilterAction({ children, className = "" }) {
  return (
    <div className={`flex items-end ${className}`.trim()}>
      {children}
    </div>
  );
}

export function DashboardSearchableSelect({
  id,
  value,
  onChange,
  options = [],
  placeholder = "Cari...",
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const selectedLabel = options.find((option) => option.value === value)?.label ?? "";

  const filtered = useMemo(() => {
    if (!query.trim()) return options;
    const q = query.toLowerCase();
    return options.filter((option) => option.label.toLowerCase().includes(q));
  }, [options, query]);

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
        setQuery("");
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function handleSelect(optValue) {
    if (disabled) return;
    onChange(optValue);
    setOpen(false);
    setQuery("");
  }

  return (
    <div ref={containerRef} className="boda-searchselect-root" style={{ position: "relative" }}>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (disabled) return;
          setOpen((current) => !current);
        }}
        disabled={disabled}
        className="boda-searchselect-trigger"
      >
        <span className="boda-searchselect-value">
          {selectedLabel || <span style={{ color: "var(--color-text-disabled)" }}>{placeholder}</span>}
        </span>
        <span className="boda-searchselect-icons">
          {value && !disabled ? (
            <span
              role="button"
              aria-label="Hapus pilihan"
              tabIndex={0}
              className="boda-searchselect-clear"
              onClick={(event) => {
                if (disabled) return;
                event.stopPropagation();
                onChange("");
                setQuery("");
              }}
              onKeyDown={(event) => {
                if (disabled) return;
                if (event.key === "Enter" || event.key === " ") {
                  event.stopPropagation();
                  onChange("");
                  setQuery("");
                }
              }}
            >
              <X size={14} strokeWidth={2} />
            </span>
          ) : null}
          <ChevronDown
            size={16}
            strokeWidth={2}
            style={{
              transition: "transform 200ms",
              transform: open ? "rotate(180deg)" : "rotate(0deg)",
            }}
          />
        </span>
      </button>

      {open ? (
        <div className="boda-searchselect-dropdown">
          <div className="boda-searchselect-searchbox">
            <Search size={14} strokeWidth={2} className="boda-searchselect-searchicon" />
            <input
              ref={inputRef}
              type="text"
              placeholder={placeholder}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="boda-searchselect-input"
              aria-label={placeholder}
            />
            {query ? (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setQuery("")}
                className="boda-searchselect-searchclear"
              >
                <X size={12} strokeWidth={2} />
              </button>
            ) : null}
          </div>

          <ul role="listbox" className="boda-searchselect-list">
            {filtered.length === 0 ? (
              <li className="boda-searchselect-empty">Tidak ada hasil untuk &quot;{query}&quot;</li>
            ) : (
              filtered.map((option) => (
                <li
                  key={option.value}
                  role="option"
                  aria-selected={option.value === value}
                  className={`boda-searchselect-option${option.value === value ? " boda-searchselect-option--active" : ""}`}
                  onClick={() => handleSelect(option.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") handleSelect(option.value);
                  }}
                  tabIndex={0}
                >
                  {option.label}
                  {option.value === value ? (
                    <CheckCircle2 size={14} strokeWidth={2} className="boda-searchselect-check" />
                  ) : null}
                </li>
              ))
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export function DashboardSimpleSelect({
  id,
  value,
  onChange,
  options = [],
  placeholder = "Pilih...",
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const selectedLabel = options.find((option) => option.value === value)?.label ?? "";

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function handleEscape(event) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open]);

  function handleSelect(optValue) {
    if (disabled) return;
    onChange(optValue);
    setOpen(false);
  }

  return (
    <div ref={containerRef} className="boda-searchselect-root" style={{ position: "relative" }}>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (disabled) return;
          setOpen((current) => !current);
        }}
        disabled={disabled}
        className="boda-searchselect-trigger"
      >
        <span className="boda-searchselect-value">
          {selectedLabel || <span style={{ color: "var(--color-text-disabled)" }}>{placeholder}</span>}
        </span>
        <span className="boda-searchselect-icons">
          <ChevronDown
            size={16}
            strokeWidth={2}
            style={{
              transition: "transform 200ms",
              transform: open ? "rotate(180deg)" : "rotate(0deg)",
            }}
          />
        </span>
      </button>

      {open ? (
        <div className="boda-searchselect-dropdown">
          <ul role="listbox" className="boda-searchselect-list">
            {options.map((option) => (
              <li
                key={option.value}
                role="option"
                aria-selected={option.value === value}
                className={`boda-searchselect-option${option.value === value ? " boda-searchselect-option--active" : ""}`}
                onClick={() => handleSelect(option.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") handleSelect(option.value);
                }}
                tabIndex={0}
              >
                {option.label}
                {option.value === value ? (
                  <CheckCircle2 size={14} strokeWidth={2} className="boda-searchselect-check" />
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
