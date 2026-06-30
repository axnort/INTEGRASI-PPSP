import Button from "./Button.jsx";

export default function ActionButton({
    text = "",
    icon,
    color = "green",
    className = "",
    onClick,
    disabled = false,
}) {
    const variant = color === "red" ? "danger" : color === "gray" ? "outline" : "primary";
    const colors = {
        green: "bg-[#2F855A] hover:bg-[#276F4A]",
        blue: "bg-[#265F9C] hover:bg-[#1f4f83]",
        red: "",
        gray: "",
    };

    return (
        <Button
            variant={variant}
            onClick={onClick}
            disabled={disabled}
            icon={icon}
            className={`h-10 px-4 text-[14px] font-semibold ${colors[color] ?? ""} ${className}`}
        >
            {text}
        </Button>
    );
}
