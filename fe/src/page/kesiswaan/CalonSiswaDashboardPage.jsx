import { useCallback, useEffect, useState } from "react";
import { getCalonSiswaPendaftaran } from "../../api/kesiswaan/calon-siswa-auth-api.js";
import { useAlert } from "../../hooks/useAlert.js";

const steps = ["Pembayaran", "Formulir", "Unggah Dokumen", "Wawancara", "Pengumuman"];

const latestPendaftaran = (profile) => {
    if (!Array.isArray(profile?.pendaftarans) || profile.pendaftarans.length === 0) {
        return null;
    }

    return [...profile.pendaftarans].sort(
        (left, right) => Number(right.id_pendaftaran || 0) - Number(left.id_pendaftaran || 0),
    )[0];
};

const documents = (pendaftaran) => (
    Array.isArray(pendaftaran?.dokumen_calon_siswas) ? pendaftaran.dokumen_calon_siswas : []
);

const documentStatus = (pendaftaran) => {
    const formStatus = String(pendaftaran?.status_pendaf || "").toUpperCase();
    if (formStatus !== "TERKIRIM" && !isFinalStatus(formStatus)) return "BELUM_UPLOAD";

    const rows = documents(pendaftaran);
    if (!rows.length) return "BELUM_UPLOAD";
    const statuses = rows.map((item) => String(item.status_verif_dokumen || "").toUpperCase());
    if (statuses.every((value) => value === "TERVERIFIKASI")) return "TERVERIFIKASI";
    if (statuses.some((value) => !value || value === "MENUNGGU_VERIFIKASI" || value === "MENUNGGU VERIFIKASI")) return "MENUNGGU_VERIFIKASI";
    if (statuses.some((value) => value === "DITOLAK")) return "DITOLAK";
    return "MENUNGGU_VERIFIKASI";
};

const isFinalStatus = (status) => ["DITERIMA", "TIDAK_DITERIMA"].includes(status);

const getPaymentStatusLabel = (status) => {
    if (status === "TERVERIFIKASI") return "Terverifikasi";
    if (status === "MENUNGGU_VERIFIKASI") return "Menunggu verifikasi";
    if (status === "DITOLAK") return "Ditolak";
    return "Belum unggah";
};

const getFormStatusLabel = (status) => {
    if (status === "TERKIRIM") return "Sudah dikirim";
    if (status === "DRAFT") return "Belum dikirim";
    if (status === "DITERIMA") return "Diterima";
    if (status === "TIDAK_DITERIMA") return "Tidak diterima";
    return status || "Belum diisi";
};

const getDocumentStatusLabel = (status) => {
    if (status === "TERVERIFIKASI") return "Terverifikasi";
    if (status === "DITOLAK") return "Ditolak";
    if (status === "MENUNGGU_VERIFIKASI") return "Menunggu verifikasi";
    return "Belum unggah";
};

const getJalurName = (pendaftaran) => pendaftaran?.jalur_pendaftaran?.nama_jalur || "-";

const getStatusTextClass = (status, type) => {
    const normalized = String(status || "").toUpperCase();
    if (type === "payment") {
        if (normalized === "TERVERIFIKASI") return "text-success";
        if (normalized === "DITOLAK") return "text-danger";
        if (normalized === "MENUNGGU_VERIFIKASI" || normalized === "MENUNGGU VERIFIKASI") return "text-warning";
        return "text-dark";
    }

    if (type === "form") {
        if (normalized === "TERKIRIM") return "text-primary";
        if (normalized === "DITERIMA") return "text-success";
        if (normalized === "TIDAK_DITERIMA") return "text-danger";
        return "text-dark";
    }

    if (type === "document") {
        if (normalized === "TERVERIFIKASI") return "text-success";
        if (normalized === "DITOLAK") return "text-danger";
        if (normalized === "MENUNGGU_VERIFIKASI" || normalized === "MENUNGGU VERIFIKASI") return "text-warning";
        return "text-dark";
    }

    return "text-dark";
};

