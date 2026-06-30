const FieldGrid = ({ children }) => (
    <>
        <style>
            {`
                .calon-siswa-field-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 1rem 1.25rem;
                }

                .calon-siswa-field-grid .mb-3 {
                    margin-bottom: 0 !important;
                }

                .calon-siswa-field-col-full {
                    grid-column: 1 / -1;
                }

                .calon-siswa-prestasi-grid,
                .calon-siswa-dokumen-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 1rem 1.25rem;
                }

                .calon-siswa-prestasi-grid .mb-3,
                .calon-siswa-dokumen-grid .mb-3 {
                    margin-bottom: 0 !important;
                }

                @media (max-width: 767.98px) {
                    .calon-siswa-field-grid,
                    .calon-siswa-prestasi-grid,
                    .calon-siswa-dokumen-grid {
                        grid-template-columns: 1fr;
                    }
                }
            `}
        </style>
        <div className="calon-siswa-field-grid">{children}</div>
    </>
);

export const FieldCol = ({ children, size = "col-12 col-md-6" }) => {
    const isFull = size === "col-12";
    return <div className={isFull ? "calon-siswa-field-col-full" : undefined}>{children}</div>;
};

export default FieldGrid;
