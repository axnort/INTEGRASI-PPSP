export default function SearchInput({
    value = "",
    onChange,
    onSearch,
    placeholder = "Cari...",
    className = "",
}) {
    const searchValue = String(value ?? "");
    const handleSearch = () => {
        onSearch?.(searchValue);
    };

    return (
        <div className={`input-group input-group-sm w-full ${className}`}>
            <input
                type="search"
                className="form-control"
                placeholder={placeholder}
                value={searchValue}
                onChange={onChange}
                onKeyDown={(event) => {
                    if (event.key === "Enter") {
                        event.preventDefault();
                        handleSearch();
                    }
                }}
            />
            <button
                type="button"
                onClick={handleSearch}
                className="input-group-text bg-primary text-white border-0"
                style={{ cursor: "pointer" }}
                aria-label="Cari"
            >
                <i className="bi bi-search"></i>
            </button>
        </div>
    );
}
