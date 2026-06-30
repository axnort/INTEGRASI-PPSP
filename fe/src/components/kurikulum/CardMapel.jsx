import { useState } from "react";

function CardMapel({ title, subtitle, active = false, onClick }) {
  const patterns = [
    "https://images.unsplash.com/photo-1620121478247-ec786b9be2fa?w=800&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1690046793146-dd1cc08ea17d?w=800&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1687197180710-b2b9484a3c5f?w=800&auto=format&fit=crop",
  ];

  const [randomPattern] = useState(() => {
    const index = Math.floor(Math.random() * patterns.length);
    return patterns[index];
  });

  return (
    <button
      type="button"
      onClick={onClick}
      className={`card-mapel-btn ${active ? "active" : ""}`}
    >
      <div
        className="h-32 w-full bg-cover bg-center sm:h-36 lg:h-40"
        style={{
          backgroundImage: `url(${randomPattern})`,
        }}
      />

      <div className="px-4 py-4 sm:px-5">
        <div className="text-sm font-bold sm:text-base">
          {title}
        </div>
        {subtitle && (
          <div className="mt-1 text-xs text-[var(--color-text-low-emphasis)] sm:text-sm">
            {subtitle}
          </div>
        )}
      </div>
    </button>
  );
}

export default CardMapel;
