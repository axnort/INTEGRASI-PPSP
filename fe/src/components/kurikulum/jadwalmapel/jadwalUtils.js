import dayjs from "dayjs";
import isoWeek from "dayjs/plugin/isoWeek";

dayjs.extend(isoWeek);

export const DAY_NAMES = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export const DEFAULT_SLOT_BOUNDARIES = [
  "07:00:00",
  "07:45:00",
  "08:30:00",
  "09:15:00",
  "10:00:00",
  "10:45:00",
  "11:30:00",
  "12:15:00",
  "13:00:00",
  "13:45:00",
  "14:30:00",
  "15:15:00",
  "16:00:00",
];
export const PIXELS_PER_MINUTE = 1.25;

export const getRowId = (row) => row?.ID_TR_JADWAL || row?.ID_JADWAL || row?.id;

export const normalizeTime = (value) => {
  if (!value) return "";
  const match = String(value).match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!match) return "";
  const [, hour, minute, second = "00"] = match;
  return `${hour.padStart(2, "0")}:${minute}:${second}`;
};

export const timeToMinutes = (value) => {
  const normalized = normalizeTime(value);
  if (!normalized) return null;
  const [hour, minute] = normalized.split(":").map(Number);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return null;
  return hour * 60 + minute;
};

export const formatMinutesToLabel = (minutes) => {
  const hour = Math.floor(minutes / 60)
    .toString()
    .padStart(2, "0");
  const minute = (minutes % 60).toString().padStart(2, "0");
  return `${hour}.${minute}`;
};

export const inferJurusan = (kelasLabel = "") => {
  const keyword = String(kelasLabel).toLowerCase();
  if (keyword.includes("hotel")) return "Perhotelan";
  if (keyword.includes("kuliner") || keyword.includes("boga")) return "Kuliner";
  if (keyword.includes("busana") || keyword.includes("fashion")) return "Tata Busana";
  return "";
};

export const normalizeKategoriValue = (value) => {
  const normalized = String(value || "").trim().toLowerCase();
  if (!normalized) return "";
  if (normalized === "umum") return "Umum";
  if (normalized === "penjurusan" || normalized === "kejuruan") return "Kejuruan";
  return String(value || "").trim();
};

export const uniqueOptions = (items = []) => {
  const seen = new Set();
  return items.filter((item) => {
    const value = String(item?.value ?? "");
    if (!value || seen.has(value)) return false;
    seen.add(value);
    return true;
  });
};

export const getWeekRangeFromDate = (dateValue) => {
  const reference = dateValue ? dayjs(dateValue) : dayjs();
  const start = reference.startOf("isoWeek");
  return {
    start: start.format("YYYY-MM-DD"),
    end: start.add(5, "day").format("YYYY-MM-DD"),
  };
};

export const getMonthGridRangeFromDate = (dateValue) => {
  const reference = dateValue ? dayjs(dateValue) : dayjs();
  const monthStart = reference.startOf("month");
  const monthEnd = reference.endOf("month");
  const gridStart = monthStart.startOf("isoWeek");
  const saturdayOffset = 5 - monthEnd.isoWeekday();
  const gridEnd = monthEnd.add(saturdayOffset >= 0 ? saturdayOffset : 0, "day");

  return {
    monthStart: monthStart.format("YYYY-MM-DD"),
    monthEnd: monthEnd.format("YYYY-MM-DD"),
    gridStart: gridStart.format("YYYY-MM-DD"),
    gridEnd: gridEnd.format("YYYY-MM-DD"),
  };
};

export const formatDateLabel = (dateValue, format = "DD MMM YYYY") => {
  if (!dateValue) return "-";
  return dayjs(dateValue).format(format);
};

export const normalizeDateValue = (dateValue) => {
  if (!dateValue) return "";
  const parsed = dayjs(dateValue);
  return parsed.isValid() ? parsed.format("YYYY-MM-DD") : "";
};