const getInstruction = (pendaftaran, docStatus) => {
    if (!pendaftaran) return "Unggah bukti pembayaran terlebih dahulu untuk memulai proses pendaftaran.";
    if (pendaftaran.status_pendaf === "DITERIMA") return "Anda dinyatakan diterima. Silakan tunggu informasi lanjutan dari sekolah.";
    if (pendaftaran.status_pendaf === "TIDAK_DITERIMA") return "Anda belum dinyatakan diterima pada proses pendaftaran ini.";
    if (pendaftaran.status_verif_bayar === "DITOLAK") return "Bukti pembayaran ditolak. Unggah ulang bukti pembayaran yang benar.";
    if (pendaftaran.status_verif_bayar !== "TERVERIFIKASI") return "Tunggu pembayaran diverifikasi sebelum mengirim formulir pendaftaran.";
    if (pendaftaran.status_pendaf !== "TERKIRIM") return "Pembayaran sudah terverifikasi. Lengkapi formulir dan unggah dokumen pendaftaran.";
    if (docStatus === "DITOLAK") return "Ada dokumen yang ditolak. Perbaiki dokumen melalui menu Pendaftaran.";
    if (docStatus !== "TERVERIFIKASI") return "Dokumen sedang menunggu verifikasi Tim PPDB.";
    if (!pendaftaran.status_wawancara_selesai) return "Dokumen sudah terverifikasi. Pantau jadwal wawancara Anda.";
    return "Wawancara sudah selesai. Silakan tunggu pengumuman hasil akhir.";
};

const activeStep = (pendaftaran, docStatus) => {
    if (!pendaftaran || pendaftaran.status_verif_bayar !== "TERVERIFIKASI") return 0;
    if (pendaftaran.status_pendaf !== "TERKIRIM" && !isFinalStatus(pendaftaran.status_pendaf)) return 1;
    if (docStatus !== "TERVERIFIKASI") return 2;
    if (!pendaftaran.status_wawancara_selesai) return 3;
    return 4;
};

const StatusSummaryCard = ({ label, value, valueClassName = "text-dark" }) => (
    <div className="calon-siswa-status-card">
        <div className="small fw-semibold text-muted mb-2">{label}</div>
        <div className={`fw-bold text-break calon-siswa-status-value ${valueClassName}`}>{value || "-"}</div>
    </div>
);

const getSelectionSummary = (status, candidateName) => {
    const safeName = candidateName || "calon siswa";

    if (status === "DITERIMA") {
        return {
            title: "ANDA DINYATAKAN DITERIMA",
            description: `Selamat, ${safeName}. Anda dinyatakan diterima pada proses seleksi PPDB SMK BOPKRI 2 Yogyakarta. Silakan menunggu informasi lanjutan dari sekolah terkait tahapan berikutnya.`,
            className: "is-accepted",
        };
    }

    return {
        title: "ANDA DINYATAKAN TIDAK DITERIMA",
        description: `${safeName}, berdasarkan hasil seleksi PPDB, Anda belum dinyatakan diterima pada proses kali ini. Terima kasih telah mengikuti seluruh tahapan pendaftaran di SMK BOPKRI 2 Yogyakarta.`,
        className: "is-rejected",
    };
};

const SelectionSummaryCard = ({ candidateName, registrationStatus }) => {
    const summary = getSelectionSummary(registrationStatus, candidateName);

    return (
        <div className="card shadow-sm border-0" style={{ borderRadius: 8 }}>
            <div className="card-body">
                <div className={`calon-siswa-selection-summary ${summary.className}`}>
                    <div className="small fw-semibold text-uppercase calon-siswa-selection-eyebrow">Hasil Seleksi PPDB</div>
                    <h4 className="fw-bold mt-2 mb-2 calon-siswa-selection-title">{summary.title}</h4>
                    <p className="mb-0 calon-siswa-selection-description">{summary.description}</p>
                </div>
            </div>
        </div>
    );
};

