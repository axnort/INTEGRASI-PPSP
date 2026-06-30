function FilterField({
  value,
  onChange,
  options = [],
  className = '',
  inputClassName = '',
}) {
  return (
    <div className={className}>
      <div className="relative">
        <select
          value={value}
          onChange={onChange}
          className={`block w-full appearance-none rounded-[18px] border border-[#cbd6ea] bg-white px-4 py-3 pr-10 text-sm font-semibold text-[#265F9C] outline-none transition focus:border-[#265F9C] ${inputClassName}`.trim()}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-[#7f8795]">
          <i className="bi bi-chevron-down"></i>
        </span>
      </div>
    </div>
  )
}

export default FilterField