export const resolveKelasLabel = (row) => {
  return (
    row?.kelas?.KODE_KELAS ||
    row?.KELAS ||
    row?.NAMA_KELAS ||
    row?.presensi?.[0]?.siswa_kelas?.kelas?.KODE_KELAS ||
    row?.presensi?.[0]?.siswaKelas?.kelas?.KODE_KELAS ||
    row?.presensi?.[0]?.siswa_kelas?.kelas?.NAMA_KELAS ||
    row?.presensi?.[0]?.siswaKelas?.kelas?.NAMA_KELAS ||
    "-"
  );
};

export const resolveKelasValue = (row) => {
  return String(row?.ID_KELAS || row?.kelas?.ID_KELAS || "");
};

export const buildWeekDaysFromDate = (dateValue) => {
  const range = getWeekRangeFromDate(dateValue);
  const base = dayjs(range.start);
  return DAY_NAMES.map((label, index) => ({
    label,
    dateValue: base.add(index, "day").format("YYYY-MM-DD"),
  }));
};

export const buildMonthCells = (dateValue) => {
  const { gridStart, gridEnd, monthStart } = getMonthGridRangeFromDate(dateValue);
  const start = dayjs(gridStart);
  const end = dayjs(gridEnd);
  const activeMonth = dayjs(monthStart).month();
  const cells = [];

  for (let cursor = start; cursor.isBefore(end) || cursor.isSame(end, "day"); cursor = cursor.add(1, "day")) {
    if (cursor.isoWeekday() === 7) {
      continue;
    }
    cells.push({
      dateValue: cursor.format("YYYY-MM-DD"),
      label: cursor.date(),
      isCurrentMonth: cursor.month() === activeMonth,
      isToday: cursor.isSame(dayjs(), "day"),
    });
  }

  return cells;
};

const buildCluster = (items) => {
  if (!items.length) return [];

  const lanes = [];
  const positioned = [];

  items.forEach((item) => {
    const start = timeToMinutes(item.JAM_MULAI_MAPEL) ?? 0;
    const end = timeToMinutes(item.JAM_SELESAI_MAPEL) ?? start;

    let laneIndex = lanes.findIndex((laneEnd) => laneEnd <= start);
    if (laneIndex === -1) {
      lanes.push(end);
      laneIndex = lanes.length - 1;
    } else {
      lanes[laneIndex] = end;
    }

    positioned.push({
      item,
      laneIndex,
      start,
      end,
    });
  });

  return positioned.map((entry) => ({
    ...entry,
    laneCount: lanes.length,
  }));
};

export const buildWeekEventLayout = (rows = [], weekDays = []) => {
  return weekDays.reduce((accumulator, dayItem) => {
    const dayRows = rows
      .filter((item) => normalizeDateValue(item.TGL_JADWAL) === dayItem.dateValue)
      .map((item) => ({
        ...item,
        start: timeToMinutes(item.JAM_MULAI_MAPEL),
        end: timeToMinutes(item.JAM_SELESAI_MAPEL),
      }))
      .filter((item) => Number.isFinite(item.start) && Number.isFinite(item.end) && item.end > item.start)
      .sort((left, right) => {
        if (left.start !== right.start) return left.start - right.start;
        return left.end - right.end;
      });

    const clusters = [];
    let currentCluster = [];
    let currentClusterMaxEnd = -1;

    dayRows.forEach((item) => {
      if (!currentCluster.length || item.start < currentClusterMaxEnd) {
        currentCluster.push(item);
        currentClusterMaxEnd = Math.max(currentClusterMaxEnd, item.end);
        return;
      }

      clusters.push(buildCluster(currentCluster));
      currentCluster = [item];
      currentClusterMaxEnd = item.end;
    });

    if (currentCluster.length) {
      clusters.push(buildCluster(currentCluster));
    }

    accumulator[dayItem.dateValue] = clusters.flat();
    return accumulator;
  }, {});
};
