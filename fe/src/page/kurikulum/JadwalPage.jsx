import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import dayjs from "dayjs";
import isoWeek from "dayjs/plugin/isoWeek";
import {
  createJadwal,
  deleteJadwal,
  fetchJadwal,
  fetchJadwalGuruMapel,
  fetchJadwalKelas,
  fetchJadwalMapel,
  fetchJadwalProgramKeahlian,
  updateJadwal,
} from "../../api/kurikulum/apiJadwal.js";
import { getKaryawan as fetchKaryawan } from "../../api/karyawan-api.js";
import { fetchKurikulum } from "../../api/kurikulum/apiKurikulum.js";
import SearchInput from "../../components/ui/SearchInput.jsx";
import JadwalToolbar from "../../components/kurikulum/jadwalmapel/JadwalToolbar.jsx";
import MonthView from "../../components/kurikulum/jadwalmapel/MonthView.jsx";
import WeekView from "../../components/kurikulum/jadwalmapel/WeekView.jsx";
import {
  buildWeekDaysFromDate,
  formatDateLabel,
  formatMinutesToLabel,
  getMonthGridRangeFromDate,
  getRowId,
  getWeekRangeFromDate,
  normalizeDateValue,
  normalizeKategoriValue,
  normalizeTime,
  resolveKelasLabel,
  resolveKelasValue,
  timeToMinutes,
  uniqueOptions,
} from "../../components/kurikulum/jadwalmapel/jadwalUtils.js";
import Modal from "../../components/ui/Modal.jsx";
import Button from "../../components/ui/Button.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import Select from "../../components/ui/Select.jsx";

const colClass = {
  half: "col-12 col-md-6",
  full: "col-12",
};

