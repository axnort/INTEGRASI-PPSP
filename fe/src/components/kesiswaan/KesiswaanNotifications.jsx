import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { getNotifikasiPembayaran } from "../../api/kesiswaan/ppdb-api.js";
import { getNotifikasiRekomendasiPulang } from "../../api/kesiswaan/rekomendasi-pulang-api.js";

const REKOMENDASI_PULANG_READ_STORAGE_KEY = "kesiswaan_rekomendasi_pulang_read";
const POLLING_INTERVAL_MS = 10000;
const PPDB_PAYMENT_NOTIFICATIONS_REFRESH_EVENT = "kesiswaan:ppdb-payment-notifications-refresh";
let notificationAudioContext = null;

const getNotificationAudioContext = () => {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;

    if (!AudioContextConstructor) return null;

    if (!notificationAudioContext || notificationAudioContext.state === "closed") {
        notificationAudioContext = new AudioContextConstructor();
    }

    return notificationAudioContext;
};

const playNotificationSound = () => {
    try {
        const audioContext = getNotificationAudioContext();

        if (!audioContext) return;

        if (audioContext.state === "suspended") {
            audioContext.resume().then(playNotificationSound).catch(() => {});
            return;
        }

        const now = audioContext.currentTime + 0.02;
        const compressor = audioContext.createDynamicsCompressor();
        const masterGain = audioContext.createGain();

        compressor.threshold.setValueAtTime(-16, now);
        compressor.knee.setValueAtTime(14, now);
        compressor.ratio.setValueAtTime(5, now);
        compressor.attack.setValueAtTime(0.004, now);
        compressor.release.setValueAtTime(0.2, now);

        masterGain.gain.setValueAtTime(0.5, now);
        masterGain.connect(compressor);
        compressor.connect(audioContext.destination);

        [
            { frequency: 1046.5, startOffset: 0, duration: 0.14, gain: 0.48 },
            { frequency: 1318.51, startOffset: 0.16, duration: 0.18, gain: 0.44 },
        ].forEach(({ frequency, startOffset, duration, gain }) => {
            const toneGain = audioContext.createGain();
            const oscillator = audioContext.createOscillator();
            const brightGain = audioContext.createGain();
            const brightOscillator = audioContext.createOscillator();
            const startTime = now + startOffset;
            const endTime = startTime + duration;

            toneGain.gain.setValueAtTime(0.0001, startTime);
            toneGain.gain.exponentialRampToValueAtTime(gain, startTime + 0.008);
            toneGain.gain.exponentialRampToValueAtTime(0.0001, endTime);
            toneGain.connect(masterGain);

            brightGain.gain.setValueAtTime(0.0001, startTime);
            brightGain.gain.exponentialRampToValueAtTime(gain * 0.12, startTime + 0.006);
            brightGain.gain.exponentialRampToValueAtTime(0.0001, endTime);
            brightGain.connect(masterGain);

            oscillator.type = "sine";
            oscillator.frequency.setValueAtTime(frequency, startTime);
            oscillator.connect(toneGain);
            oscillator.start(startTime);
            oscillator.stop(endTime + 0.02);

            brightOscillator.type = "sine";
            brightOscillator.frequency.setValueAtTime(frequency * 2, startTime);
            brightOscillator.connect(brightGain);
            brightOscillator.start(startTime);
            brightOscillator.stop(endTime + 0.02);
        });

        window.setTimeout(() => {
            masterGain.disconnect();
            compressor.disconnect();
        }, 900);
    } catch {
        // Browser dapat memblokir audio sampai pengguna berinteraksi dengan halaman.
    }
};

const readRekomendasiPulangReadState = () => {
    try {
        return JSON.parse(localStorage.getItem(REKOMENDASI_PULANG_READ_STORAGE_KEY) || "{}");
    } catch {
        return {};
    }
};

const writeRekomendasiPulangReadState = (nextState) => {
    localStorage.setItem(REKOMENDASI_PULANG_READ_STORAGE_KEY, JSON.stringify(nextState));
};

const shouldShowRekomendasiPulangNotification = (item, readItem) => {
    if (!readItem) return true;

    return Number(item.latestPelanggaranId || 0) !== Number(readItem.latestPelanggaranId || 0)
        || Number(item.totalKeterlambatan || 0) > Number(readItem.totalKeterlambatan || 0);
};

