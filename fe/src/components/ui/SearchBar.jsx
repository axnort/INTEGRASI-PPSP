import React from 'react';

export default function SearchBar({
    value,
    onChange,
    onSubmit,
    placeholder = 'Cari...',
    size = 'sm',
    className = '',
    inputClassName = '',
    showButton = true,
    ...props
}) {
    const isSmall = size === 'sm';
    
    return (
        <form className={`adminlte-card-tools w-full sm:w-auto ${className}`.trim()} onSubmit={onSubmit} {...props}>
            <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative w-full sm:w-64 md:w-80">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                    </div>
                    <input
                        type="search"
                        placeholder={placeholder}
                        className={`block w-full pl-9 pr-3 ${isSmall ? 'py-1.5' : 'py-2'} border border-gray-200 rounded-lg leading-5 bg-gray-50 text-gray-900 placeholder-gray-500 focus:outline-none focus:bg-white focus:border-brand-primary-500 focus:ring-1 focus:ring-brand-primary-500 sm:text-sm transition-colors duration-200 ${inputClassName}`.trim()}
                        value={value}
                        onChange={onChange}
                    />
                </div>
                {showButton && (
                    <button
                        type="submit"
                        className="px-3 text-sm font-semibold text-white bg-brand-primary-500 hover:bg-brand-primary-600 focus:outline-none transition-colors duration-200 flex-shrink-0"
                        style={{ borderRadius: "8px", minHeight: isSmall ? "32px" : "38px", padding: isSmall ? "4px 12px" : "8px 16px" }}
                    >
                        Cari
                    </button>
                )}
            </div>
        </form>
    );
}