function renderField(field, values, onFieldChange, errors) {
  const commonProps = {
    label: field.label,
    value: values?.[field.name] ?? "",
    placeholder: field.placeholder,
    required: field.required,
    disabled: field.disabled,
    error: errors?.[field.name],
    helperText: field.helpText,
    name: field.name,
  };

  if (field.type === "select") {
    return (
      <FormSelect
        {...commonProps}
        options={field.options || []}
        onChange={(event) => onFieldChange(field.name, event.target.value)}
      />
    );
  }

  if (field.type === "date") {
    return (
      <FormInput
        {...commonProps}
        type="date"
        max={field.max}
        onChange={(event) => onFieldChange(field.name, event.target.value)}
      />
    );
  }

  if (field.type === "checkbox-group") {
    const current = Array.isArray(values?.[field.name]) ? values[field.name] : [];
    return (
      <div className="mb-3 text-start">
        <label className="form-label d-block text-start">
          {field.label} {field.required ? <span className="text-danger">*</span> : null}
        </label>
        <div className="d-flex flex-wrap gap-3">
          {(field.options || []).map((option) => (
            <label key={option.value} className="d-flex align-items-center gap-2">
              <input
                type="checkbox"
                checked={current.includes(option.value)}
                onChange={() => {
                  const next = current.includes(option.value)
                    ? current.filter((item) => item !== option.value)
                    : [...current, option.value];
                  onFieldChange(field.name, next);
                }}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
        {errors?.[field.name] ? <div className="invalid-feedback d-block">{errors[field.name]}</div> : null}
        {field.helpText ? <div className="form-text">{field.helpText}</div> : null}
      </div>
    );
  }

  if (field.type === "radio-group") {
    return (
      <div className="mb-3 text-start">
        <label className="form-label d-block text-start">
          {field.label} {field.required ? <span className="text-danger">*</span> : null}
        </label>
        <div className="d-flex flex-wrap gap-3">
          {(field.options || []).map((option) => (
            <label key={option.value} className="d-flex align-items-center gap-2">
              <input
                type="radio"
                name={field.name}
                checked={String(values?.[field.name] ?? "") === String(option.value)}
                onChange={() => onFieldChange(field.name, option.value)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
        {errors?.[field.name] ? <div className="invalid-feedback d-block">{errors[field.name]}</div> : null}
        {field.helpText ? <div className="form-text">{field.helpText}</div> : null}
      </div>
    );
  }

  return (
    <FormInput
      {...commonProps}
      type={field.type || "text"}
      onChange={(event) => onFieldChange(field.name, event.target.value)}
    />
  );
}

function CreatePopup({
  title = "Tambah Data",
  fields = [],
  values = {},
  onFieldChange,
  onSubmit,
  onClose,
  loading = false,
  submitLabel = "Simpan",
  errors = {},
}) {
  return (
    <Modal
      show
      onClose={onClose}
      title={title}
      size="md"
      maxWidth="760px"
      footer={(
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
            Batal
          </Button>
          <Button type="submit" form="jadwal-create-form" disabled={loading}>
            {loading ? "Menyimpan..." : submitLabel}
          </Button>
        </>
      )}
    >
      <div className="mx-auto w-100" style={{ maxWidth: "680px" }}>
        <form id="jadwal-create-form" onSubmit={onSubmit}>
          <div className="row g-3 align-items-start">
            {fields.map((field) => (
              <div key={field.name} className={colClass[field.colSpan] || "col-12"}>
                {renderField(field, values, onFieldChange, errors)}
              </div>
            ))}
          </div>
        </form>
      </div>
    </Modal>
  );
}

const EditPopup = CreatePopup;

function DeletePopup({ title = "Konfirmasi Hapus", message = "", onClose, onConfirm, loading = false }) {
  return (
    <Modal show onClose={onClose} title={title}>
      <p className="mb-4 text-start">{message}</p>
      <div className="d-flex justify-content-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Batal
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={loading}>
          {loading ? "Menghapus..." : "Hapus"}
        </Button>
      </div>
    </Modal>
  );
}

function DetailPopup({
  title = "Detail",
  rows = [],
  onClose,
  primaryAction,
  secondaryAction,
}) {
  return (
    <Modal show onClose={onClose} title={title}>
      <div className="space-y-1.5">
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid grid-cols-[8px_110px_minmax(0,1fr)] items-start gap-x-2 text-[14px] leading-6 sm:grid-cols-[8px_135px_minmax(0,1fr)]"
          >
            <span className="mt-[9px] h-1.5 w-1.5 rounded-full bg-slate-400" />
            <span className="whitespace-normal break-words text-start text-slate-500">
              {row.label}:
            </span>
            <span className="min-w-0 break-words text-start font-semibold text-slate-800">
              {row.value ?? "-"}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-4 d-flex justify-content-end gap-2">
        {secondaryAction ? (
          <Button variant="danger" onClick={secondaryAction.onClick}>
            {secondaryAction.label}
          </Button>
        ) : null}
        {primaryAction ? (
          <Button variant="primary" onClick={primaryAction.onClick}>
            {primaryAction.label}
          </Button>
        ) : null}
        <Button variant="outline" onClick={onClose}>Tutup</Button>
      </div>
    </Modal>
  );
}

function RepeatDeletePopup({
  title = "Hapus Berulang",
  message = "",
  scope = "single",
  onChangeScope,
  onClose,
  onConfirm,
  loading = false,
}) {
  return (
    <Modal show onClose={onClose} title={title}>
      <p className="mb-3 text-start">{message}</p>
      <div className="mb-4 text-start">
        <label className="form-label d-block text-start">Berlaku untuk</label>
        <div className="d-flex flex-column gap-2 text-start">
          {[
            { value: "single", label: "Jadwal ini saja" },
            { value: "series", label: "Seluruh seri" },
          ].map((option) => (
            <label key={option.value} className="d-flex align-items-center gap-2">
              <input
                type="radio"
                name="delete-scope"
                value={option.value}
                checked={scope === option.value}
                onChange={() => onChangeScope?.(option.value)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="d-flex justify-content-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Batal
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={loading}>
          {loading ? "Menghapus..." : "Hapus"}
        </Button>
      </div>
    </Modal>
  );
}


dayjs.extend(isoWeek);

const initialForm = {
  ID_PROG_KEAHLIAN: "",
  ID_KELAS: "",
  TGL_JADWAL: "",
  KATEGORI: "",
  KODE_MAPEL: "",
  JAM_SLOT: "",
  NIP_KARYAWAN: "",
  RUANGAN_MAPEL: "",
  REPEAT_MODE: "none",
  REPEAT_UNTIL: "",
  REPEAT_DAYS: [],
  APPLY_SCOPE: "single",
};

const jamOptions = [
  { value: "07:00:00|07:45:00", label: "07.00 - 07.45" },
  { value: "07:45:00|08:30:00", label: "07.45 - 08.30" },
  { value: "08:30:00|09:15:00", label: "08.30 - 09.15" },
  { value: "09:15:00|10:00:00", label: "09.15 - 10.00" },
  { value: "10:00:00|10:45:00", label: "10.00 - 10.45" },
  { value: "10:45:00|11:30:00", label: "10.45 - 11.30" },
  { value: "11:30:00|12:15:00", label: "11.30 - 12.15" },
  { value: "12:15:00|13:00:00", label: "12.15 - 13.00" },
  { value: "13:00:00|13:45:00", label: "13.00 - 13.45" },
  { value: "13:45:00|14:30:00", label: "13.45 - 14.30" },
  { value: "14:30:00|15:15:00", label: "14.30 - 15.15" },
  { value: "15:15:00|16:00:00", label: "15.15 - 16.00" },
];

const kategoriOptions = [
  { value: "Umum", label: "Umum" },
  { value: "Kejuruan", label: "Kejuruan" },
];

const repeatModeOptions = [
  { value: "none", label: "Tidak Berulang" },
  { value: "daily", label: "Harian" },
  { value: "weekly", label: "Mingguan" },
];

const dayNameByIsoWeekday = {
  1: "Senin",
  2: "Selasa",
  3: "Rabu",
  4: "Kamis",
  5: "Jumat",
  6: "Sabtu",
};

const repeatDayOptions = Object.entries(dayNameByIsoWeekday).map(([, label]) => ({
  value: String(label),
  label,
}));

const normalizeJurusanKey = (value) => String(value || "").trim().toLowerCase();

const dedupeOptionsByNormalizedValue = (items = []) => {
  const seen = new Set();
  return items.filter((item) => {
    const key = normalizeJurusanKey(item?.value);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const deduplicateRows = (items = []) => {
  const map = new Map();
  items.forEach((item) => {
    const key = String(
      getRowId(item) || `${item.TGL_JADWAL}-${item.KODE_MAPEL}-${item.NIP_KARYAWAN}`,
    );
    if (!map.has(key)) {
      map.set(key, item);
    }
  });
  return Array.from(map.values());
};

const loadPagedRows = async (fetcher, params = {}) => {
  const first = await fetcher(params);
  const firstRows = Array.isArray(first?.data) ? first.data : [];
  const lastPage = Number(first?.meta?.pages || first?.meta?.last_page || 1);

  if (lastPage <= 1) {
    return firstRows;
  }

  const requests = [];
  for (let page = 2; page <= lastPage; page += 1) {
    requests.push(fetcher({ ...params, page }));
  }

  const responses = await Promise.all(requests);
  const nextRows = responses.flatMap((response) =>
    Array.isArray(response?.data) ? response.data : [],
  );

  return [...firstRows, ...nextRows];
};

const getJurusanIdFromRow = (row) =>
  String(
    row?.mapel?.programKeahlian?.ID_PROG_KEAHLIAN ||
    row?.mapel?.program_keahlian?.ID_PROG_KEAHLIAN ||
    row?.ID_PROG_KEAHLIAN ||
    "",
  ).trim();

const getJurusanLabelFromRow = (row) =>
  String(
    row?.mapel?.programKeahlian?.NAMA_PROG_KEAHLIAN ||
    row?.mapel?.program_keahlian?.NAMA_PROG_KEAHLIAN ||
    row?.NAMA_PROG_KEAHLIAN ||
    "",
  ).trim();

function JadwalPage() {
  const alert = useAlert();
  const today = useMemo(() => dayjs().format("YYYY-MM-DD"), []);
  const { user: storedUser } = useAuth();
  const userMenus = useMemo(
    () => (Array.isArray(storedUser?.menus) ? storedUser.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []),
    [storedUser],
  );

  const hasMenuAccess = useCallback(
    (...menuNames) => menuNames.some((menuName) => userMenus.includes(menuName)),
    [userMenus],
  );

  const canView = hasMenuAccess("jadwal_read", "Lihat Jadwal", "Lihat Jadwal Pelajaran");
  const canCreate = hasMenuAccess("jadwal_create", "Tambah Jadwal");
  const canEdit = hasMenuAccess("jadwal_update", "Ubah Jadwal");
  const canDelete = hasMenuAccess("jadwal_delete", "Hapus Jadwal");

  const [rows, setRows] = useState([]);

  const [loadingData, setLoadingData] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedDate, setSelectedDate] = useState(today);
  const [viewMode, setViewMode] = useState("week");

  const [filterJurusan, setFilterJurusan] = useState("");
  const [filterKelas, setFilterKelas] = useState("");
  const [filterGuru, setFilterGuru] = useState("");
  const [keyword, setKeyword] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const [selectedRow, setSelectedRow] = useState(null);
  const [deleteScope, setDeleteScope] = useState("single");

  const [createForm, setCreateForm] = useState(() => ({
    ...initialForm,
    TGL_JADWAL: today,
  }));
  const [editForm, setEditForm] = useState(initialForm);
  const [createErrors, setCreateErrors] = useState({});
  const [editErrors, setEditErrors] = useState({});

  const [kelasOptions, setKelasOptions] = useState([]);
  const [kelasRows, setKelasRows] = useState([]);
  const [jurusanOptions, setJurusanOptions] = useState([]);
  const [mapelOptions, setMapelOptions] = useState([]);
  const [karyawanRows, setKaryawanRows] = useState([]);
  const [guruMapelRows, setGuruMapelRows] = useState([]);
  const [activeKurikulumId, setActiveKurikulumId] = useState("");

  const selectedWeekRange = useMemo(() => getWeekRangeFromDate(selectedDate), [selectedDate]);
  const weekDays = useMemo(() => buildWeekDaysFromDate(selectedDate), [selectedDate]);
  const monthGridRange = useMemo(() => getMonthGridRangeFromDate(selectedDate), [selectedDate]);

  const weekLabel = useMemo(
    () =>
      `${formatDateLabel(selectedWeekRange.start, "DD MMM")} - ${formatDateLabel(selectedWeekRange.end, "DD MMM YYYY")}`,
    [selectedWeekRange.end, selectedWeekRange.start],
  );

  const monthLabel = useMemo(() => dayjs(selectedDate).format("MMMM YYYY"), [selectedDate]);

  const isDateWithinSelectedWeek = useCallback(
    (dateValue) => {
      if (!dateValue) return false;
      const current = dayjs(dateValue);
      return (
        !current.isBefore(dayjs(selectedWeekRange.start), "day") &&
        !current.isAfter(dayjs(selectedWeekRange.end), "day")
      );
    },
    [selectedWeekRange.end, selectedWeekRange.start],
  );

  const getDayNameFromDate = useCallback((dateValue) => {
    const isoWeekday = dayjs(dateValue).isoWeekday();
    return dayNameByIsoWeekday[isoWeekday] || "";
  }, []);

  const getSemesterFromDate = useCallback((dateValue) => {
    const normalized = normalizeDateValue(dateValue);
    if (!normalized) return "";

    const month = dayjs(normalized).month() + 1;
    return month >= 7 ? "Ganjil" : "Genap";
  }, []);

  const getSemesterEndDate = useCallback((dateValue) => {
    const normalized = normalizeDateValue(dateValue);
    if (!normalized) return "";

    const current = dayjs(normalized);
    const month = current.month() + 1;
    return month >= 7
      ? current.endOf("year").format("YYYY-MM-DD")
      : current.month(5).endOf("month").format("YYYY-MM-DD");
  }, []);

  const activeJurusanId = useMemo(() => {
    if (showEdit) {
      const editJurusanId = String(editForm.ID_PROG_KEAHLIAN || getJurusanIdFromRow(selectedRow)).trim();
      if (editJurusanId) return editJurusanId;
    }

    if (showCreate) {
      return String(createForm.ID_PROG_KEAHLIAN || filterJurusan || "").trim();
    }

    return String(filterJurusan || "").trim();
  }, [createForm.ID_PROG_KEAHLIAN, editForm.ID_PROG_KEAHLIAN, filterJurusan, selectedRow, showCreate, showEdit]);

  const loadMapelByFilters = useCallback(async (filters = {}) => {
    const params = {
      page: 1,
      per_page: 100,
      sort: "asc",
      ...filters,
    };

    const first = await fetchJadwalMapel(params);
    const firstRows = Array.isArray(first?.data) ? first.data : [];
    const lastPage = Number(first?.meta?.pages || first?.meta?.last_page || 1);
    if (lastPage <= 1) return firstRows;

    const requests = [];
    for (let page = 2; page <= lastPage; page += 1) {
      requests.push(fetchJadwalMapel({ ...params, page }));
    }

    const responses = await Promise.all(requests);
    const nextRows = responses.flatMap((response) =>
      Array.isArray(response?.data) ? response.data : [],
    );

    return [...firstRows, ...nextRows];
  }, []);

  const fetchWeeklyCollection = useCallback(async (anchorDate, extraFilters = {}) => {
    const params = {
      page: 1,
      per_page: 100,
      sort: "asc",
      TGL_ACUAN: anchorDate,
      ...extraFilters,
    };

    const first = await fetchJadwal(params);
    const firstRows = Array.isArray(first?.data) ? first.data : [];
    const lastPage = Number(first?.meta?.pages || 1);
    if (lastPage <= 1) {
      return firstRows;
    }

    const requests = [];
    for (let page = 2; page <= lastPage; page += 1) {
      requests.push(fetchJadwal({ ...params, page }));
    }

    const responses = await Promise.all(requests);
    const nextRows = responses.flatMap((response) =>
      Array.isArray(response?.data) ? response.data : [],
    );

    return [...firstRows, ...nextRows];
  }, []);

  const loadJadwal = useCallback(async () => {
    if (!canView) {
      setRows([]);
      alert.error("Akses ditolak untuk memuat jadwal.");
      return;
    }

    setLoadingData(true);

    try {
      const jurusanFilters = activeJurusanId
        ? {
          ID_PROG_KEAHLIAN: activeJurusanId,
        }
        : {};

      if (viewMode === "week") {
        const weeklyRows = await fetchWeeklyCollection(selectedDate, jurusanFilters);
        setRows(weeklyRows);
        return;
      }

      const anchors = [];
      let cursor = dayjs(monthGridRange.gridStart);
      const end = dayjs(monthGridRange.gridEnd);
      while (cursor.isBefore(end) || cursor.isSame(end, "day")) {
        anchors.push(cursor.format("YYYY-MM-DD"));
        cursor = cursor.add(7, "day");
      }

      const monthCollections = await Promise.all(
        anchors.map((anchor) => fetchWeeklyCollection(anchor, jurusanFilters)),
      );
      setRows(deduplicateRows(monthCollections.flat()));
    } catch (error) {
      setRows([]);
      alert.error(error?.data?.message || error?.message || "Gagal mengambil data jadwal.");
    } finally {

      setLoadingData(false);
    }
  }, [
    alert,
    canView,
    fetchWeeklyCollection,
    activeJurusanId,
    monthGridRange.gridEnd,
    monthGridRange.gridStart,
    selectedDate,
    viewMode,
  ]);

  const loadMasterOptions = useCallback(async () => {
    const [kelasResult, kurikulumResult, karyawanResult, jurusanResult, guruMapelResult] =
      await Promise.allSettled([
        loadPagedRows(fetchJadwalKelas, { page: 1, per_page: 100 }),
        fetchKurikulum({ page: 1, per_page: 100, STATUS_KURIKULUM: "Aktif" }),
        fetchKaryawan(1, 100),
        loadPagedRows(fetchJadwalProgramKeahlian, { page: 1, per_page: 100 }),
        loadPagedRows(fetchJadwalGuruMapel, { page: 1, per_page: 100 }),
      ]);

    let hasFailure = false;

    if (kelasResult.status === "fulfilled") {
      const fetchedKelasRows = Array.isArray(kelasResult.value) ? kelasResult.value : [];
      setKelasRows(fetchedKelasRows);
      setKelasOptions(
        uniqueOptions(
          fetchedKelasRows.map((item) => ({
            value: String(item.ID_KELAS || ""),
            label: item.KODE_KELAS || "-",
          })),
        ),
      );
    } else {
      hasFailure = true;
      setKelasRows([]);
      setKelasOptions([]);
    }

    if (kurikulumResult.status === "fulfilled") {
      const kurikulumRows = Array.isArray(kurikulumResult.value?.data)
        ? kurikulumResult.value.data
        : [];
      const activeKurikulum = kurikulumRows[0];
      setActiveKurikulumId(String(activeKurikulum?.ID_KURIKULUM || ""));
    } else {
      hasFailure = true;
      setActiveKurikulumId("");
    }

    if (karyawanResult.status === "fulfilled") {
      const karyawanData = Array.isArray(karyawanResult.value?.data)
        ? karyawanResult.value.data
        : [];
      setKaryawanRows(karyawanData);
    } else {
      hasFailure = true;
      setKaryawanRows([]);
    }

    if (jurusanResult.status === "fulfilled") {
      const programRows = Array.isArray(jurusanResult.value) ? jurusanResult.value : [];
      setJurusanOptions(
        uniqueOptions(
          programRows.map((item) => ({
            value: String(item.ID_PROG_KEAHLIAN || ""),
            label: item.NAMA_PROG_KEAHLIAN || `Program #${item.ID_PROG_KEAHLIAN}`,
          })),
        ),
      );
    } else {
      hasFailure = true;
      setJurusanOptions([]);
    }

    if (guruMapelResult.status === "fulfilled") {
      setGuruMapelRows(Array.isArray(guruMapelResult.value) ? guruMapelResult.value : []);
    } else {
      hasFailure = true;
      setGuruMapelRows([]);
    }

    if (hasFailure) {
      alert.warning("Sebagian master data jadwal gagal dimuat.");
    }
  }, [alert]);


  useEffect(() => {
    queueMicrotask(() => {
      void loadJadwal();
    });
  }, [loadJadwal]);

  useEffect(() => {
    queueMicrotask(() => {
      void loadMasterOptions();
    });
  }, [loadMasterOptions]);

  useEffect(() => {
    if (showCreate || showEdit) return;
    queueMicrotask(() => {
      setCreateForm((previous) => ({
        ...previous,
        TGL_JADWAL: selectedDate,
      }));
    });
  }, [selectedDate, showCreate, showEdit]);

  const activeForm = showEdit ? editForm : createForm;
  const activeKelas = String(activeForm.ID_KELAS || "");
  const activeTanggal = normalizeDateValue(activeForm.TGL_JADWAL);
  const activeKategori = normalizeKategoriValue(activeForm.KATEGORI);
  const activeSemester = getSemesterFromDate(activeTanggal);
  const activeSemesterEndDate = getSemesterEndDate(activeTanggal);

  const selectedKelasRow = useMemo(
    () => kelasRows.find((item) => String(item.ID_KELAS || "") === activeKelas),
    [activeKelas, kelasRows],
  );

  const activeTingkatId = String(selectedKelasRow?.ID_TINGKAT || "");
  const shouldLoadMapelOptions =
    Boolean((showCreate || showEdit) && activeKelas && activeTanggal && activeKategori) &&
    Boolean(activeKurikulumId && activeSemester && activeJurusanId);

  useEffect(() => {
    let cancelled = false;

    if (!(showCreate || showEdit)) {
      queueMicrotask(() => {
        setMapelOptions([]);
      });
      return undefined;
    }

    if (!shouldLoadMapelOptions) {
      queueMicrotask(() => {
        setMapelOptions([]);
      });
      return undefined;
    }

    const load = async () => {
      try {
        const exactFilters = {
          ID_KURIKULUM: activeKurikulumId,
          ID_PROG_KEAHLIAN: activeJurusanId,
          KATEGORI_KEJURUAN: activeKategori,
          SEMESTER: activeSemester,
        };

        if (activeTingkatId) {
          exactFilters.ID_TINGKAT = activeTingkatId;
        }

        let rows = await loadMapelByFilters(exactFilters);

        if (!rows.length) {
          const fallbackFilters = {
            ...exactFilters,
          };
          delete fallbackFilters.ID_TINGKAT;
          rows = await loadMapelByFilters(fallbackFilters);
        }

        if (cancelled) return;

        setMapelOptions(
          uniqueOptions(
            rows.map((item) => ({
              value: String(item.KODE_MAPEL || ""),
              label: item.NAMA_MAPEL || item.KODE_MAPEL || "-",
              kategori: normalizeKategoriValue(item.KATEGORI_KEJURUAN),
            })),
          ),
        );
      } catch (error) {
        if (cancelled) return;
        setMapelOptions([]);
        alert.error(error?.data?.message || error?.message || "Gagal mengambil data mapel.");
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [
    activeKategori,
    activeKurikulumId,
    activeSemester,
    activeJurusanId,
    activeTingkatId,
    loadMapelByFilters,
    shouldLoadMapelOptions,
    showCreate,
    showEdit,
    alert,
  ]);

  const mappedRows = useMemo(() => {
    return rows.map((row) => {
      const kelasLabel = resolveKelasLabel(row);

      return {
        ...row,
        kelasValue: resolveKelasValue(row),
        namaKelas: kelasLabel,
        jurusanId: getJurusanIdFromRow(row),
        jurusan: getJurusanLabelFromRow(row),
      };
    });
  }, [rows]);

  const jurusanFilterOptions = useMemo(() => {
    const fromRows = mappedRows
      .filter((row) => row.jurusanId && row.jurusan)
      .map((row) => ({
        value: String(row.jurusanId || "").trim(),
        label: String(row.jurusan || "").trim(),
      }));

    return uniqueOptions([
      ...jurusanOptions.map((item) => ({
        value: String(item.value || "").trim(),
        label: String(item.label || item.value || "").trim(),
      })),
      ...fromRows,
    ]);
  }, [jurusanOptions, mappedRows]);

  useEffect(() => {
    if (!filterJurusan) {
      return;
    }

    const hasSelectedJurusan = jurusanFilterOptions.some(
      (option) => normalizeJurusanKey(option.value) === normalizeJurusanKey(filterJurusan),
    );

    if (!hasSelectedJurusan) {
      queueMicrotask(() => {
        setFilterJurusan("");
      });
    }
  }, [filterJurusan, jurusanFilterOptions]);

  const kelasOptionsWithFallback = useMemo(() => {
    const fromRows = mappedRows.map((row) => ({
      value: String(row.kelasValue || ""),
      label: String(row.namaKelas || ""),
    }));

    return uniqueOptions([...kelasOptions, ...fromRows]);
  }, [kelasOptions, mappedRows]);

  const kelasOptionsByProgram = useMemo(() => {
    const targetProgramId = String(activeJurusanId || "").trim();

    if (!targetProgramId) {
      return [];
    }

    const fromKelasRows = kelasRows
      .filter((row) => {
        const rowProgramId = String(
          row?.ID_PROG_KEAHLIAN ??
            row?.programKeahlian?.ID_PROG_KEAHLIAN ??
            row?.program_keahlian?.ID_PROG_KEAHLIAN ??
            "",
        ).trim();

        return rowProgramId === targetProgramId;
      })
      .map((row) => ({
        value: String(row.ID_KELAS || ""),
        label: String(row.KODE_KELAS || "-"),
      }));

    return uniqueOptions(fromKelasRows);
  }, [activeJurusanId, kelasRows]);

  const kelasFilterOptions = useMemo(() => {
    const fromRows = mappedRows.map((row) => ({
      value: String(row.kelasValue || ""),
      label: String(row.namaKelas || ""),
    }));

    return uniqueOptions([...kelasOptionsWithFallback, ...fromRows]);
  }, [kelasOptionsWithFallback, mappedRows]);

  const guruFilterOptions = useMemo(() => {
    const fromKaryawan = karyawanRows
      .map((row) => ({
        value: String(row.NIP_KARYAWAN || ""),
        label: row.NAMA_KARYAWAN || row.NAMA_LENGKAP_GELAR || row.NIP_KARYAWAN || "-",
      }));

    const fromGuruMapel = guruMapelRows
      .filter(Boolean)
      .map((row) => ({
        value: String(row.NIP_KARYAWAN || row.karyawan?.NIP_KARYAWAN || ""),
        label:
          row.karyawan?.NAMA_KARYAWAN ||
          row.karyawan?.NAMA_LENGKAP_GELAR ||
          row.NIP_KARYAWAN ||
          "-",
      }));

    const fromRows = mappedRows
      .filter(Boolean)
      .map((row) => ({
        value: String(row.NIP_KARYAWAN || row.karyawan?.NIP_KARYAWAN || ""),
        label:
          row.karyawan?.NAMA_KARYAWAN ||
          row.karyawan?.NAMA_LENGKAP_GELAR ||
          row.NIP_KARYAWAN ||
          "-",
      }));

    return uniqueOptions([...fromKaryawan, ...fromGuruMapel, ...fromRows]);
  }, [guruMapelRows, karyawanRows, mappedRows]);

  const filteredRows = useMemo(() => {
    const keywordValue = keyword.trim().toLowerCase();
    const visibleRows = mappedRows.filter((row) => {
      if (viewMode === "week") {
        return isDateWithinSelectedWeek(row.TGL_JADWAL);
      }

      const rowDate = normalizeDateValue(row.TGL_JADWAL);
      return rowDate >= monthGridRange.gridStart && rowDate <= monthGridRange.gridEnd;
    });

    return visibleRows.filter((row) => {
      const jurusanMatch = !filterJurusan || row.jurusanId === String(filterJurusan);
      const kelasMatch = !filterKelas || row.kelasValue === String(filterKelas);
      const guruValue = String(row.NIP_KARYAWAN || row.karyawan?.NIP_KARYAWAN || "");
      const guruMatch = !filterGuru || guruValue === String(filterGuru);

      const keywordMatch =
        !keywordValue ||
        String(row.mapel?.NAMA_MAPEL || row.KODE_MAPEL || "")
          .toLowerCase()
          .includes(keywordValue) ||
        String(row.karyawan?.NAMA_KARYAWAN || row.NIP_KARYAWAN || "")
          .toLowerCase()
          .includes(keywordValue) ||
        String(row.RUANGAN_MAPEL || "").toLowerCase().includes(keywordValue) ||
        String(row.namaKelas || "").toLowerCase().includes(keywordValue);

      return jurusanMatch && kelasMatch && guruMatch && keywordMatch;
    });
  }, [
    filterGuru,
    filterJurusan,
    filterKelas,
    isDateWithinSelectedWeek,
    keyword,
    mappedRows,
    monthGridRange.gridEnd,
    monthGridRange.gridStart,
    viewMode,
  ]);

  const totalMapel = useMemo(() => {
    const mapelSet = new Set(
      filteredRows
        .map((row) => String(row.KODE_MAPEL || "").trim())
        .filter((value) => Boolean(value)),
    );
    return mapelSet.size;
  }, [filteredRows]);

  const mapelSelectOptions = useMemo(() => {
    return mapelOptions
      .filter((item) =>
        createForm.KATEGORI
          ? normalizeKategoriValue(item.kategori) === normalizeKategoriValue(createForm.KATEGORI)
          : true,
      )
      .map((item) => ({ value: item.value, label: item.label }));
  }, [createForm.KATEGORI, mapelOptions]);

  const editMapelSelectOptions = useMemo(() => {
    return mapelOptions
      .filter((item) =>
        editForm.KATEGORI
          ? normalizeKategoriValue(item.kategori) === normalizeKategoriValue(editForm.KATEGORI)
          : true,
      )
      .map((item) => ({ value: item.value, label: item.label }));
  }, [editForm.KATEGORI, mapelOptions]);

  const buildGuruOptions = useCallback(
    () => {
      const fromKaryawan = karyawanRows
        .filter(Boolean)
        .map((item) => ({
          value: String(item.NIP_KARYAWAN || ""),
          label:
            item.NAMA_KARYAWAN ||
            item.NAMA_LENGKAP_GELAR ||
            item.JABATAN_FUNGSIONAL ||
            item.NIP_KARYAWAN ||
            "-",
        }));

      const fromGuruMapel = guruMapelRows
        .filter(Boolean)
        .map((item) => ({
          value: String(item.NIP_KARYAWAN || item.karyawan?.NIP_KARYAWAN || ""),
          label:
            item.karyawan?.NAMA_KARYAWAN ||
            item.karyawan?.NAMA_LENGKAP_GELAR ||
            item.karyawan?.JABATAN_FUNGSIONAL ||
            item.NIP_KARYAWAN ||
            "-",
        }));

      return uniqueOptions(fromGuruMapel.length ? [...fromGuruMapel, ...fromKaryawan] : fromKaryawan);
    },
    [guruMapelRows, karyawanRows],
  );

  const createGuruOptions = useMemo(
    () => buildGuruOptions(),
    [buildGuruOptions],
  );

  const editGuruOptions = useMemo(
    () => buildGuruOptions(),
    [buildGuruOptions],
  );

  const formWeekHint = useMemo(() => `Tanggal harus berada di minggu ${weekLabel}.`, [weekLabel]);

  const repeatPreviewDates = useMemo(() => {
    const startDate = normalizeDateValue(createForm.TGL_JADWAL);
    if (!startDate) return [];

    if (createForm.REPEAT_MODE === "none") {
      return [startDate];
    }

    const repeatUntil = normalizeDateValue(createForm.REPEAT_UNTIL);
    if (!repeatUntil) return [];

    const start = dayjs(startDate);
    const end = dayjs(repeatUntil);
    if (end.isBefore(start, "day")) return [];

    const previewDates = [];
    for (
      let cursor = start;
      cursor.isBefore(end, "day") || cursor.isSame(end, "day");
      cursor = cursor.add(1, "day")
    ) {
      if (createForm.REPEAT_MODE === "daily") {
        previewDates.push(cursor.format("YYYY-MM-DD"));
        continue;
      }

      if (
        createForm.REPEAT_MODE === "weekly" &&
        createForm.REPEAT_DAYS.includes(getDayNameFromDate(cursor.format("YYYY-MM-DD")))
      ) {
        previewDates.push(cursor.format("YYYY-MM-DD"));
      }
    }

    return previewDates;
  }, [
    createForm.REPEAT_DAYS,
    createForm.REPEAT_MODE,
    createForm.REPEAT_UNTIL,
    createForm.TGL_JADWAL,
    getDayNameFromDate,
  ]);

  const createFields = useMemo(
    () => [
      {
        name: "ID_PROG_KEAHLIAN",
        label: "Program Keahlian",
        type: "select",
        options: jurusanFilterOptions,
        placeholder: "Pilih program keahlian",
        required: true,
        colSpan: "half",
      },
      {
        name: "ID_KELAS",
        label: "Kelas",
        type: "select",
        options: kelasOptionsByProgram,
        placeholder: activeJurusanId ? "Pilih kelas" : "Pilih program keahlian dulu",
        required: true,
        disabled: !activeJurusanId,
        colSpan: "half",
      },
      {
        name: "TGL_JADWAL",
        label: "Tanggal",
        type: "date",
        required: true,
        helpText: formWeekHint,
        colSpan: "half",
      },
      {
        name: "KATEGORI",
        label: "Kategori Mata Pelajaran",
        type: "select",
        options: kategoriOptions,
        placeholder: "Pilih kategori",
        required: true,
        colSpan: "half",
      },
      {
        name: "KODE_MAPEL",
        label: "Mata Pelajaran",
        type: "select",
        selectComponent: "jadwal",
        options: mapelSelectOptions,
        placeholder:
          activeKelas && activeTanggal && activeKategori && activeKurikulumId
            ? "Pilih mata pelajaran"
            : "Pilih program, kelas, tanggal, dan kategori terlebih dahulu",
        required: true,
        disabled: !shouldLoadMapelOptions,
        colSpan: "half",
      },
      {
        name: "JAM_SLOT",
        label: "Jam",
        type: "select",
        options: jamOptions,
        placeholder: "Pilih jam",
        required: true,
        colSpan: "half",
      },
      {
        name: "NIP_KARYAWAN",
        label: "Guru",
        type: "select",
        options: createGuruOptions,
        placeholder: "Pilih guru",
        required: true,
        colSpan: "half",
      },
      {
        name: "RUANGAN_MAPEL",
        label: "Ruang Kelas",
        type: "text",
        placeholder: "Contoh: Ruang 2.3",
        required: true,
        colSpan: "half",
      },
      {
        name: "REPEAT_MODE",
        label: "Ulangi Jadwal",
        type: "select",
        options: repeatModeOptions,
        placeholder: "Pilih pola ulangi",
        required: true,
        colSpan: "half",
      },
      {
        name: "REPEAT_UNTIL",
        label: "Sampai Tanggal",
        type: "date",
        required: createForm.REPEAT_MODE !== "none",
        disabled: createForm.REPEAT_MODE === "none",
        max: activeSemesterEndDate || undefined,
        helpText:
          createForm.REPEAT_MODE === "none"
            ? "Isi jika jadwal ingin diulang."
            : repeatPreviewDates.length
              ? activeSemesterEndDate
                ? `Akan membuat ${repeatPreviewDates.length} jadwal. Maksimal ${formatDateLabel(activeSemesterEndDate)}.`
                : `Akan membuat ${repeatPreviewDates.length} jadwal.`
              : activeSemesterEndDate
                ? `Pilih tanggal akhir repeat. Maksimal ${formatDateLabel(activeSemesterEndDate)}.`
                : "Pilih tanggal akhir repeat.",
        colSpan: "half",
      },
      ...(createForm.REPEAT_MODE === "weekly"
        ? [
          {
            name: "REPEAT_DAYS",
            label: "Hari Pengulangan",
            type: "checkbox-group",
            options: repeatDayOptions,
            required: true,
            helpText: "Pilih hari untuk pengulangan mingguan.",
            colSpan: "full",
          },
        ]
        : []),
    ],
    [
      activeKategori,
      activeKelas,
      activeKurikulumId,
      activeTanggal,
      activeSemesterEndDate,
      createForm.REPEAT_MODE,
      createGuruOptions,
      formWeekHint,
      activeJurusanId,
      jurusanFilterOptions,
      kelasOptionsByProgram,
      mapelSelectOptions,
      repeatPreviewDates.length,
      shouldLoadMapelOptions,
    ],
  );

  const editFields = useMemo(
    () => [
      ...(selectedRow?.IS_REPEAT
        ? [
          {
            name: "APPLY_SCOPE",
            label: "Berlaku Untuk",
            type: "radio-group",
            options: [
              { value: "single", label: "Jadwal ini saja" },
              { value: "series", label: "Seluruh seri" },
            ],
            required: true,
            colSpan: "full",
          },
        ]
        : []),
      {
        name: "ID_PROG_KEAHLIAN",
        label: "Program Keahlian",
        type: "select",
        options: jurusanFilterOptions,
        placeholder: "Pilih program keahlian",
        required: true,
        colSpan: "half",
      },
      {
        name: "ID_KELAS",
        label: "Kelas",
        type: "select",
        options: kelasOptionsByProgram,
        placeholder: activeJurusanId ? "Pilih kelas" : "Pilih program keahlian dulu",
        required: true,
        disabled: !activeJurusanId,
        colSpan: "half",
      },
      {
        name: "TGL_JADWAL",
        label: "Tanggal",
        type: "date",
        required: true,
        helpText:
          selectedRow?.IS_REPEAT && editForm.APPLY_SCOPE === "series"
            ? "Mengubah tanggal akan menggeser seluruh seri dengan selisih yang sama."
            : formWeekHint,
        colSpan: "half",
      },
      {
        name: "KATEGORI",
        label: "Kategori Mata Pelajaran",
        type: "select",
        options: kategoriOptions,
        placeholder: "Pilih kategori",
        required: true,
        colSpan: "half",
      },
      {
        name: "KODE_MAPEL",
        label: "Mata Pelajaran",
        type: "select",
        options: editMapelSelectOptions,
        placeholder:
          editForm.ID_KELAS && editForm.TGL_JADWAL && editForm.KATEGORI && activeKurikulumId
            ? "Pilih mata pelajaran"
            : "Pilih program, kelas, dan kategori terlebih dahulu",
        required: true,
        disabled: !shouldLoadMapelOptions,
        colSpan: "half",
      },
      {
        name: "JAM_SLOT",
        label: "Jam",
        type: "select",
        options: jamOptions,
        placeholder: "Pilih jam",
        required: true,
        colSpan: "half",
      },
      {
        name: "NIP_KARYAWAN",
        label: "Guru",
        type: "select",
        options: editGuruOptions,
        placeholder: "Pilih guru",
        required: true,
        colSpan: "half",
      },
      {
        name: "RUANGAN_MAPEL",
        label: "Ruang Kelas",
        type: "text",
        placeholder: "Contoh: Ruang 2.3",
        required: true,
      },
    ],
    [
      editForm.APPLY_SCOPE,
      editForm.ID_KELAS,
      editForm.KATEGORI,
      editForm.TGL_JADWAL,
      editGuruOptions,
      editMapelSelectOptions,
      activeKurikulumId,
      activeJurusanId,
      formWeekHint,
      jurusanFilterOptions,
      kelasOptionsByProgram,
      selectedRow?.IS_REPEAT,
      shouldLoadMapelOptions,
    ],
  );

  const updateCreateField = (field, value) => {
    setCreateForm((previous) => {
      if (createErrors[field]) {
        setCreateErrors((prev) => {
          const updated = { ...prev };
          delete updated[field];
          return updated;
        });
      }

      if (field === "ID_PROG_KEAHLIAN") {
        return {
          ...previous,
          ID_PROG_KEAHLIAN: value,
          ID_KELAS: "",
          KODE_MAPEL: "",
          NIP_KARYAWAN: "",
        };
      }

      if (field === "KATEGORI") {
        return {
          ...previous,
          KATEGORI: normalizeKategoriValue(value),
          KODE_MAPEL: "",
          NIP_KARYAWAN: "",
        };
      }

      if (field === "ID_KELAS" || field === "TGL_JADWAL") {
        return {
          ...previous,
          [field]: value,
          KODE_MAPEL: "",
          REPEAT_UNTIL: field === "TGL_JADWAL" ? "" : previous.REPEAT_UNTIL,
        };
      }

      if (field === "KODE_MAPEL") {
        const selectedMapel = mapelOptions.find((item) => item.value === value);
        return {
          ...previous,
          KODE_MAPEL: value,
          KATEGORI: normalizeKategoriValue(selectedMapel?.kategori || previous.KATEGORI),
        };
      }

      if (field === "REPEAT_MODE") {
        return {
          ...previous,
          REPEAT_MODE: value || "none",
          REPEAT_UNTIL: value === "none" ? "" : previous.REPEAT_UNTIL,
          REPEAT_DAYS: value === "weekly" ? previous.REPEAT_DAYS : [],
        };
      }

      return { ...previous, [field]: value };
    });
  };

  const updateEditField = (field, value) => {
    setEditForm((previous) => {
      if (editErrors[field]) {
        setEditErrors((prev) => {
          const updated = { ...prev };
          delete updated[field];
          return updated;
        });
      }

      if (field === "ID_PROG_KEAHLIAN") {
        return {
          ...previous,
          ID_PROG_KEAHLIAN: value,
          ID_KELAS: "",
          KODE_MAPEL: "",
          NIP_KARYAWAN: "",
        };
      }

      if (field === "KATEGORI") {
        return {
          ...previous,
          KATEGORI: normalizeKategoriValue(value),
          KODE_MAPEL: "",
          NIP_KARYAWAN: "",
        };
      }

      if (field === "ID_KELAS" || field === "TGL_JADWAL") {
        return {
          ...previous,
          [field]: value,
          KODE_MAPEL: "",
          REPEAT_UNTIL: field === "TGL_JADWAL" ? "" : previous.REPEAT_UNTIL,
        };
      }

      if (field === "KODE_MAPEL") {
        const selectedMapel = mapelOptions.find((item) => item.value === value);
        return {
          ...previous,
          KODE_MAPEL: value,
          KATEGORI: normalizeKategoriValue(selectedMapel?.kategori || previous.KATEGORI),
        };
      }

      return { ...previous, [field]: value };
    });
  };

  const validateForm = useCallback(
    (form) => {
      const errors = {};
      if (!form.ID_PROG_KEAHLIAN) errors.ID_PROG_KEAHLIAN = "Program keahlian wajib dipilih.";
      if (!form.ID_KELAS) errors.ID_KELAS = "Kelas wajib dipilih.";
      if (!form.TGL_JADWAL) errors.TGL_JADWAL = "Tanggal jadwal wajib dipilih.";
      else if (!isDateWithinSelectedWeek(form.TGL_JADWAL)) {
        errors.TGL_JADWAL = `Tanggal jadwal harus berada pada minggu ${weekLabel}.`;
      }
      if (!form.KATEGORI) errors.KATEGORI = "Kategori mata pelajaran wajib dipilih.";
      if (!form.KODE_MAPEL) errors.KODE_MAPEL = "Mata pelajaran wajib dipilih.";
      if (!form.JAM_SLOT) errors.JAM_SLOT = "Jam wajib dipilih.";
      if (!form.NIP_KARYAWAN) errors.NIP_KARYAWAN = "Guru wajib dipilih.";
      if (!String(form.RUANGAN_MAPEL || "").trim()) errors.RUANGAN_MAPEL = "Ruang kelas wajib diisi.";
      if (!form.REPEAT_MODE) errors.REPEAT_MODE = "Pola repeat wajib dipilih.";
      if (form.REPEAT_MODE !== "none" && !form.REPEAT_UNTIL) {
        errors.REPEAT_UNTIL = "Tanggal akhir repeat wajib dipilih.";
      }
      if (
        form.REPEAT_MODE !== "none" &&
        form.REPEAT_UNTIL &&
        normalizeDateValue(form.REPEAT_UNTIL) < normalizeDateValue(form.TGL_JADWAL)
      ) {
        errors.REPEAT_UNTIL = "Tanggal akhir repeat tidak boleh lebih awal dari tanggal jadwal.";
      }
      if (
        form.REPEAT_MODE !== "none" &&
        form.REPEAT_UNTIL &&
        activeSemesterEndDate &&
        normalizeDateValue(form.REPEAT_UNTIL) > activeSemesterEndDate
      ) {
        errors.REPEAT_UNTIL = `Tanggal akhir repeat tidak boleh melewati akhir semester (${formatDateLabel(activeSemesterEndDate)}).`;
      }
      if (
        form.REPEAT_MODE === "weekly" &&
        (!Array.isArray(form.REPEAT_DAYS) || !form.REPEAT_DAYS.length)
      ) {
        errors.REPEAT_DAYS = "Minimal satu hari wajib dipilih untuk repeat mingguan.";
      }

      if (form.JAM_SLOT) {
        const [jamMulai, jamSelesai] = String(form.JAM_SLOT || "").split("|");
        if (!normalizeTime(jamMulai) || !normalizeTime(jamSelesai)) {
          errors.JAM_SLOT = "Rentang jam tidak valid.";
        }
      }

      return errors;
    },
    [activeSemesterEndDate, isDateWithinSelectedWeek, weekLabel],
  );

  const buildPayload = (form) => {
    const [jamMulai, jamSelesai] = String(form.JAM_SLOT || "").split("|");

    return {
      ID_KELAS: Number(form.ID_KELAS),
      NIP_KARYAWAN: String(form.NIP_KARYAWAN || "").trim(),
      KODE_MAPEL: String(form.KODE_MAPEL || "").trim(),
      TGL_JADWAL: form.TGL_JADWAL,
      RUANGAN_MAPEL: String(form.RUANGAN_MAPEL || "").trim(),
      JAM_MULAI_MAPEL: normalizeTime(jamMulai),
      JAM_SELESAI_MAPEL: normalizeTime(jamSelesai),
      ...(form.REPEAT_MODE
        ? {
          REPEAT_MODE: form.REPEAT_MODE,
          REPEAT_UNTIL: form.REPEAT_MODE === "none" ? null : form.REPEAT_UNTIL || null,
          REPEAT_DAYS: form.REPEAT_MODE === "weekly" ? form.REPEAT_DAYS : [],
        }
        : {}),
      ...(form.APPLY_SCOPE ? { APPLY_SCOPE: form.APPLY_SCOPE } : {}),
    };
  };

  const openCreate = () => {
    setCreateForm({
      ...initialForm,
      ID_PROG_KEAHLIAN: filterJurusan || "",
      ID_KELAS: filterKelas || "",
      TGL_JADWAL: selectedDate,
    });
    setCreateErrors({});
    setShowCreate(true);
  };

  const openDetail = (row) => {
    setSelectedRow(row);
    setShowDetail(true);
  };

  const openEdit = (row) => {
    setSelectedRow(row);
    setEditForm({
      ...initialForm,
      ID_PROG_KEAHLIAN: getJurusanIdFromRow(row),
      ID_KELAS: resolveKelasValue(row),
      TGL_JADWAL: normalizeDateValue(row.TGL_JADWAL) || selectedDate,
      KATEGORI: normalizeKategoriValue(row.KATEGORI || row.mapel?.KATEGORI_KEJURUAN),
      KODE_MAPEL: row.KODE_MAPEL || "",
      JAM_SLOT: `${normalizeTime(row.JAM_MULAI_MAPEL)}|${normalizeTime(row.JAM_SELESAI_MAPEL)}`,
      NIP_KARYAWAN: row.NIP_KARYAWAN || "",
      RUANGAN_MAPEL: row.RUANGAN_MAPEL || "",
      APPLY_SCOPE: "single",
    });
    setEditErrors({});
    setShowEdit(true);
  };

  const openDelete = (row) => {
    setSelectedRow(row);
    setDeleteScope("single");
    setShowDelete(true);
  };

  const requestCreate = async (event) => {
    event.preventDefault();
    const errors = validateForm(createForm);
    if (Object.keys(errors).length > 0) {
      setCreateErrors(errors);
      return;
    }

    const confirmed = await alert.confirm({
      title: "Konfirmasi Tambah",
      message:
        (repeatPreviewDates.length || 1) > 1
          ? `Akan membuat ${repeatPreviewDates.length || 1} jadwal dalam satu seri. Lanjutkan?`
          : "Apakah Anda yakin ingin menambahkan data jadwal ini?",
      confirmText: "Ya, simpan",
      cancelText: "Batal",
      confirmClassName: "btn-primary",
    });

    if (!confirmed) return;

    setSubmitting(true);

    try {
      const response = await createJadwal(buildPayload(createForm));
      setShowCreate(false);
      setCreateForm({
        ...initialForm,
        ID_PROG_KEAHLIAN: filterJurusan || "",
        ID_KELAS: filterKelas || "",
        TGL_JADWAL: selectedDate,
      });
      alert.success(response?.message || "Data jadwal berhasil ditambahkan.");
      await loadJadwal();
    } catch (error) {
      alert.error(error?.data?.message || error?.message || "Gagal menyimpan data jadwal.");
    } finally {
      setSubmitting(false);
    }
  };

  const requestUpdate = async (event) => {
    event.preventDefault();
    const errors = validateForm(editForm);
    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      return;
    }


    const id = getRowId(selectedRow);
    if (!id) {
      alert.error("Data jadwal tidak valid untuk diupdate.");
      return;
    }

    const confirmed = await alert.confirm({
      title: "Konfirmasi Simpan",
      message: "Apakah Anda yakin ingin menyimpan perubahan data jadwal ini?",
      confirmText: "Ya, simpan",
      cancelText: "Batal",
      confirmClassName: "btn-primary",
    });

    if (!confirmed) return;

    setSubmitting(true);

    try {
      const response = await updateJadwal(id, buildPayload(editForm));
      setShowEdit(false);
      setSelectedRow(null);
      alert.success(response?.message || "Data jadwal berhasil diupdate.");
      await loadJadwal();
    } catch (error) {
      alert.error(error?.data?.message || error?.message || "Gagal menyimpan data jadwal.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    const id = getRowId(selectedRow);
    if (!id) return;

    setSubmitting(true);

    try {
      const response = await deleteJadwal(id, { APPLY_SCOPE: deleteScope });
      setShowDelete(false);
      setSelectedRow(null);
      alert.success(response?.message || "Data jadwal berhasil dihapus.");
      await loadJadwal();

    } catch (error) {
      alert.error(error?.data?.message || error?.message || "Gagal menghapus data jadwal.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectMonthDate = (dateValue) => {
    setSelectedDate(dateValue);
    setViewMode("week");
  };

  const handleNavigate = (direction) => {
    const step = direction === "next" ? 1 : -1;
    const nextDate =
      viewMode === "week"
        ? dayjs(selectedDate).add(step, "week").format("YYYY-MM-DD")
        : dayjs(selectedDate).add(step, "month").format("YYYY-MM-DD");
    setSelectedDate(nextDate);
  };

  return (
    <div className="p-0">
      <section className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-4 shadow-sm md:p-5">
        <JadwalToolbar
          totalMapel={totalMapel}
          viewMode={viewMode}
          selectedDate={selectedDate}
          titleLabel={viewMode === "week" ? weekLabel : monthLabel}
          subtitleLabel={
            viewMode === "week"
              ? `Acuan: ${formatDateLabel(selectedDate)}`
              : `${formatDateLabel(monthGridRange.monthStart, "DD MMM")} - ${formatDateLabel(monthGridRange.monthEnd, "DD MMM YYYY")}`
          }
          onChangeDate={setSelectedDate}
          onChangeViewMode={setViewMode}
          onToday={() => setSelectedDate(today)}
          onPrevious={() => handleNavigate("prev")}
          onNext={() => handleNavigate("next")}
          canCreate={canCreate}
          onCreate={openCreate}
        />

        <div className="mb-4 d-flex flex-wrap align-items-center gap-2">
          <Select
            value={filterJurusan}
            onChange={(event) => setFilterJurusan(event.target.value)}
            className="form-select-sm"
            style={{
              backgroundColor: "var(--color-surface)",
              minWidth: "180px",
              flex: "1 1 180px",
            }}
          >
            <option value="">Semua Program Keahlian</option>
            {jurusanFilterOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select
            value={filterKelas}
            onChange={(event) => setFilterKelas(event.target.value)}
            className="form-select-sm"
            style={{
              backgroundColor: "var(--color-surface)",
              minWidth: "180px",
              flex: "1 1 180px",
            }}
          >
            <option value="">Semua Kelas</option>
            {kelasFilterOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <Select
            value={filterGuru}
            onChange={(event) => setFilterGuru(event.target.value)}
            className="form-select-sm"
            style={{
              backgroundColor: "var(--color-surface)",
              minWidth: "180px",
              flex: "1 1 180px",
            }}
          >
            <option value="">Semua Guru</option>
            {guruFilterOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <SearchInput
            value={keyword}
            onChange={(nextKeyword) => setKeyword(nextKeyword)}
            placeholder="Cari mapel, guru, ruang, kelas..."
            className="flex-shrink-0"
          />
        </div>

        {viewMode === "week" ? (
          <WeekView rows={filteredRows} weekDays={weekDays} onSelectEvent={openDetail} />
        ) : (
          <MonthView
            rows={filteredRows}
            selectedDate={selectedDate}
            onSelectDate={handleSelectMonthDate}
          />
        )}

        {loadingData ? (
          <div className="mt-3 text-sm text-[var(--color-text-low-emphasis)]">
            Memuat data jadwal...
          </div>
        ) : null}
      </section>

      {showCreate ? (
        <CreatePopup
          title="Tambah Data Jadwal"
          fields={createFields}
          values={createForm}
          onFieldChange={updateCreateField}
          onSubmit={requestCreate}
          onClose={() => {
            setShowCreate(false);
            setCreateErrors({});
          }}
          loading={submitting}
          submitLabel="Simpan"
          errors={createErrors}
        />
      ) : null}

      {showEdit ? (
        <EditPopup
          title="Edit Data Jadwal"
          fields={editFields}
          values={editForm}
          onFieldChange={updateEditField}
          onSubmit={requestUpdate}
          onClose={() => {
            setShowEdit(false);
            setEditErrors({});
          }}
          loading={submitting}
          submitLabel="Simpan"
          errors={editErrors}
        />
      ) : null}

      {showDetail ? (
        <DetailPopup
          title="Detail Jadwal Pelajaran"
          rows={[
            { label: "Kelas", value: resolveKelasLabel(selectedRow) },
            { label: "Tanggal", value: formatDateLabel(selectedRow?.TGL_JADWAL) },
            { label: "Hari", value: selectedRow?.HARI_JADWAL || "-" },
            {
              label: "Kategori Mata Pelajaran",
              value: selectedRow?.KATEGORI || selectedRow?.mapel?.KATEGORI_KEJURUAN || "-",
            },
            {
              label: "Mata Pelajaran",
              value: selectedRow?.mapel?.NAMA_MAPEL || selectedRow?.KODE_MAPEL || "-",
            },
            {
              label: "Jam",
              value:
                selectedRow?.JAM_MULAI_MAPEL && selectedRow?.JAM_SELESAI_MAPEL
                  ? `${formatMinutesToLabel(timeToMinutes(selectedRow.JAM_MULAI_MAPEL) || 0)} - ${formatMinutesToLabel(timeToMinutes(selectedRow.JAM_SELESAI_MAPEL) || 0)}`
                  : "-",
            },
            {
              label: "Guru",
              value: selectedRow?.karyawan?.NAMA_KARYAWAN || selectedRow?.NIP_KARYAWAN || "-",
            },
            { label: "Ruang Kelas", value: selectedRow?.RUANGAN_MAPEL || "-" },
          ]}
          onClose={() => setShowDetail(false)}
          primaryAction={
            canEdit
              ? {
                label: "Edit",
                onClick: () => {
                  setShowDetail(false);
                  openEdit(selectedRow);
                },
              }
              : undefined
          }
          secondaryAction={
            canDelete
              ? {
                label: "Hapus",
                onClick: () => {
                  setShowDetail(false);
                  openDelete(selectedRow);
                },
              }
              : undefined
          }
        />
      ) : null}

      {showDelete ? (
        selectedRow?.IS_REPEAT ? (
          <RepeatDeletePopup
            title="Hapus Jadwal Berulang"
            message={`Apakah Anda yakin ingin menghapus jadwal ${selectedRow?.mapel?.NAMA_MAPEL || selectedRow?.KODE_MAPEL || ""}?`}
            scope={deleteScope}
            onChangeScope={setDeleteScope}
            onClose={() => setShowDelete(false)}
            onConfirm={handleDelete}
            loading={submitting}
          />
        ) : (
          <DeletePopup
            title="Konfirmasi Hapus"
            message={`Apakah Anda yakin ingin menghapus jadwal ${selectedRow?.mapel?.NAMA_MAPEL || selectedRow?.KODE_MAPEL || ""}?`}
            onClose={() => setShowDelete(false)}
            onConfirm={handleDelete}
            loading={submitting}
          />
        )
      ) : null}
    </div>
  );
}

export default JadwalPage;