const Stepper = ({ current, complete = false }) => {
    const trackProgress = Math.min(Math.max(current, 0), steps.length - 1) / (steps.length - 1);

    return (
    <div className="card shadow-sm border-0" style={{ borderRadius: 8 }}>
        <div className="card-body">
            <div className="d-flex align-items-center justify-content-between gap-3 mb-4">
                <h5 className="fw-bold mb-0">Progres Pendaftaran</h5>
                <span className="badge rounded-pill bg-primary-subtle text-primary px-3 py-2">
                    Langkah {current + 1} dari {steps.length}
                </span>
            </div>
            <div className="calon-siswa-stepper" style={{ "--progress-width": `calc((100% - 2.5rem) * ${trackProgress})` }}>
                {steps.map((step, index) => {
                    const done = index < current || (complete && index === current);
                    const active = index === current && !done;
                    const first = index === 0;
                    const last = index === steps.length - 1;
                    const position = index / (steps.length - 1);
                    return (
                        <div
                            key={step}
                            className={`calon-siswa-step ${active ? "is-active" : ""} ${done ? "is-done" : ""} ${first ? "is-first" : ""} ${last ? "is-last" : ""}`}
                            style={first || last ? undefined : { left: `calc(1.25rem + (100% - 2.5rem) * ${position})` }}
                        >
                            <span className="calon-siswa-step-circle">
                                {done ? <i className="bi bi-check" /> : index + 1}
                            </span>
                            <span className="calon-siswa-step-label">{step}</span>
                        </div>
                    );
                })}
            </div>
        </div>
    </div>
    );
};

