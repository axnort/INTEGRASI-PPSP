export const PENDAFTARAN_STEPS = ["Data Diri", "Orang Tua / Wali", "Data Akademik", "Unggah Dokumen", "Review & Submit"];

const PendaftaranStepper = ({ step, completed = false }) => {
    const progressValue = completed ? 1 : step / (PENDAFTARAN_STEPS.length - 1);

    return (
    <div className="card shadow-sm border-0" style={{ borderRadius: 8 }}>
        <div className="card-body calon-siswa-form-step-card">
            <style>{`
                .calon-siswa-form-step-card {
                    padding: 1.25rem 1.5rem;
                }

                .calon-siswa-form-content-card {
                    padding: 1.25rem 1.5rem;
                }

                @media (min-width: 768px) {
                    .calon-siswa-form-content-card {
                        padding: 1.5rem;
                    }
                }

                .calon-siswa-form-steps {
                    position: relative;
                    min-height: 74px;
                }

                .calon-siswa-form-steps::before {
                    content: "";
                    position: absolute;
                    left: 1.25rem;
                    right: 1.25rem;
                    top: 1.25rem;
                    height: 4px;
                    background: #d9e1ea;
                    border-radius: 999px;
                }

                .calon-siswa-form-step-progress {
                    position: absolute;
                    left: 1.25rem;
                    top: 1.25rem;
                    z-index: 1;
                    height: 4px;
                    background: #2f8f46;
                    border-radius: 999px;
                    transition: width .2s ease;
                }

                .calon-siswa-form-step {
                    position: absolute;
                    top: 0;
                    z-index: 1;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: .5rem;
                    width: 8rem;
                    text-align: center;
                    transform: translateX(-50%);
                }

                .calon-siswa-form-step.is-first {
                    left: 1.25rem;
                    align-items: center;
                    text-align: center;
                    transform: translateX(-50%);
                }

                .calon-siswa-form-step.is-last {
                    right: 1.25rem;
                    align-items: center;
                    text-align: center;
                    transform: translateX(50%);
                }

                .calon-siswa-form-step-circle {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    width: 2.25rem;
                    height: 2.25rem;
                    border-radius: 999px;
                    border: 2px solid #adb8c4;
                    background: #fff;
                    color: #6b7280;
                    font-weight: 700;
                }

                .calon-siswa-form-step.is-active .calon-siswa-form-step-circle {
                    border-color: var(--brand-primary-500);
                    background: var(--brand-primary-500);
                    color: #fff;
                }

                .calon-siswa-form-step.is-done .calon-siswa-form-step-circle {
                    border-color: #2f8f46;
                    background: #2f8f46;
                    color: #fff;
                }

                .calon-siswa-form-step-label {
                    color: #6b7280;
                    font-size: .8rem;
                    font-weight: 700;
                    line-height: 1.25;
                }

                .calon-siswa-form-step.is-active .calon-siswa-form-step-label {
                    color: var(--brand-primary-500);
                }

                .calon-siswa-form-step.is-done .calon-siswa-form-step-label {
                    color: #2f8f46;
                }

                @media (max-width: 575.98px) {
                    .calon-siswa-form-step-card,
                    .calon-siswa-form-content-card {
                        padding: 1rem;
                    }

                    .calon-siswa-form-steps {
                        min-height: auto;
                        display: flex;
                        flex-direction: column;
                        gap: .875rem;
                    }

                    .calon-siswa-form-steps::before,
                    .calon-siswa-form-step-progress {
                        display: none;
                    }

                    .calon-siswa-form-step,
                    .calon-siswa-form-step.is-first,
                    .calon-siswa-form-step.is-last {
                        position: static;
                        width: auto;
                        transform: none;
                        flex-direction: row;
                        align-items: center;
                        text-align: left;
                    }
                }
            `}</style>
            <h5 className="fw-bold mb-3">Progress Pengisian Formulir</h5>
            <div className="calon-siswa-form-steps">
                <span
                    className="calon-siswa-form-step-progress"
                    style={{ width: `calc((100% - 2.5rem) * ${progressValue})` }}
                />
                {PENDAFTARAN_STEPS.map((label, index) => {
                    const first = index === 0;
                    const last = index === PENDAFTARAN_STEPS.length - 1;
                    const done = completed || index < step;
                    const active = !completed && index === step;
                    const position = index / (PENDAFTARAN_STEPS.length - 1);

                    return (
                        <div
                            key={label}
                            className={`calon-siswa-form-step ${active ? "is-active" : ""} ${done ? "is-done" : ""} ${first ? "is-first" : ""} ${last ? "is-last" : ""}`}
                            style={first || last ? undefined : { left: `calc(1.25rem + (100% - 2.5rem) * ${position})` }}
                        >
                            <span className="calon-siswa-form-step-circle">
                                {done ? <i className="bi bi-check" /> : index + 1}
                            </span>
                            <span className="calon-siswa-form-step-label">{label}</span>
                        </div>
                    );
                })}
            </div>
        </div>
    </div>
    );
};

export default PendaftaranStepper;
