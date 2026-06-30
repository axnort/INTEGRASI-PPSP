export default function Button({
    children,
    variant = "primary",
    type = "button",
    className = "",
    icon: Icon,
    ...props
}) {
    const variants = {
        primary: "bg-[#265F9C] text-white hover:bg-[#1f4f83]",
        secondary: "bg-slate-600 text-white hover:bg-slate-700",
        danger: "bg-[#C62828] text-white hover:bg-[#B42318]",
        outline: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
    };

    return (
        <button
            type={type}
            className={`inline-flex min-h-[38px] items-center justify-center gap-2 rounded px-4 py-2 font-roboto text-[14px] font-medium leading-5 shadow-sm transition duration-150 focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 disabled:cursor-not-allowed disabled:opacity-55 ${variants[variant] ?? ""} ${className}`}
            {...props}
        >
            {Icon && <Icon size={18} strokeWidth={2.2} />}
            {children}
        </button>
    );
}
