import { useEffect, useMemo, useState, useCallback } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { ArrowLeft, Save } from "lucide-react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import DataTable from "../../../components/ui/DataTable.jsx";
import Button from "../../../components/ui/Button.jsx";
import AttendanceAiUploaderCard from "../../../components/kurikulum/AttendanceAiUploaderCard.jsx";
import {
  fetchJadwalPresensiGuruById,
  fetchSiswaPresensiJadwal,
  updateSiswaPresensiJadwal,
} from "../../../api/kurikulum/apiJadwal.js";

const initialForm = {
  TGL_JADWAL: "",
  RUANGAN_MAPEL: "",
  JAM_MULAI_MAPEL: "",
  JAM_SELESAI_MAPEL: "",
};

const statusOptions = ["Hadir", "Izin", "Sakit", "Alpha"];

const statusColorClass = {
  Hadir: "border-emerald-200 bg-emerald-50 text-emerald-700",
  Izin: "border-yellow-200 bg-yellow-50 text-yellow-700",
  Sakit: "border-orange-200 bg-orange-50 text-orange-700",
  Alpha: "border-red-200 bg-red-50 text-red-700",
};

function normalizeDateInput(value) {
  if (!value) return "";
  return String(value).split(" ")[0];
}

function UbahPresensi() {
  const { user } = useAuth();
  const alert = useAlert();
  const navigate = useNavigate();
  const location = useLocation();
  const { kodeMapel, idKelas, idJadwal } = useParams();

  const userMenus = useMemo(
    () => (user && Array.isArray(user.menus) ? user.menus.map((m) => m?.nama_menu).filter(Boolean) : []),
    [user]
  );

  const canView = userMenus.includes("presensi_siswa_read");
  const canUpdatePresensi = userMenus.includes("presensi_siswa_update");

  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);

  const [scheduleData, setScheduleData] = useState(null);
  const [siswaRows, setSiswaRows] = useState([]);
  const [studentStatusOverrides, setStudentStatusOverrides] = useState({});

  const selectedMapel = location.state?.mapel || null;
  const selectedKelas = location.state?.kelas || null;

  const loadData = useCallback(async () => {
    if (!canView || !idJadwal) return;
    setLoadingSchedule(true);
    setLoadingStudents(true);
    try {
      const scheduleRes = await fetchJadwalPresensiGuruById(idJadwal);
      setScheduleData(scheduleRes?.data || null);

      const siswaRes = await fetchSiswaPresensiJadwal(idJadwal);
      setSiswaRows(Array.isArray(siswaRes?.data) ? siswaRes.data : []);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal memuat data presensi.");
    } finally {
      setLoadingSchedule(false);
      setLoadingStudents(false);
    }
  }, [canView, idJadwal, alert]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadData();
    });
  }, [loadData]);

  const formValues = useMemo(() => {
    if (!scheduleData) return initialForm;

    return {
      TGL_JADWAL: normalizeDateInput(scheduleData.TGL_JADWAL),
      RUANGAN_MAPEL: scheduleData.RUANGAN_MAPEL || "",
      JAM_MULAI_MAPEL: scheduleData.JAM_MULAI_MAPEL?.slice(0, 5) || "",
      JAM_SELESAI_MAPEL: scheduleData.JAM_SELESAI_MAPEL?.slice(0, 5) || "",
    };
  }, [scheduleData]);

  const loadedStudentStatuses = useMemo(
    () =>
      siswaRows.reduce((accumulator, item) => {
        accumulator[item.ID_SISWA_KELAS] = item.STATUS_PRESENSI_SISWA || "Hadir";
        return accumulator;
      }, {}),
    [siswaRows],
  );

  const studentStatuses = useMemo(
    () => ({ ...loadedStudentStatuses, ...studentStatusOverrides }),
    [loadedStudentStatuses, studentStatusOverrides],
  );

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!canUpdatePresensi) {
      alert.warning("Akses simpan presensi tidak tersedia.");
      return;
    }

    if (!siswaRows.length) {
      alert.warning("Daftar siswa belum tersedia untuk disimpan.");
      return;
    }

    const confirmed = await alert.confirm({
      title: "Simpan Presensi",
      message: "Apakah Anda yakin ingin menyimpan data presensi ini?",
      confirmText: "Ya, Simpan",
    });
    if (!confirmed) return;

    setSaving(true);
    const presensiPayload = {
      presensi: siswaRows.map((item) => ({
        ID_SISWA_KELAS: item.ID_SISWA_KELAS,
        STATUS_PRESENSI_SISWA: studentStatuses[item.ID_SISWA_KELAS] || "Hadir",
      })),
    };

    try {
      await updateSiswaPresensiJadwal(idJadwal, presensiPayload);
      alert.success("Berhasil menyimpan presensi siswa.");
      navigate(`/kurikulum/presensi/mapel/${kodeMapel}/kelas/${idKelas}`, {
        state: {
          mapel: selectedMapel,
          kelas: selectedKelas,
        },
      });
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal menyimpan presensi siswa.");
    } finally {
      setSaving(false);
    }
  };

  const handleApplyDetectedStatuses = (mappedStatuses) => {
    setStudentStatusOverrides((previous) => ({
      ...previous,
      ...mappedStatuses,
    }));
  };
  
  const studentTableRows = siswaRows.map((item, index) => ({
    no: index + 1,
    id: item.ID_SISWA_KELAS,
    nisn: item.NISN_SISWA || "-",
    nama: item.NAMA_SISWA_TETAP || "-",
    noHp: item.NO_HP_SISWA || "-",
    status: studentStatuses[item.ID_SISWA_KELAS] || "Hadir",
    raw: item,
  }));

  const studentColumns = [
    { key: "no", label: "No", align: "center" },
    { key: "nisn", label: "NISN" },
    { key: "nama", label: "Nama Siswa" },
    { key: "noHp", label: "No HP" },
    {
      key: "status",
      label: "Status Presensi",
      render: (_, rowData) => (
        <select
          value={rowData.status}
          onChange={(event) =>
            setStudentStatusOverrides((previous) => ({
              ...previous,
              [rowData.raw.ID_SISWA_KELAS]: event.target.value,
            }))
          }
          className={`h-9 rounded-md border px-2 text-xs font-semibold outline-none focus:ring-2 focus:ring-[var(--brand-primary-500)]/30 ${
            statusColorClass[rowData.status] || "border-slate-200 bg-white text-slate-700"
          }`}
        >
          {statusOptions.map((option) => (
            <option key={option} value={option} className={statusColorClass[option]}>
              {option}
            </option>
          ))}
        </select>
      ),
    },
  ];

  return (
    <div className="p-3">


      <div className="mb-4 flex items-center justify-between gap-3">
        <Button
          type="button"
          onClick={() =>
            navigate(`/kurikulum/presensi/mapel/${kodeMapel}/kelas/${idKelas}`, {
              state: { mapel: selectedMapel, kelas: selectedKelas },
            })
          }
          variant="secondary"
          className="d-flex align-items-center gap-1.5"
        >
          <ArrowLeft size={16} />
          Kembali
        </Button>

        <Button
          type="submit"
          form="ubah-presensi-form"
          disabled={loadingSchedule || loadingStudents || saving}
          className="d-flex align-items-center gap-1.5"
        >
          <Save size={16} />
          {saving ? "Menyimpan..." : "Simpan Presensi"}
        </Button>
      </div>

      {/* <div className="grid grid-cols-1 gap-4 lg:grid-cols-[380px_1fr]"> */}
        {/* <AttendanceAiUploaderCard
          jadwalId={idJadwal}
          canUpdatePresensi={canUpdatePresensi}
          onApplyDetectedStatuses={handleApplyDetectedStatuses}
          onResetAas={() => {}}
        /> */}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 text-start">
            <h5 className="font-semibold text-slate-800">Detail Jadwal</h5>
            <p className="text-sm text-slate-500">
              Informasi jadwal pelajaran (hanya untuk dibaca).
            </p>
          </div>

          <form id="ubah-presensi-form" onSubmit={handleSubmit} className="row g-3">
            <div className="col-md-6 text-start">
              <label className="form-label text-slate-600 font-medium small">Tanggal</label>
              <input
                type="date"
                value={formValues.TGL_JADWAL}
                disabled
                className="form-control"
              />
            </div>

            <div className="col-md-6 text-start">
              <label className="form-label text-slate-600 font-medium small">Ruangan</label>
              <input
                type="text"
                value={formValues.RUANGAN_MAPEL}
                disabled
                className="form-control"
              />
            </div>

            <div className="col-md-6 text-start">
              <label className="form-label text-slate-600 font-medium small">Jam Mulai</label>
              <input
                type="time"
                value={formValues.JAM_MULAI_MAPEL}
                disabled
                className="form-control"
              />
            </div>

            <div className="col-md-6 text-start">
              <label className="form-label text-slate-600 font-medium small">Jam Selesai</label>
              <input
                type="time"
                value={formValues.JAM_SELESAI_MAPEL}
                disabled
                className="form-control"
              />
            </div>
          </form>
        </section>
      {/* </div> */}

      <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 text-start">
          <h5 className="font-semibold text-slate-800">Daftar Siswa</h5>
          <p className="text-sm text-slate-500">
            Pilih status kehadiran setiap siswa. Status bawaan adalah Hadir.
          </p>
        </div>

        <DataTable
          columns={studentColumns}
          data={studentTableRows}
          loading={loadingStudents || saving}
          emptyText="Data siswa pada kelas ini tidak tersedia."
        />
      </section>
    </div>
  );
}

export default UbahPresensi;