const NotificationDropdown = ({
    ariaLabel,
    badgeCount,
    title,
    loading,
    items,
    emptyMessage,
    iconClass,
    iconContainerClass,
    actionLabel,
    onItemClick,
    onViewAll,
    footerActions = [],
}) => (
    <li className="nav-item dropdown me-2 kesiswaan-notification-dropdown">
        <style>{`
            .kesiswaan-notification-menu {
                width: min(360px, calc(100vw - 2rem));
                max-width: calc(100vw - 2rem);
            }

            .kesiswaan-notification-list {
                max-height: min(320px, calc(100vh - 12rem));
                overflow-x: hidden;
                overflow-y: auto;
            }

            .kesiswaan-notification-title,
            .kesiswaan-notification-meta {
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }

            @media (max-width: 575.98px) {
                .kesiswaan-notification-dropdown {
                    position: static;
                }

                .kesiswaan-notification-menu {
                    position: fixed !important;
                    top: 58px !important;
                    left: 1rem !important;
                    right: 1rem !important;
                    width: auto !important;
                    max-width: none;
                    transform: none !important;
                    border-radius: 8px;
                }

                .kesiswaan-notification-list {
                    max-height: calc(100vh - 12rem);
                }

                .kesiswaan-notification-title,
                .kesiswaan-notification-meta {
                    white-space: normal;
                    overflow-wrap: anywhere;
                }
            }
        `}</style>
        <a
            href="#"
            className="nav-link text-dark position-relative no-outline"
            data-bs-toggle="dropdown"
            aria-label={ariaLabel}
            onClick={(event) => event.preventDefault()}
        >
            <i className="bi bi-bell fs-5"></i>
            {badgeCount > 0 && (
                <span
                    className="position-absolute badge rounded-pill bg-danger"
                    style={{ top: 5, right: 2, fontSize: "0.65rem" }}
                >
                    {badgeCount > 99 ? "99+" : badgeCount}
                </span>
            )}
        </a>
        <div
            className="dropdown-menu dropdown-menu-lg dropdown-menu-end shadow-sm border-0 p-0 overflow-hidden kesiswaan-notification-menu"
        >
            <div className="dropdown-header text-start fw-semibold py-2 border-bottom">
                {title}
            </div>
            <div className="kesiswaan-notification-list">
                {loading && items.length === 0 ? (
                    <div className="dropdown-item-text text-center text-muted py-3">
                        Memuat notifikasi...
                    </div>
                ) : items.length === 0 ? (
                    <div className="dropdown-item-text text-center text-muted py-3">
                        {emptyMessage}
                    </div>
                ) : (
                    items.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            className="dropdown-item text-start py-2 border-bottom"
                            style={{ whiteSpace: "normal" }}
                            onClick={() => onItemClick(item)}
                        >
                            <div className="d-flex gap-2 align-items-start">
                                <span
                                    className={`d-inline-flex align-items-center justify-content-center rounded-circle flex-shrink-0 ${item.iconContainerClass || iconContainerClass}`}
                                    style={{ width: 32, height: 32 }}
                                >
                                    <i className={item.iconClass || iconClass}></i>
                                </span>
                                <span style={{ minWidth: 0 }}>
                                    <span className="d-block fw-semibold text-dark kesiswaan-notification-title">{item.title}</span>
                                    <span className="d-block small text-muted" style={{ overflowWrap: "anywhere" }}>
                                        {item.description}
                                    </span>
                                    <span className="d-block small text-muted kesiswaan-notification-meta">{item.meta}</span>
                                </span>
                            </div>
                        </button>
                    ))
                )}
            </div>
            {footerActions.length > 0 ? (
                <div className="border-top">
                    {footerActions.map((action) => (
                        <button
                            key={action.label}
                            type="button"
                            className="dropdown-item text-center fw-semibold text-primary py-2"
                            onClick={action.onClick}
                        >
                            {action.label}
                        </button>
                    ))}
                </div>
            ) : (
                <button
                    type="button"
                    className="dropdown-item text-center fw-semibold text-primary py-2"
                    onClick={onViewAll}
                >
                    {actionLabel}
                </button>
            )}
        </div>
    </li>
);

