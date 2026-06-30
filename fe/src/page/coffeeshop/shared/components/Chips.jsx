import { useState } from 'react'

function Chips({ items = [], active = '', onChange }) {
  const [hoveredChip, setHoveredChip] = useState('')

  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => {
        const label = typeof item === 'string' ? item : item.label
        const value = typeof item === 'string' ? item : item.value
        const isActive = active === value
        const isHovered = hoveredChip === value

        return (
          <button
            key={value}
            type="button"
            className={`badge rounded-pill border px-3 py-2 text-xs font-semibold transition-colors ${
              isActive
                ? 'text-bg-primary border-primary'
                : 'text-bg-light text-secondary border'
            }`}
            style={
              !isActive
                ? {
                    backgroundColor: isHovered ? '#eef4fb' : '#ffffff',
                    color: isHovered ? '#265F9C' : '#6B7280',
                    borderColor: isHovered ? '#bfd1e7' : '#d8dee6',
                  }
                : undefined
            }
            onMouseEnter={() => setHoveredChip(value)}
            onMouseLeave={() => setHoveredChip('')}
            onClick={() => onChange?.(value)}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}

export default Chips
