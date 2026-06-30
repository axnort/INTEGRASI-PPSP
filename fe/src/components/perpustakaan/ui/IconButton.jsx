export default function IconButton({ icon: Icon, onClick, className = "", iconSize = 20 }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`inline-flex h-9 w-9 items-center justify-center rounded text-slate-500 transition duration-150 hover:bg-slate-100 hover:text-[#265F9C] focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 ${className}`}
            aria-label="Tutup"
        >
            {Icon && <Icon size={iconSize} strokeWidth={2} />}
        </button>
    );
}