export default function KesiswaanNotifications({ menuNames = [] }) {
    const navigate = useNavigate();
    const knownPpdbPaymentIdsRef = useRef(new Set());
    const hasLoadedPpdbPaymentNotificationsRef = useRef(false);
    const knownRekomendasiPulangRef = useRef(new Map());
    const hasLoadedRekomendasiPulangNotificationsRef = useRef(false);
    const [rekomendasiPulangNotifications, setRekomendasiPulangNotifications] = useState([]);
    const [isRekomendasiPulangLoading, setIsRekomendasiPulangLoading] = useState(false);
    const [ppdbPaymentNotifications, setPpdbPaymentNotifications] = useState([]);
    const [ppdbPaymentNotificationCount, setPpdbPaymentNotificationCount] = useState(0);
    const [isPpdbPaymentLoading, setIsPpdbPaymentLoading] = useState(false);

    const canReadRekomendasiPulang = menuNames.includes("notifikasi_rekomendasi_pulang_read");
    const canReadPpdbPayment = menuNames.includes("notifikasi_pembayaran_read");

    useEffect(() => {
        const unlockNotificationSound = () => {
            const audioContext = getNotificationAudioContext();

            if (audioContext?.state === "suspended") {
                audioContext.resume().catch(() => {});
            }
        };

        window.addEventListener("pointerdown", unlockNotificationSound, { once: true });
        window.addEventListener("keydown", unlockNotificationSound, { once: true });

        return () => {
            window.removeEventListener("pointerdown", unlockNotificationSound);
            window.removeEventListener("keydown", unlockNotificationSound);
        };
    }, []);

    const loadRekomendasiPulangNotifications = useCallback(async () => {
        setIsRekomendasiPulangLoading(true);

        try {
            const response = await getNotifikasiRekomendasiPulang();
            const readState = readRekomendasiPulangReadState();
            const items = (response.data?.data || []).map((item) => {
                const kelasLabel = item.kode_kelas ? `Kelas ${item.kode_kelas}` : "Kelas belum tersedia";

                return {
                    id: item.id,
                    latestPelanggaranId: Number(item.latest_pelanggaran_id || 0),
                    totalKeterlambatan: Number(item.total_keterlambatan || 0),
                    title: item.nama_siswa || "Siswa",
                    description: `Rekomendasi pulang karena keterlambatan ${item.total_keterlambatan || 0}x.`,
                    meta: `${item.nisn || "-"} - ${kelasLabel}`,
                };
            }).filter((item) => shouldShowRekomendasiPulangNotification(item, readState[String(item.id)]));

            if (hasLoadedRekomendasiPulangNotificationsRef.current) {
                const newItems = items.filter((item) => {
                    const knownItem = knownRekomendasiPulangRef.current.get(item.id);

                    return knownItem === undefined
                        || Number(item.latestPelanggaranId || 0) !== Number(knownItem.latestPelanggaranId || 0)
                        || Number(item.totalKeterlambatan || 0) > Number(knownItem.totalKeterlambatan || 0);
                });

                if (newItems.length > 0) {
                    playNotificationSound();
                }
            } else {
                hasLoadedRekomendasiPulangNotificationsRef.current = true;
            }

            knownRekomendasiPulangRef.current = new Map(
                items.map((item) => [
                    item.id,
                    {
                        latestPelanggaranId: item.latestPelanggaranId,
                        totalKeterlambatan: item.totalKeterlambatan,
                    },
                ]),
            );

            setRekomendasiPulangNotifications(items);
        } catch {
            setRekomendasiPulangNotifications([]);
        } finally {
            setIsRekomendasiPulangLoading(false);
        }
    }, []);

    const loadPpdbPaymentNotifications = useCallback(async () => {
        setIsPpdbPaymentLoading(true);

        try {
            const response = await getNotifikasiPembayaran();
            const items = (response.data?.data || []).map((item) => ({
                id: item.id,
                title: item.nama_calon || "Calon Siswa",
                description: "Mengunggah bukti pembayaran dan menunggu verifikasi.",
                meta: item.email || "Email tidak tersedia",
            }));
            const nextIds = new Set(items.map((item) => item.id).filter(Boolean));

            if (hasLoadedPpdbPaymentNotificationsRef.current) {
                const newItems = items.filter((item) => item.id && !knownPpdbPaymentIdsRef.current.has(item.id));

                if (newItems.length > 0) {
                    playNotificationSound();
                }
            } else {
                hasLoadedPpdbPaymentNotificationsRef.current = true;
            }

            knownPpdbPaymentIdsRef.current = nextIds;
            setPpdbPaymentNotifications(items);
            setPpdbPaymentNotificationCount(Number(response.data?.count ?? items.length));
        } catch {
            setPpdbPaymentNotifications([]);
            setPpdbPaymentNotificationCount(0);
        } finally {
            setIsPpdbPaymentLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!canReadRekomendasiPulang) {
            return undefined;
        }

        const initialLoadId = window.setTimeout(loadRekomendasiPulangNotifications, 0);
        const intervalId = window.setInterval(loadRekomendasiPulangNotifications, POLLING_INTERVAL_MS);

        return () => {
            window.clearTimeout(initialLoadId);
            window.clearInterval(intervalId);
        };
    }, [canReadRekomendasiPulang, loadRekomendasiPulangNotifications]);

    useEffect(() => {
        if (!canReadPpdbPayment) {
            return undefined;
        }

        const initialLoadId = window.setTimeout(loadPpdbPaymentNotifications, 0);
        const intervalId = window.setInterval(loadPpdbPaymentNotifications, POLLING_INTERVAL_MS);
        const handlePageActive = () => {
            if (!document.hidden) loadPpdbPaymentNotifications();
        };
        const handleRefreshRequest = () => {
            loadPpdbPaymentNotifications();
        };

        document.addEventListener("visibilitychange", handlePageActive);
        window.addEventListener("focus", handlePageActive);
        window.addEventListener(PPDB_PAYMENT_NOTIFICATIONS_REFRESH_EVENT, handleRefreshRequest);

        return () => {
            window.clearTimeout(initialLoadId);
            window.clearInterval(intervalId);
            document.removeEventListener("visibilitychange", handlePageActive);
            window.removeEventListener("focus", handlePageActive);
            window.removeEventListener(PPDB_PAYMENT_NOTIFICATIONS_REFRESH_EVENT, handleRefreshRequest);
        };
    }, [canReadPpdbPayment, loadPpdbPaymentNotifications]);

    const handleRekomendasiPulangClick = (item) => {
        writeRekomendasiPulangReadState({
            ...readRekomendasiPulangReadState(),
            [String(item.id)]: {
                latestPelanggaranId: item.latestPelanggaranId,
                totalKeterlambatan: item.totalKeterlambatan,
            },
        });
        setRekomendasiPulangNotifications((items) => items.filter((currentItem) => currentItem.id !== item.id));
        navigate("/kesiswaan/rekomendasi-pulang");
    };

    const handleViewAllRekomendasiPulang = () => {
        const nextReadState = { ...readRekomendasiPulangReadState() };

        rekomendasiPulangNotifications.forEach((item) => {
            nextReadState[String(item.id)] = {
                latestPelanggaranId: item.latestPelanggaranId,
                totalKeterlambatan: item.totalKeterlambatan,
            };
        });

        writeRekomendasiPulangReadState(nextReadState);
        setRekomendasiPulangNotifications([]);
        navigate("/kesiswaan/rekomendasi-pulang");
    };

    const combinedNotifications = [
        ...ppdbPaymentNotifications.map((item) => ({
            ...item,
            notificationType: "ppdb_payment",
            iconClass: "bi bi-credit-card",
            iconContainerClass: "bg-primary-subtle text-primary",
        })),
        ...rekomendasiPulangNotifications.map((item) => ({
            ...item,
            notificationType: "rekomendasi_pulang",
            iconClass: "bi bi-exclamation-triangle",
            iconContainerClass: "bg-warning-subtle text-warning-emphasis",
        })),
    ];

    const handleCombinedNotificationClick = (item) => {
        if (item.notificationType === "ppdb_payment") {
            navigate(`/kesiswaan/verifikasi-pembayaran?status=MENUNGGU_VERIFIKASI${item?.id ? `&detail=${item.id}` : ""}`);
            return;
        }

        handleRekomendasiPulangClick(item);
    };

    const footerActions = [
        canReadPpdbPayment && {
            label: "Lihat Verifikasi Pembayaran",
            onClick: () => navigate("/kesiswaan/verifikasi-pembayaran?status=MENUNGGU_VERIFIKASI"),
        },
        canReadRekomendasiPulang && {
            label: "Lihat Rekomendasi Pulang",
            onClick: handleViewAllRekomendasiPulang,
        },
    ].filter(Boolean);

    if (!canReadPpdbPayment && !canReadRekomendasiPulang) {
        return null;
    }

    return (
        <NotificationDropdown
            ariaLabel="Notifikasi Kesiswaan"
            badgeCount={ppdbPaymentNotificationCount + rekomendasiPulangNotifications.length}
            title="Notifikasi Kesiswaan"
            loading={isPpdbPaymentLoading || isRekomendasiPulangLoading}
            items={combinedNotifications}
            emptyMessage="Belum ada notifikasi Kesiswaan."
            iconClass="bi bi-bell"
            iconContainerClass="bg-secondary-subtle text-secondary"
            actionLabel="Lihat Notifikasi"
            onItemClick={handleCombinedNotificationClick}
            onViewAll={() => {
                if (canReadPpdbPayment) {
                    navigate("/kesiswaan/verifikasi-pembayaran?status=MENUNGGU_VERIFIKASI");
                } else {
                    handleViewAllRekomendasiPulang();
                }
            }}
            footerActions={footerActions}
        />
    );
}
