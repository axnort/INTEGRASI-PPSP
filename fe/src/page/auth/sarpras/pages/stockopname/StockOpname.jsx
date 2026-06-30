import { useEffect, useMemo, useState } from "react";
import api from "../../../../../api/sarpras/axiosInstance";
import Swal from "sweetalert2";
import DataTable from "../../../../../components/ui/DataTable";


const makeSarprasIcon = (symbol) => function SarprasIcon({ size = 18, color = "currentColor" }) {
  return (
    <span
      aria-hidden="true"
      style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: size, height: size, color, fontSize: Math.max(14, Number(size) - 2), lineHeight: 1 }}
    >
      {symbol}
    </span>
  );
};

const LuSave = makeSarprasIcon("💾");
const LuPackageOpen = makeSarprasIcon("📦");

const KONDISI_OPT = ["Baik", "Rusak", "Hilang"];
// Status yang tidak boleh di-stock opname karena sedang dalam proses penjualan
const STATUS_PENJUALAN = ["Menunggu Konfirmasi", "Dikonfirmasi", "Dijual", "Terjual"];

export default function StockOpname() {
  const [data, setData] = useState([]);
  const [inventaris, setInventaris] = useState([]);
  const [ruangan, setRuangan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRuang, setSelectedRuang] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [formState, setFormState] = useState({});

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [invRes, ruaRes] = await Promise.all([
        api.get("/mst-inventaris"),
        api.get("/mst-ruang")
      ]);
      setInventaris((Array.isArray(invRes.data) ? invRes.data : []).filter(i => !i.IS_DELETE));
      setRuangan(Array.isArray(ruaRes.data) ? ruaRes.data : []);
    } catch {
      showMsg("Gagal memuat data.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const showMsg = (t, type = "success") => {
    setMsg({ text: t, type });
    setTimeout(() => setMsg({ text: "", type: "" }), 3000);
  };

  const handleSelectRuang = (newRuang) => {
    setSelectedRuang(newRuang);

    const selectedRoomObj = ruangan.find(r => String(r.ID_RUANG) === String(newRuang));
    const isGudang = selectedRoomObj && selectedRoomObj.NAMA_RUANG.toLowerCase().includes("gudang");

    let itemsInRoom = [];
    if (newRuang) {
      itemsInRoom = inventaris.filter(i =>
        !STATUS_PENJUALAN.includes(i.STATUS_INV) &&
        (String(i.ID_RUANG_AKTIF) === String(newRuang) || (isGudang && !i.ID_RUANG_AKTIF))
      );
    }

    const initForm = {};
    const today = new Date().toISOString().slice(0, 10);

    itemsInRoom.forEach(item => {
      initForm[item.ID_INVENTARIS] = {
        KONDISI_AKTUAL: item.KONDISI_TERAKHIR_INV || "Baik",
        TINDAK_LANJUT: "",
        TGL_STOCK_OPNAME: today
      };
    });
    setFormState(initForm);
  };

  const handleChangeForm = (id, field, value) => {
    setFormState(prev => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: value
      }
    }));
  };

  const handleSubmit = async () => {
    const result = await Swal.fire({
      title: "Simpan Stock Opname?",
      text: "Data pengecekan aset di ruangan ini akan disimpan ke riwayat sistem.",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#2563EB",
      cancelButtonColor: "#64748B",
      confirmButtonText: "Ya, Simpan",
      cancelButtonText: "Batal",
      borderRadius: "16px",
    });

    if (!result.isConfirmed) return;

    try {
      setSubmitting(true);
      const selectedRoomObj = ruangan.find(r => String(r.ID_RUANG) === String(selectedRuang));
      const isGudang = selectedRoomObj && selectedRoomObj.NAMA_RUANG.toLowerCase().includes("gudang");

      let itemsInRoom = [];
      if (selectedRuang) {
        itemsInRoom = inventaris.filter(i =>
          !STATUS_PENJUALAN.includes(i.STATUS_INV) &&
          (String(i.ID_RUANG_AKTIF) === String(selectedRuang) || (isGudang && !i.ID_RUANG_AKTIF))
        );
      }

      let successCount = 0;

      for (const item of itemsInRoom) {
        const formData = formState[item.ID_INVENTARIS];
        if (!formData) continue;

        // Hapus pengecekan 'continue' agar semua barang di ruangan ini tercatat sudah dicek hari ini
        // Meskipun tidak ada perubahan status aktual, barang tetap dicatat dengan status lama
        // if (!formData.TINDAK_LANJUT.trim() && formData.KONDISI_AKTUAL === item.KONDISI_TERAKHIR_INV) {
        //     continue;
        // }

        const payload = {
          ID_INVENTARIS: item.ID_INVENTARIS,
          TGL_STOCK_OPNAME: formData.TGL_STOCK_OPNAME, // otomatis terisi hari ini
          KONDISI_AKTUAL: formData.KONDISI_AKTUAL,
          KONDISI_DI_SISTEM: item.KONDISI_TERAKHIR_INV || "",
          TINDAK_LANJUT: formData.TINDAK_LANJUT || "Sesuai kondisi.",
          NAMA_RUANG: selectedRoomObj?.NAMA_RUANG || ""
        };

        await api.post("/tr-stock-opname/create", payload);
        successCount++;
      }

      showMsg(`Berhasil menyimpan ${successCount} data stock opname.`);

      await fetchAll();

      setFormState(prev => {
        const next = { ...prev };
        for (const id in next) {
          next[id].TINDAK_LANJUT = "";
        }
        return next;
      });

    } catch (err) {
      showMsg(err.response?.data?.message || "Gagal menyimpan data.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedRoomObj = ruangan.find(r => String(r.ID_RUANG) === String(selectedRuang));
  const isGudang = selectedRoomObj && selectedRoomObj.NAMA_RUANG.toLowerCase().includes("gudang");

  let itemsToShow = [];
  if (selectedRuang) {
    itemsToShow = inventaris.filter(i =>
      !STATUS_PENJUALAN.includes(i.STATUS_INV) &&
      (String(i.ID_RUANG_AKTIF) === String(selectedRuang) || (isGudang && !i.ID_RUANG_AKTIF))
    );
  }

  const roomOptions = useMemo(() => ruangan.map((r) => {
    const isGudangRoom = r.NAMA_RUANG.toLowerCase().includes("gudang");
    const assetCount = inventaris.filter(i =>
      !STATUS_PENJUALAN.includes(i.STATUS_INV) &&
      (String(i.ID_RUANG_AKTIF) === String(r.ID_RUANG) || (isGudangRoom && !i.ID_RUANG_AKTIF))
    ).length;
    return { ...r, assetCount };
  }), [ruangan, inventaris]);

  const stockColumns = [
    {
      key: "kode",
      label: "ID / Kode",
      render: (_, item) => <span className="fw-semibold">{item.KODE_INVENTARIS || item.ID_INVENTARIS}</span>,
    },
    { key: "NAMA_INVENTARIS", label: "Nama Aset" },
    {
      key: "KONDISI_TERAKHIR_INV",
      label: "Kondisi Sistem",
      align: "center",
      render: (value) => {
        const variant = value === "Baik" ? "success" : value === "Rusak" ? "warning" : value === "Hilang" ? "danger" : "secondary";
        return <span className={`badge text-bg-${variant}`}>{value || "-"}</span>;
      },
    },
    {
      key: "KONDISI_AKTUAL",
      label: "Kondisi Aktual",
      render: (_, item) => {
        const form = formState[item.ID_INVENTARIS] || {};
        return (
          <select
            className="form-select form-select-sm"
            value={form.KONDISI_AKTUAL || "Baik"}
            onChange={(e) => handleChangeForm(item.ID_INVENTARIS, "KONDISI_AKTUAL", e.target.value)}
          >
            {KONDISI_OPT.map(k => <option key={k} value={k}>{k}</option>)}
          </select>
        );
      },
    },
    {
      key: "TINDAK_LANJUT",
      label: "Tindak Lanjut",
      render: (_, item) => {
        const form = formState[item.ID_INVENTARIS] || {};
        return (
          <input
            type="text"
            className="form-control form-control-sm"
            value={form.TINDAK_LANJUT || ""}
            onChange={(e) => handleChangeForm(item.ID_INVENTARIS, "TINDAK_LANJUT", e.target.value)}
            placeholder="Catatan perbaikan/keterangan..."
          />
        );
      },
    },
  ];
  const getBadgeStyle = (k) => {
    if (k === "Baik") return { background: "#e1f5ee", color: "#085041" };
    if (k === "Rusak") return { background: "#faeeda", color: "#633806" };
    if (k === "Hilang") return { background: "#fcebeb", color: "#791f1f" };
    return { background: "#f1efe8", color: "#5f5e5a" };
  };

  return (
    <div className="d-grid gap-4">
      {msg.text && (
        <div className={`alert ${msg.type === "error" ? "alert-danger" : "alert-success"}`}>{msg.text}</div>
      )}

      <div className="card shadow-sm border-0 p-3">
        <div className="row g-3 align-items-end">
          <div className="col-12 col-lg-6">
            <label className="form-label fw-semibold">Pilih Ruangan</label>
            <select className="form-select" value={selectedRuang} onChange={(e) => handleSelectRuang(e.target.value)}>
              <option value="">Pilih ruangan untuk stock opname</option>
              {roomOptions.map(r => (
                <option key={r.ID_RUANG} value={r.ID_RUANG}>{r.NAMA_RUANG} - {r.assetCount} aset</option>
              ))}
            </select>
          </div>
          <div className="col-12 col-lg-6 d-flex flex-wrap justify-content-lg-end gap-2">
            <span className="badge text-bg-light border p-2">Tanggal: {new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</span>
            <span className="badge text-bg-primary p-2">{itemsToShow.length} Aset</span>
          </div>
        </div>
      </div>

      {selectedRuang && (
        <DataTable
          title={`Daftar Aset di ${selectedRoomObj ? selectedRoomObj.NAMA_RUANG : "Ruangan"}`}
          columns={stockColumns}
          data={itemsToShow}
          loading={loading}
          emptyText="Tidak ada aset di ruangan ini."
          headerActions={itemsToShow.length > 0 && (
            <button type="button" className="btn btn-sm btn-primary" onClick={handleSubmit} disabled={submitting}>
              {submitting ? "Sedang Menyimpan..." : "Simpan Pengecekan"}
            </button>
          )}
        />
      )}
    </div>
  );
}
