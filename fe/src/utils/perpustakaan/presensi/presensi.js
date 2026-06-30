const toDate = (value) => {
    if (!value) return null;
    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : value;
    }

    const rawValue = String(value).trim();
    const indonesiaMatch = rawValue.match(
        /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,\s*(\d{1,2})[.:](\d{1,2})(?::(\d{1,2}))?)?$/,
    );

    if (indonesiaMatch) {
        const [, day, month, year, hour = "0", minute = "0", second = "0"] = indonesiaMatch;
        const date = new Date(
            Number(year),
            Number(month) - 1,
            Number(day),
            Number(hour),
            Number(minute),
            Number(second),
        );

        return Number.isNaN(date.getTime()) ? null : date;
    }

    const normalizedValue = rawValue
        .replace(" ", "T")
        .replace(
            /T(\d{1,2})\.(\d{1,2})(?::(\d{1,2}))?$/,
            (_match, hour, minute, second = "00") => `T${hour}:${minute}:${second}`,
        );
    const date = new Date(normalizedValue);
    return Number.isNaN(date.getTime()) ? null : date;
};

export const formatVisitDate = (value) => {
    const date = toDate(value);
    return date
        ? new Intl.DateTimeFormat("id-ID", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Asia/Jakarta",
        }).format(date)
        : "-";
};

export const formatVisitTime = (value) => {
    const date = toDate(value);
    return date
        ? new Intl.DateTimeFormat("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Asia/Jakarta",
        }).format(date)
        : "-";
};

export const hasExceededVisitCutoff = (value) => {
    const start = toDate(value);
    if (!start) return false;
    const cutoff = new Date(start);
    cutoff.setHours(23, 59, 59, 999);
    return new Date() > cutoff;
};

export const calculateVisitDuration = (startValue, endValue) => {
    const start = toDate(startValue);
    const end = toDate(endValue);
    if (!start || !end) return "-";

    const minutes = Math.max(0, Math.floor((end - start) / 60000));
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return hours > 0
        ? `${hours} jam ${remainingMinutes} menit`
        : `${remainingMinutes} menit`;
};

export const getVisitStatus = (row) => {
    if (row?.END_KUNJUNGAN) return "Selesai";
    if (hasExceededVisitCutoff(row?.START_KUNJUNGAN)) return "Lupa presensi keluar";
    return "Sedang Berkunjung";
};

export const getVisitStatusBadgeClass = (status) => {
    if (status === "Selesai") return "inline-flex rounded-md bg-[#2F855A] px-3 py-1 text-[12px] font-medium text-white";
    if (status === "Lupa presensi keluar") return "inline-flex rounded-md bg-[#C2410C] px-3 py-1 text-[12px] font-medium text-white";
    return "inline-flex rounded-md bg-[#356AA8] px-3 py-1 text-[12px] font-medium text-white";
};