const CalonSiswaDashboardPage = () => {
    const alert = useAlert();
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const pendaftaranResponse = await getCalonSiswaPendaftaran();
            setProfile(pendaftaranResponse.data);
        } catch (error) {
            alert.error(error.message || "Dashboard calon siswa gagal dimuat.");
        } finally {
            setLoading(false);
        }
    }, [alert]);

    useEffect(() => { load(); }, [load]);

    const latest = latestPendaftaran(profile);
    const docStatus = documentStatus(latest);
    const step = activeStep(latest, docStatus);
    const finalPublished = latest?.status_pengumuman_dipublikasikan && isFinalStatus(latest?.status_pendaf);

    return (
        <div className="d-flex flex-column gap-3">
            <style>
                {`
                    .calon-siswa-dashboard-metrics {
                        display: grid;
                        grid-template-columns: repeat(5, minmax(0, 1fr));
                        gap: .75rem;
                    }

                    .calon-siswa-status-card {
                        min-height: 72px;
                        border: 1px solid var(--border-subtle, #e5e7eb);
                        border-radius: 8px;
                        background: #fff;
                        padding: .75rem 1rem;
                    }

                    .calon-siswa-status-value {
                        line-height: 1.25;
                    }

                    .calon-siswa-selection-summary {
                        border-radius: 8px;
                        border: 1px solid transparent;
                        padding: 1.5rem;
                    }

                    .calon-siswa-selection-summary.is-accepted {
                        border-color: rgba(25, 135, 84, .2);
                        background: linear-gradient(135deg, #1d4f91 0%, #2563a6 45%, #2f8f83 100%);
                    }

                    .calon-siswa-selection-summary.is-rejected {
                        border-color: rgba(220, 53, 69, .2);
                        background: linear-gradient(135deg, #a61b1b 0%, #dc2626 45%, #ef4444 100%);
                    }

                    .calon-siswa-selection-eyebrow {
                        color: rgba(255, 255, 255, .8);
                        letter-spacing: .08em;
                    }

                    .calon-siswa-selection-title {
                        color: #fff;
                        line-height: 1.3;
                    }

                    .calon-siswa-selection-description {
                        color: rgba(255, 255, 255, .9);
                        line-height: 1.65;
                    }

                    .calon-siswa-stepper {
                        position: relative;
                        min-height: 82px;
                    }

                    .calon-siswa-stepper::before {
                        content: "";
                        position: absolute;
                        left: 1.25rem;
                        right: 1.25rem;
                        top: 1.25rem;
                        height: 4px;
                        background: #d9e1ea;
                        border-radius: 999px;
                    }

                    .calon-siswa-stepper::after {
                        content: "";
                        position: absolute;
                        left: 1.25rem;
                        top: 1.25rem;
                        width: var(--progress-width, 0);
                        height: 4px;
                        background: var(--text-positive, #198754);
                        border-radius: 999px;
                        transition: width .2s ease;
                    }

                    .calon-siswa-step {
                        position: absolute;
                        top: 0;
                        z-index: 1;
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        gap: .55rem;
                        text-align: center;
                        width: 8rem;
                        transform: translateX(-50%);
                    }

                    .calon-siswa-step.is-first {
                        left: 1.25rem;
                        align-items: center;
                        text-align: center;
                        transform: translateX(-50%);
                    }

                    .calon-siswa-step.is-last {
                        right: 1.25rem;
                        align-items: center;
                        text-align: center;
                        transform: translateX(50%);
                    }

                    .calon-siswa-step-circle {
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

                    .calon-siswa-step.is-active .calon-siswa-step-circle,
                    .calon-siswa-step.is-active .calon-siswa-step-circle {
                        border-color: var(--brand-primary-500);
                        background: var(--brand-primary-500);
                        color: #fff;
                    }

                    .calon-siswa-step.is-done .calon-siswa-step-circle {
                        border-color: var(--text-positive, #198754);
                        background: var(--text-positive, #198754);
                        color: #fff;
                    }

                    .calon-siswa-step-label {
                        color: #6b7280;
                        font-size: .8rem;
                        font-weight: 700;
                        line-height: 1.25;
                    }

                    .calon-siswa-step.is-active .calon-siswa-step-label,
                    .calon-siswa-step.is-active .calon-siswa-step-label {
                        color: var(--brand-primary-500);
                    }

                    .calon-siswa-step.is-done .calon-siswa-step-label {
                        color: var(--text-positive, #198754);
                    }

                    .calon-siswa-guide-list {
                        counter-reset: calon-siswa-guide-step;
                        list-style: none;
                        margin: 0;
                        padding: 0;
                    }

                    .calon-siswa-guide-list li {
                        counter-increment: calon-siswa-guide-step;
                        display: grid;
                        grid-template-columns: 1.4rem minmax(0, 1fr);
                        gap: .35rem;
                        margin-bottom: .45rem;
                    }

                    .calon-siswa-guide-list li:last-child {
                        margin-bottom: 0;
                    }

                    .calon-siswa-guide-list li::before {
                        content: counter(calon-siswa-guide-step) ".";
                        font-weight: 700;
                        color: #6b7280;
                    }

                    .calon-siswa-guide-columns {
                        display: grid;
                        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
                        gap: 2rem;
                    }

                    @media (max-width: 1199.98px) {
                        .calon-siswa-dashboard-metrics {
                            grid-template-columns: repeat(2, minmax(0, 1fr));
                        }
                    }

                    @media (max-width: 575.98px) {
                        .calon-siswa-dashboard-metrics {
                            grid-template-columns: 1fr;
                        }

                        .calon-siswa-stepper {
                            min-height: auto;
                            display: flex;
                            flex-direction: column;
                            gap: .875rem;
                        }

                        .calon-siswa-stepper::before {
                            display: none;
                        }

                        .calon-siswa-stepper::after {
                            display: none;
                        }

                        .calon-siswa-step,
                        .calon-siswa-step.is-first,
                        .calon-siswa-step.is-last {
                            position: static;
                            width: auto;
                            transform: none;
                            flex-direction: row;
                            align-items: center;
                            text-align: left;
                        }

                        .calon-siswa-guide-columns {
                            grid-template-columns: 1fr;
                        }
                    }
                `}
            </style>

            {finalPublished ? (
                <SelectionSummaryCard candidateName={profile?.nama_calon} registrationStatus={latest.status_pendaf} />
            ) : (
                <div className="card shadow-sm border-0" style={{ borderRadius: 8 }}>
                    <div className="card-body">
                        <h4 className="fw-bold mb-2">
                            Selamat datang{profile?.nama_calon ? `, ${profile.nama_calon}` : ""}
                        </h4>
                        <p className="text-muted mb-3">
                            Lengkapi proses pendaftaran dari pembayaran sampai pengiriman formulir. Nomor pendaftaran akan tampil setelah pembayaran terverifikasi dan formulir dikirim.
                        </p>
                        <div className="calon-siswa-dashboard-metrics">
                            <StatusSummaryCard label="No. Pendaftaran" value={loading ? "..." : latest?.no_pendaftaran || "-"} />
                            <StatusSummaryCard
                                label="Status Pembayaran"
                                value={loading ? "..." : getPaymentStatusLabel(latest?.status_verif_bayar)}
                                valueClassName={loading ? "text-muted" : getStatusTextClass(latest?.status_verif_bayar, "payment")}
                            />
                            <StatusSummaryCard
                                label="Status Formulir"
                                value={loading ? "..." : getFormStatusLabel(latest?.status_pendaf)}
                                valueClassName={loading ? "text-muted" : getStatusTextClass(latest?.status_pendaf, "form")}
                            />
                            <StatusSummaryCard
                                label="Status Dokumen"
                                value={loading ? "..." : getDocumentStatusLabel(docStatus)}
                                valueClassName={loading ? "text-muted" : getStatusTextClass(docStatus, "document")}
                            />
                            <StatusSummaryCard label="Jalur Pendaftaran" value={loading ? "..." : getJalurName(latest)} />
                        </div>
                    </div>
                </div>
            )}

            <Stepper current={step} complete={finalPublished} />

            <div className="card shadow-sm border-0" style={{ borderRadius: 8 }}>
                <div className="card-body">
                    <h5 className="fw-bold mb-2">Panduan Pendaftaran</h5>
                    <p className="text-muted mb-3">
                        Ikuti alur pendaftaran sesuai urutan yang berlaku. Semua hasil verifikasi, jadwal wawancara, dan pengumuman akhir akan tampil pada dashboard ini setelah diperbarui oleh Tim PPDB.
                    </p>
                    {!finalPublished && (
                        <div className="border rounded p-3 bg-primary-subtle mb-3">
                            <div className="fw-semibold text-primary mb-1">Yang perlu dilakukan sekarang</div>
                            <p className="text-muted mb-0">{getInstruction(latest, docStatus)}</p>
                        </div>
                    )}
                    <div className="calon-siswa-guide-columns">
                        <div>
                            <h6 className="fw-bold">Tata cara pendaftaran</h6>
                            <ol className="text-muted small calon-siswa-guide-list">
                                <li>Unggah bukti pembayaran melalui menu Pembayaran.</li>
                                <li>Tunggu pembayaran diverifikasi oleh Tim PPDB.</li>
                                <li>Lengkapi formulir pendaftaran dan unggah dokumen pendukung melalui menu Pendaftaran.</li>
                                <li>Kirim formulir setelah seluruh data dan dokumen sudah benar.</li>
                                <li>Tunggu verifikasi dokumen oleh Tim PPDB.</li>
                                <li>Jika dijadwalkan, ikuti wawancara sesuai informasi pada menu Jadwal Wawancara.</li>
                                <li>Pantau dashboard ini untuk melihat pengumuman hasil akhir seleksi.</li>
                            </ol>
                        </div>
                        <div>
                            <h6 className="fw-bold">Arti status</h6>
                            <div className="text-muted small d-flex flex-column gap-2">
                                <p className="mb-0">
                                    <span className="fw-semibold text-warning">Menunggu verifikasi:</span> data sudah dikirim dan sedang diperiksa.
                                </p>
                                <p className="mb-0">
                                    <span className="fw-semibold text-success">Terverifikasi:</span> data sudah disetujui oleh Tim PPDB.
                                </p>
                                <p className="mb-0">
                                    <span className="fw-semibold text-danger">Ditolak:</span> data perlu diperbaiki atau file perlu diunggah ulang.
                                </p>
                                <p className="mb-0">
                                    <span className="fw-semibold">Sudah dikirim:</span> formulir sudah masuk ke proses seleksi dan tidak bisa diedit, kecuali ada bagian yang perlu diperbaiki.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CalonSiswaDashboardPage;
