import AdminDashboard from "./AdminDashboard";
import BendaharaDashboard from "./BendaharaDashboard";
import GuruDashboard from "./GuruDashboard";
import { useAuth } from "../../../../../hooks/sarpras/useAuth";

const dayName = () => {
  const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const now = new Date();
  const d = days[now.getDay()];
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ][now.getMonth()];
  return `${d}, ${dd} ${mm} ${now.getFullYear()}`;
};

export default function Dashboard() {
  const { roleCode, user, loading } = useAuth();

  if (loading) {
    return (
      <section className="card shadow-sm border-0 mb-3 p-3" style={{ padding: 32 }}>
        <div style={{ color: "var(--text-muted)" }}>Memuat sesi pengguna...</div>
      </section>
    );
  }

  const greetingName = user?.NAMA_KARYAWAN || "Pengguna";

  if (roleCode === 'g') {
    const title = `Selamat datang Guru, ${greetingName} — ${dayName()}`;
    return <GuruDashboard userTitle={title} />;
  }

  if (roleCode === 'b') {
    const title = `Selamat datang Bendahara, ${greetingName} — ${dayName()}`;
    return <BendaharaDashboard userTitle={title} />;
  }

  // Admin (a), Koor Sarpras (s), Kepala Sekolah (ks), Super Admin (sys)
  const title = `Selamat datang, ${greetingName} — ${dayName()}`;
  return <AdminDashboard userTitle={title} />;
}
