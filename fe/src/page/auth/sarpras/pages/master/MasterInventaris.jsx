import { useEffect, useState, useMemo, useRef } from "react";
import api from "../../../../../api/sarpras/axiosInstance";
import { useAuth } from "../../../../../hooks/sarpras/useAuth";
import Button from "../../../../../components/ui/Button.jsx";
import DataTable from "../../../../../components/ui/DataTable.jsx";
import SearchInput from "../../../../../components/ui/SearchInput.jsx";
import FormInput from "../../../../../components/ui/FormInput.jsx";
import FormSelect from "../../../../../components/ui/FormSelect.jsx";
import FormTextarea from "../../../../../components/ui/FormTextarea.jsx";
import Badge from "../../../../../components/ui/Badge.jsx";
import ActionMenu from "../../../../../components/ActionMenu.jsx";
import { ButtonAdd, ButtonEdit, ButtonDelete, ButtonView } from "../../../../../components/ui/Buttons.jsx";

const KONDISI_OPT = ["Baik", "Rusak"];
const STATUS_OPT = ["Tersedia", "Dijual", "Terjual", "Dalam Perbaikan", "Dipinjam", "Tidak Tersedia"];
const emptyForm = { ID_KAT_BARANG: "", NAMA_INVENTARIS: "", NILAI_INVENTARIS: "", TGL_BELI_INV: "", MEREK_INV: "", NO_SERI_INV: "", DIMENSI_INV: "", KETERANGAN_INV: "", KONDISI_TERAKHIR_INV: "Baik", STATUS_INV: "Tersedia", TGL_HABIS_GARANSI: "", ID_RUANG: "" };

const SEARCH_COLUMNS = [
  { key: "ALL", label: "Semua Kolom" },
  { key: "KODE_INVENTARIS", label: "Kode" },
  { key: "NAMA_INVENTARIS", label: "Nama" },
  { key: "KATEGORI", label: "Kategori" },
  { key: "MEREK_INV", label: "Merek" },
  { key: "NILAI_INVENTARIS", label: "Harga" },
  { key: "KONDISI_TERAKHIR_INV", label: "Kondisi" },
];

const toDatetimeInputValue = value => {
  if (!value) return "";
  const normalized = String(value).replace(" ", "T");
  return normalized.slice(0, 16);
};

const toApiDatetimeValue = value => {
  if (!value) return "";
  if (value.includes("T")) return `${value.replace("T", " ")}:00`;
  return value;
};

const getAssetDetailUrl = kode => {
  const baseUrl = (import.meta.env.VITE_PUBLIC_APP_URL || import.meta.env.VITE_APP_URL || window.location.origin).replace(/\/$/, "");
  return `${baseUrl}/sarpras/qr/inventaris/${encodeURIComponent(kode)}`;
};

function QRModal({ item, onClose }) {
  const kode = item.KODE_INVENTARIS || item.ID_INVENTARIS || "inventaris";
  const detailUrl = getAssetDetailUrl(kode);
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(detailUrl)}`;
  const downloadUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(detailUrl)}`;

  return (
    <div className="modal fade show d-block" style={{ zIndex: 2000, background: "rgba(0,0,0,.45)", overflowY: "auto" }} onClick={onClose}>
      <div className="modal-dialog modal-dialog-centered" style={{ maxWidth: 380 }} onClick={e => e.stopPropagation()}>
        <div className="modal-content border-0 shadow">
          <div className="modal-header bg-primary text-white">
            <h5 className="modal-title">QR Code Inventaris</h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose} aria-label="Tutup"></button>
          </div>
          <div className="modal-body text-center">
            <div style={{ marginBottom: 12 }}>
              <img src={qrUrl} alt="QR Code" style={{ width: 200, height: 200, borderRadius: 8, border: "1px solid #e2e8f0" }} />
            </div>
            <div style={{ fontWeight: 700, fontSize: 15, color: "#1a2947" }}>{kode}</div>
            <div style={{ fontSize: 13, color: "#64748b", marginBottom: 16 }}>{item.NAMA_INVENTARIS}</div>
            <div style={{ textAlign: "left", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 10, fontSize: 12, color: "#334155", overflowWrap: "anywhere", marginBottom: 14 }}>{detailUrl}</div>
            <a href={downloadUrl} download={`qr-${kode}.png`} target="_blank" rel="noreferrer" className="btn btn-sm btn-primary">Unduh QR Code</a>
          </div>
        </div>
      </div>
    </div>
  );
}

function FotoModal({ foto, nama, onClose }) {
  if (!foto) return null;

  return (
    <div className="modal fade show d-block" style={{ zIndex: 2000, background: "rgba(0,0,0,.45)", overflowY: "auto" }} onClick={onClose}>
      <div className="modal-dialog modal-dialog-centered modal-lg" onClick={e => e.stopPropagation()}>
        <div className="modal-content border-0 shadow">
          <div className="modal-header bg-primary text-white">
            <h5 className="modal-title">Foto Aset</h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose} aria-label="Tutup"></button>
          </div>
          <div className="modal-body text-center">
            <img
              src={foto}
              alt={nama || "Foto aset"}
              className="img-fluid rounded border"
              style={{
                maxHeight: "70vh",
                objectFit: "contain",
              }}
            />
          </div>
          <div className="modal-footer justify-content-center">
            <strong>
              {nama}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MasterInventaris() {
  const { roleCode, menus } = useAuth();
  const isBendahara = roleCode === 'b';
  const userMenuNames = Array.isArray(menus) ? menus.map(m => m.nama_menu) : [];
  const hasPenjualanAccess = userMenuNames.includes("sarpras_penjualan_read");

  const [data, setData] = useState([]);
  const [penjualanList, setPenjualanList] = useState([]);
  const [kategoriList, setKategoriList] = useState([]);
  const [ruanganList, setRuanganList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchColumn, setSearchColumn] = useState("ALL");

  const [filterKondisi, setFilterKondisi] = useState("Semua");
  const [filterStatus, setFilterStatus] = useState("Semua");
  const [filterKategori, setFilterKategori] = useState("Semua");
  const [sortBy, setSortBy] = useState("kode");
  const [previewFoto, setPreviewFoto] = useState(null);
  const [previewNota, setPreviewNota] = useState(null);

  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });

  const [showForm, setShowForm] = useState(false);
  const [fotoFile, setFotoFile] = useState(null);
  const [qrItem, setQrItem] = useState(null);
  const fileRef = useRef();

  const [showHapusFotoConfirm, setShowHapusFotoConfirm] = useState(false);
  const [selectedHapusFotoId, setSelectedHapusFotoId] = useState(null);

  const [showEditFotoModal, setShowEditFotoModal] = useState(false);
  const [selectedEditFotoItem, setSelectedEditFotoItem] = useState(null);
  const [editFotoFile, setEditFotoFile] = useState(null);
  const editFotoRef = useRef();

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedDeleteId, setSelectedDeleteId] = useState(null);
  const [deleteReason, setDeleteReason] = useState("");

  const [formErrors, setFormErrors] = useState({});
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const promises = [
        api.get("/mst-inventaris"),
        hasPenjualanAccess ? api.get("/tr-penghapusan-inventaris") : Promise.resolve({ data: [] }),
        api.get("/ref-kategori-barang"),
        api.get("/dropdown/ruangan")
      ];

      const [invRes, penjualanRes, katRes, ruangRes] = await Promise.all(promises);

      setData(Array.isArray(invRes.data) ? invRes.data : []);
      setPenjualanList(Array.isArray(penjualanRes.data) ? penjualanRes.data : []);
      setKategoriList(Array.isArray(katRes.data) ? katRes.data : []);
      setRuanganList(Array.isArray(ruangRes.data?.data) ? ruangRes.data.data : []);
    } catch { showMsg("Gagal memuat data.", "error"); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const showMsg = (text, type = "success") => { setMsg({ text, type }); setTimeout(() => setMsg({ text: "", type: "" }), 3500); };

  const generateKode = (katId) => {
    const kat = kategoriList.find(k => k.ID_KAT_BARANG == katId);
    const prefix = kat ? kat.NAMA_KAT_BARANG.slice(0, 3).toUpperCase() : "INV";
    const existing = data.filter(d => d.KODE_INVENTARIS?.startsWith(prefix)).length;
    return `${prefix}-${String(existing + 1).padStart(4, "0")}`;
  };

  const openCreate = () => { setEditId(null); setForm(emptyForm); setFotoFile(null); setShowForm(true); };
  const openEdit = d => {
    setEditId(d.ID_INVENTARIS);
    setForm({
      ID_KAT_BARANG: d.ID_KAT_BARANG || "",
      NAMA_INVENTARIS: d.NAMA_INVENTARIS || "",
      NILAI_INVENTARIS: d.NILAI_INVENTARIS || "",
      TGL_BELI_INV: toDatetimeInputValue(d.TGL_BELI_INV),
      MEREK_INV: d.MEREK_INV || "",
      NO_SERI_INV: d.NO_SERI_INV || "",
      DIMENSI_INV: d.DIMENSI_INV || "",
      KETERANGAN_INV: d.KETERANGAN_INV || "",
      KONDISI_TERAKHIR_INV: d.KONDISI_TERAKHIR_INV || "Baik",
      STATUS_INV: d.STATUS_INV || "Tersedia",
      TGL_HABIS_GARANSI: toDatetimeInputValue(d.TGL_HABIS_GARANSI),
      ID_RUANG: d.ID_RUANG_AKTIF ? String(d.ID_RUANG_AKTIF) : "",
    });
    setFotoFile(null); setShowForm(true);
  };

  function RequiredLabel({ children }) {
    return (
      <label>
        {children} <span style={{ color: "#dc2626" }}>*</span>
      </label>
    );
  }

  function FieldError({ message }) {
    if (!message) return null;

    return (
      <div style={{ color: "#dc2626", fontSize: 12, marginTop: 5 }}>
        {message}
      </div>
    );
  }

  const validateInventarisForm = () => {
    const errors = {};

    if (!form.ID_KAT_BARANG) {
      errors.ID_KAT_BARANG = "Kategori wajib dipilih.";
    }

    if (!form.NAMA_INVENTARIS.trim()) {
      errors.NAMA_INVENTARIS = "Nama inventaris wajib diisi.";
    }

    if (form.NILAI_INVENTARIS === "" || Number(form.NILAI_INVENTARIS) <= 0) {
      errors.NILAI_INVENTARIS = "Harga wajib diisi dan harus lebih dari 0.";
    }

    if (!form.TGL_BELI_INV) {
      errors.TGL_BELI_INV = "Tanggal beli wajib diisi.";
    }

    if (!form.KETERANGAN_INV.trim()) {
      errors.KETERANGAN_INV = "Keterangan wajib diisi.";
    }

    setFormErrors(errors);

    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async e => {
    e.preventDefault();

    if (!validateInventarisForm()) {
      showMsg("Harap lengkapi field yang wajib diisi.", "error");
      return;
    }

    setShowSubmitConfirm(true);
  };

  const confirmSubmitInventaris = async () => {
    try {
      setSubmitting(true);

      const fd = new FormData();
      const kode = editId ? undefined : generateKode(form.ID_KAT_BARANG);

      const payload = {
        ...form,
        STATUS_INV: editId ? form.STATUS_INV : "Tersedia",
        TGL_BELI_INV: toApiDatetimeValue(form.TGL_BELI_INV),
        TGL_HABIS_GARANSI: toApiDatetimeValue(form.TGL_HABIS_GARANSI),
        IS_DELETE: 0,
        ...(kode ? { KODE_INVENTARIS: kode } : {}),
      };

      Object.entries(payload).forEach(([k, v]) => {
        if (v !== "") fd.append(k, v);
      });

      if (fotoFile) fd.append("FOTO_BARANG", fotoFile);

      if (editId) {
        await api.post(`/mst-inventaris/update/${editId}`, fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } else {
        await api.post("/mst-inventaris/create", fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      showMsg(editId ? "Inventaris berhasil diperbarui." : "Inventaris berhasil ditambahkan.");
      setShowSubmitConfirm(false);
      setShowForm(false);
      setForm(emptyForm);
      setFormErrors({});
      setFotoFile(null);
      fetchData();
    } catch (err) {
      let errMsg = "Gagal menyimpan data.";

      if (err.response?.data?.errors) {
        errMsg = Object.values(err.response.data.errors)[0][0];
      } else if (err.response?.data?.message) {
        errMsg = err.response.data.message;
      }

      showMsg(errMsg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = id => {
    setSelectedDeleteId(id);
    setDeleteReason("");
    setShowDeleteConfirm(true);
  };

  const confirmDeleteInventaris = async () => {
    if (!selectedDeleteId) return;

    if (!deleteReason.trim()) {
      showMsg("Keterangan alasan penghapusan wajib diisi.", "error");
      return;
    }

    try {
      await api.delete(`/mst-inventaris/delete/${selectedDeleteId}`, {
        data: {
          STATUS_INV: "Tidak Tersedia",
          KETERANGAN_HAPUS_INV: deleteReason.trim(),
        },
      });

      showMsg("Inventaris berhasil dinonaktifkan.");
      fetchData();
    } catch (err) {
      showMsg(
        err.response?.data?.message || "Gagal menghapus inventaris.",
        "error"
      );
    } finally {
      setShowDeleteConfirm(false);
      setSelectedDeleteId(null);
      setDeleteReason("");
    }
  };

  const handleHapusFoto = id => {
    setSelectedHapusFotoId(id);
    setShowHapusFotoConfirm(true);
  };

  const confirmHapusFoto = async () => {
    if (!selectedHapusFotoId) return;

    try {
      await api.delete(`/mst-inventaris/${selectedHapusFotoId}/hapus-foto`);
      showMsg("Foto berhasil dihapus.");
      fetchData();
    } catch (err) {
      showMsg(err.response?.data?.message || "Gagal menghapus foto.", "error");
    } finally {
      setShowHapusFotoConfirm(false);
      setSelectedHapusFotoId(null);
    }
  };

  const handleEditFoto = (item) => {
    setSelectedEditFotoItem(item);
    setEditFotoFile(null);
    setShowEditFotoModal(true);

    if (editFotoRef.current) {
      editFotoRef.current.value = "";
    }
  };

  const confirmEditFoto = async () => {
    if (!selectedEditFotoItem) return;

    if (!editFotoFile) {
      showMsg("Foto baru wajib dipilih.", "error");
      return;
    }

    try {
      const fd = new FormData();
      fd.append("FOTO_BARANG", editFotoFile);

      await api.post(
        `/mst-inventaris/update/${selectedEditFotoItem.ID_INVENTARIS}`,
        fd,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );

      showMsg("Foto aset berhasil diperbarui.");
      setShowEditFotoModal(false);
      setSelectedEditFotoItem(null);
      setEditFotoFile(null);
      fetchData();
    } catch (err) {
      showMsg(err.response?.data?.message || "Gagal memperbarui foto.", "error");
    }
  };

  const handleRequestLeaveForm = () => {
    setShowLeaveConfirm(true);
  };

  const confirmLeaveForm = () => {
    setShowLeaveConfirm(false);
    setShowForm(false);
    setEditId(null);
    setForm(emptyForm);
    setFormErrors({});
    setFotoFile(null);
  };

  const kategoriFilterOptions = useMemo(() => {
    return [
      "Semua",
      ...kategoriList
        .map(k => k.NAMA_KAT_BARANG)
        .filter(Boolean)
    ];
  }, [kategoriList]);

  const STATUS_PENJUALAN = ["Menunggu Konfirmasi", "Dikonfirmasi", "Ditolak", "Dijual", "Terjual"];

  const filtered = useMemo(() => {
    const result = data.filter(d => {
      // Barang dalam proses penjualan tetap muncul, hanya tombol aksinya yang disembunyikan

      const kw = search.toLowerCase();
      const kat = kategoriList.find(k => k.ID_KAT_BARANG === d.ID_KAT_BARANG);
      const katName = kat?.NAMA_KAT_BARANG || "";

      let matchSearch = true;

      if (kw) {
        if (searchColumn === "ALL") {
          const source = [
            d.KODE_INVENTARIS,
            d.NAMA_INVENTARIS,
            katName,
            d.MEREK_INV,
            d.KONDISI_TERAKHIR_INV,
            String(d.ID_INVENTARIS),
          ]
            .map(x => String(x ?? "").toLowerCase())
            .join(" ");

          matchSearch = source.includes(kw);
        } else if (searchColumn === "KATEGORI") {
          matchSearch = katName.toLowerCase().includes(kw);
        } else {
          matchSearch = String(d[searchColumn] ?? "").toLowerCase().includes(kw);
        }
      }

      const matchKondisi =
        filterKondisi === "Semua" || d.KONDISI_TERAKHIR_INV === filterKondisi;

      const matchStatus =
        filterStatus === "Semua" || d.STATUS_INV === filterStatus;

      const matchKategori =
        filterKategori === "Semua" || katName === filterKategori;

      return matchSearch && matchKondisi && matchStatus && matchKategori;
    });

    return result.sort((a, b) => {
      const katA =
        kategoriList.find(k => k.ID_KAT_BARANG === a.ID_KAT_BARANG)?.NAMA_KAT_BARANG || "";
      const katB =
        kategoriList.find(k => k.ID_KAT_BARANG === b.ID_KAT_BARANG)?.NAMA_KAT_BARANG || "";

      if (sortBy === "kategori") {
        const kategoriCompare = katA.localeCompare(katB, "id-ID");
        if (kategoriCompare !== 0) return kategoriCompare;

        return String(a.KODE_INVENTARIS || "").localeCompare(
          String(b.KODE_INVENTARIS || ""),
          "id-ID",
          { numeric: true }
        );
      }

      return String(a.KODE_INVENTARIS || "").localeCompare(
        String(b.KODE_INVENTARIS || ""),
        "id-ID",
        { numeric: true }
      );
    });
  }, [
    data,
    search,
    searchColumn,
    filterKondisi,
    filterStatus,
    filterKategori,
    sortBy,
    kategoriList,
  ]);

  // Map ID_INVENTARIS ? foto nota (dari KET_PENGHAPUSAN_INV JSON)
  const notaPenjualanMap = useMemo(() => {
    const map = {};
    penjualanList.forEach(item => {
      if (item.ID_INVENTARIS && item.KET_PENGHAPUSAN_INV) {
        try {
          const parsed = JSON.parse(item.KET_PENGHAPUSAN_INV);
          if (parsed && parsed.foto) {
            map[item.ID_INVENTARIS] = parsed.foto;
          }
        } catch {
          // Not JSON — old data tanpa foto nota
        }
      }
    });
    return map;
  }, [penjualanList]);

  const kondisiVariant = k => ({ "Baik": "success", "Rusak": "warning" }[k] || "secondary");
  const statusVariant = s => ({
    "Tersedia": "success",
    "Dipinjam": "info",
    "Dalam Perbaikan": "warning",
    "Dijual": "warning",
    "Terjual": "secondary",
    "Tidak Tersedia": "secondary",
  }[s] || "secondary");

  const columns = [
    { key: "KODE_INVENTARIS", label: "Kode", render: (value) => <code className="adminlte-code">{value || "-"}</code> },
    { key: "NAMA_INVENTARIS", label: "Nama", render: (value) => <span className="fw-semibold">{value || "-"}</span> },
    {
      key: "KATEGORI",
      label: "Kategori",
      render: (_, item) => kategoriList.find(k => k.ID_KAT_BARANG === item.ID_KAT_BARANG)?.NAMA_KAT_BARANG || "-",
    },
    { key: "MEREK_INV", label: "Merek", render: (value) => value || "-" },
    { key: "NILAI_INVENTARIS", label: "Harga", align: "right", render: (value) => value ? `Rp ${Number(value).toLocaleString("id-ID")}` : "-" },
    { key: "KONDISI_TERAKHIR_INV", label: "Kondisi", render: (value) => <Badge variant={kondisiVariant(value)}>{value || "-"}</Badge> },
    { key: "STATUS_INV", label: "Status", render: (value) => <Badge variant={statusVariant(value)}>{value || "-"}</Badge> },
    ...(filterStatus === "Tidak Tersedia" ? [{ key: "KETERANGAN_INV", label: "Keterangan Hapus", render: (value) => value || "-" }] : []),
    {
      key: "foto",
      label: "Foto",
      sortable: false,
      align: "center",
      render: (_, item) => (
        <div className="d-inline-flex flex-wrap justify-content-center gap-1" onClick={(e) => e.stopPropagation()}>
          {item.LINK_FOTO_BARANG ? (
            <button type="button" className="btn btn-sm btn-info text-white" onClick={() => setPreviewFoto(item)}>Foto</button>
          ) : (
            <span className="text-muted small">Tidak ada</span>
          )}
          {item.STATUS_INV === "Terjual" && notaPenjualanMap[item.ID_INVENTARIS] && (
            <button type="button" className="btn btn-sm btn-info text-white" onClick={() => setPreviewNota({ ...item, FOTO_NOTA: notaPenjualanMap[item.ID_INVENTARIS] })}>Nota</button>
          )}
          {!isBendahara && item.STATUS_INV !== "Tidak Tersedia" && item.STATUS_INV !== "Terjual" && item.LINK_FOTO_BARANG && (
            <>
              <button type="button" className="btn btn-sm btn-warning text-white" onClick={() => handleEditFoto(item)}>Edit</button>
              <button type="button" className="btn btn-sm btn-danger" onClick={() => handleHapusFoto(item.ID_INVENTARIS)}>Hapus</button>
            </>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      label: "Aksi",
      sortable: false,
      align: "center",
      render: (_, item) => {
        const canMutate = !STATUS_PENJUALAN.includes(item.STATUS_INV) && item.STATUS_INV !== "Tidak Tersedia" && (!isBendahara || item.ID_PEMBELIAN);
        return (
          <ActionMenu actions={[
            { label: "QR Code", onClick: () => setQrItem(item), color: "var(--brand-primary-500)" },
            ...(canMutate ? [{ label: "Edit", onClick: () => openEdit(item), color: "var(--brand-secondary-500)" }] : []),
            ...(canMutate ? [{ label: "Hapus", onClick: () => handleDelete(item.ID_INVENTARIS), color: "var(--error)" }] : []),
          ]} />
        );
      },
    },
  ];

  return (
    <div className="">
      {qrItem && <QRModal item={qrItem} onClose={() => setQrItem(null)} />}
      {previewFoto && (
        <FotoModal
          foto={previewFoto.LINK_FOTO_BARANG}
          nama={previewFoto.NAMA_INVENTARIS}
          onClose={() => setPreviewFoto(null)}
        />
      )}
      {previewNota && (
        <FotoModal
          foto={previewNota.FOTO_NOTA}
          nama={`Nota — ${previewNota.NAMA_INVENTARIS}`}
          onClose={() => setPreviewNota(null)}
        />
      )}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        {!showForm ? (
          !isBendahara && <ButtonAdd label="Tambah Inventaris" onClick={openCreate} />
        ) : (
          <Button variant="secondary" onClick={handleRequestLeaveForm}>Kembali</Button>
        )}
      </div>

      {msg.text && (
        <div className={`alert ${msg.type === "error" ? "alert-danger" : "alert-success"} py-2`} role="alert">
          {msg.text}
        </div>
      )}

      {showForm ? (
        <div className="card shadow-sm border-0 mb-3" style={{ borderRadius: 8 }}>
          <div className="card-header bg-white">
            <h3 className="card-title mb-0 fw-bold">{editId ? "Edit Inventaris" : "Tambah Inventaris"}</h3>
          </div>
          <form onSubmit={handleSubmit} noValidate>
            <div className="card-body">
              <div className="row g-3">
                <div className="col-md-4">
                  <FormSelect label="Kategori" value={form.ID_KAT_BARANG} onChange={e => setForm(p => ({ ...p, ID_KAT_BARANG: e.target.value }))} required options={[{ value: "", label: "Pilih kategori" }, ...kategoriList.map(k => ({ value: k.ID_KAT_BARANG, label: k.NAMA_KAT_BARANG }))]} error={formErrors.ID_KAT_BARANG} wrapperClassName="mb-0" />
                </div>
                {!editId && form.ID_KAT_BARANG && (
                  <div className="col-md-4">
                    <FormInput label="Kode (Auto-generate)" value={generateKode(form.ID_KAT_BARANG)} disabled wrapperClassName="mb-0" />
                  </div>
                )}
                <div className="col-md-4">
                  <FormInput label="Nama Inventaris" value={form.NAMA_INVENTARIS} onChange={e => setForm(p => ({ ...p, NAMA_INVENTARIS: e.target.value }))} placeholder="Nama barang" required error={formErrors.NAMA_INVENTARIS} wrapperClassName="mb-0" />
                </div>
                <div className="col-md-4">
                  <FormSelect label="Lokasi (Ruangan)" value={form.ID_RUANG} onChange={e => setForm(p => ({ ...p, ID_RUANG: e.target.value }))} options={[{ value: "", label: "-- Belum Dialokasikan --" }, ...ruanganList.map(r => ({ value: r.value, label: r.label }))]} wrapperClassName="mb-0" />
                </div>
                <div className="col-md-4">
                  <FormInput label="Merek" value={form.MEREK_INV} onChange={e => setForm(p => ({ ...p, MEREK_INV: e.target.value }))} placeholder="HP, Dell, dll" wrapperClassName="mb-0" />
                </div>
                <div className="col-md-4">
                  <FormInput label="No. Seri" value={form.NO_SERI_INV} onChange={e => setForm(p => ({ ...p, NO_SERI_INV: e.target.value }))} placeholder="Nomor seri" wrapperClassName="mb-0" />
                </div>
                <div className="col-md-4">
                  <FormInput label="Nilai (Rp)" type="number" min={0} value={form.NILAI_INVENTARIS} onChange={e => setForm(p => ({ ...p, NILAI_INVENTARIS: e.target.value }))} placeholder="0" required error={formErrors.NILAI_INVENTARIS} wrapperClassName="mb-0" />
                </div>
                <div className="col-md-4">
                  <FormInput label="Tanggal Beli" type="datetime-local" value={form.TGL_BELI_INV} onChange={e => setForm(p => ({ ...p, TGL_BELI_INV: e.target.value }))} required error={formErrors.TGL_BELI_INV} wrapperClassName="mb-0" />
                </div>
                <div className="col-md-4">
                  <FormInput label="Habis Garansi" type="datetime-local" value={form.TGL_HABIS_GARANSI} onChange={e => setForm(p => ({ ...p, TGL_HABIS_GARANSI: e.target.value }))} wrapperClassName="mb-0" />
                </div>
                <div className="col-md-4">
                  <FormSelect label="Kondisi Awal" value={form.KONDISI_TERAKHIR_INV} onChange={e => setForm(p => ({ ...p, KONDISI_TERAKHIR_INV: e.target.value }))} options={KONDISI_OPT.map(k => ({ value: k, label: k }))} wrapperClassName="mb-0" />
                </div>
                <div className="col-md-4">
                  <FormInput label="Dimensi" value={form.DIMENSI_INV} onChange={e => setForm(p => ({ ...p, DIMENSI_INV: e.target.value }))} placeholder="30x20x5 cm" wrapperClassName="mb-0" />
                </div>
                {editId && (
                  <div className="col-md-4">
                    <FormSelect label="Status" value={form.STATUS_INV} onChange={e => setForm(p => ({ ...p, STATUS_INV: e.target.value }))} options={STATUS_OPT.map(s => ({ value: s, label: s }))} wrapperClassName="mb-0" />
                  </div>
                )}
                <div className="col-12">
                  <FormTextarea label="Keterangan" rows={2} value={form.KETERANGAN_INV} onChange={e => setForm(p => ({ ...p, KETERANGAN_INV: e.target.value }))} placeholder="Keterangan tambahan..." required error={formErrors.KETERANGAN_INV} wrapperClassName="mb-0" />
                </div>
                <div className="col-12">
                  <label className="form-label">Foto Aset (JPG/PNG maks. 2MB)</label>
                  <input className="form-control" type="file" accept=".jpg,.jpeg,.png" ref={fileRef} onChange={e => { const f = e.target.files?.[0]; if (f && f.size > 2 * 1024 * 1024) { showMsg("Ukuran file maks. 2MB", "error"); fileRef.current.value = ""; return; } setFotoFile(f || null); }} />
                  {fotoFile && <div className="form-text">{fotoFile.name}</div>}
                </div>
              </div>
            </div>
            <div className="card-footer bg-white d-flex justify-content-end gap-2">
              <Button type="button" variant="secondary" onClick={handleRequestLeaveForm}>Batal</Button>
              <Button type="submit" disabled={submitting}>{submitting ? "Menyimpan..." : "Simpan"}</Button>
            </div>
          </form>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={filtered}
          loading={loading}
          emptyText="Tidak ada data inventaris."
          title="Kelola Data Aset"
          searchActions={
            <div className="d-flex flex-wrap align-items-end gap-2">
              <div className="d-flex flex-column gap-1 align-items-start">
                <label className="mb-0 small text-muted fw-semibold">Cari Berdasarkan</label>
                <FormSelect value={searchColumn} onChange={e => setSearchColumn(e.target.value)} options={SEARCH_COLUMNS.map(c => ({ value: c.key, label: c.label }))} wrapperClassName="mb-0" className="form-select-sm" style={{ width: 150 }} placeholder={null} />
              </div>
              <div className="d-flex flex-column gap-1 align-items-start">
                <label className="mb-0 small text-muted fw-semibold" style={{ visibility: "hidden" }}>Cari Berdasarkan</label>
                <div className="mb-0">
                  <SearchInput placeholder={`Cari ${SEARCH_COLUMNS.find(c => c.key === searchColumn)?.label || "data"}...`} value={search} onChange={setSearch} onSearch={setSearch} />
                </div>
              </div>
              <div className="d-flex flex-column gap-1 align-items-start">
                <label className="mb-0 small text-muted fw-semibold">Filter Kategori</label>
                <FormSelect value={filterKategori} onChange={e => setFilterKategori(e.target.value)} options={kategoriFilterOptions.map(k => ({ value: k, label: k }))} wrapperClassName="mb-0" className="form-select-sm" style={{ width: 150 }} placeholder={null} />
              </div>
              <div className="d-flex flex-column gap-1 align-items-start">
                <label className="mb-0 small text-muted fw-semibold">Filter Kondisi</label>
                <FormSelect value={filterKondisi} onChange={e => setFilterKondisi(e.target.value)} options={["Semua", ...KONDISI_OPT].map(k => ({ value: k, label: k }))} wrapperClassName="mb-0" className="form-select-sm" style={{ width: 140 }} placeholder={null} />
              </div>
              <div className="d-flex flex-column gap-1 align-items-start">
                <label className="mb-0 small text-muted fw-semibold">Filter Status</label>
                <FormSelect value={filterStatus} onChange={e => setFilterStatus(e.target.value)} options={["Semua", ...STATUS_OPT].map(s => ({ value: s, label: s }))} wrapperClassName="mb-0" className="form-select-sm" style={{ width: 160 }} placeholder={null} />
              </div>
              <div className="d-flex flex-column gap-1 align-items-start">
                <label className="mb-0 small text-muted fw-semibold">Urutan</label>
                <FormSelect value={sortBy} onChange={e => setSortBy(e.target.value)} options={[{ value: "kode", label: "Urut Kode" }, { value: "kategori", label: "Urut Kategori" }]} wrapperClassName="mb-0" className="form-select-sm" style={{ width: 150 }} placeholder={null} />
              </div>
              <span className="badge text-bg-secondary mb-1">{filtered.length} item</span>
            </div>
          }
        />
      )}

      {showSubmitConfirm && (
        <div className="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-flex align-items-center justify-content-center p-3" style={{ zIndex: 2000 }} onClick={() => setShowSubmitConfirm(false)}>
          <div className="bg-white rounded shadow-lg p-4 w-100" style={{ maxWidth: 960, maxHeight: "90vh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
            <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
              <h2>Konfirmasi Simpan</h2>
              <button className="btn btn-sm btn-outline-secondary" onClick={() => setShowSubmitConfirm(false)}>x</button>
            </div>

            <div className="modal-body">
              <p>
                Yakin ingin {editId ? "memperbarui" : "menambahkan"} data inventaris{" "}
                <strong>{form.NAMA_INVENTARIS}</strong>?
              </p>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => setShowSubmitConfirm(false)}
                >
                  Batal
                </button>

                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  disabled={submitting}
                  onClick={confirmSubmitInventaris}
                >
                  {submitting ? "Menyimpan..." : "Ya, Simpan"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showLeaveConfirm && (
        <div className="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-flex align-items-center justify-content-center p-3" style={{ zIndex: 2000 }} onClick={() => setShowLeaveConfirm(false)}>
          <div className="bg-white rounded shadow-lg p-4 w-100" style={{ maxWidth: 960, maxHeight: "90vh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
            <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
              <h2>Konfirmasi Keluar</h2>
              <button className="btn btn-sm btn-outline-secondary" onClick={() => setShowLeaveConfirm(false)}>x</button>
            </div>

            <div className="modal-body">
              <p>
                Yakin ingin keluar dari form? Data yang belum disimpan akan hilang.
              </p>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => setShowLeaveConfirm(false)}
                >
                  Tetap di Form
                </button>

                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={confirmLeaveForm}
                >
                  Ya, Keluar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showHapusFotoConfirm && (
        <div className="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-flex align-items-center justify-content-center p-3" style={{ zIndex: 2000 }} onClick={() => setShowHapusFotoConfirm(false)}>
          <div className="bg-white rounded shadow-lg p-4 w-100" style={{ maxWidth: 960, maxHeight: "90vh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
            <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
              <h2>Konfirmasi Hapus Foto</h2>
              <button
                className="btn btn-sm btn-outline-secondary"
                onClick={() => {
                  setShowHapusFotoConfirm(false);
                  setSelectedHapusFotoId(null);
                }}
              >
                ?
              </button>
            </div>

            <div className="modal-body">
              <p>
                Yakin ingin menghapus foto aset ini?
              </p>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => {
                    setShowHapusFotoConfirm(false);
                    setSelectedHapusFotoId(null);
                  }}
                >
                  Batal
                </button>

                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={confirmHapusFoto}
                >
                  Ya, Hapus Foto
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showEditFotoModal && (
        <div className="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-flex align-items-center justify-content-center p-3" style={{ zIndex: 2000 }} onClick={() => setShowEditFotoModal(false)}>
          <div className="bg-white rounded shadow-lg p-4 w-100" style={{ maxWidth: 960, maxHeight: "90vh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
            <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
              <h2>Edit Foto Aset</h2>
              <button
                className="btn btn-sm btn-outline-secondary"
                onClick={() => {
                  setShowEditFotoModal(false);
                  setSelectedEditFotoItem(null);
                  setEditFotoFile(null);
                }}
              >
                ?
              </button>
            </div>

            <div className="modal-body">
              <p>
                Pilih foto baru untuk aset{" "}
                <strong>{selectedEditFotoItem?.NAMA_INVENTARIS}</strong>.
              </p>

              {selectedEditFotoItem?.LINK_FOTO_BARANG && (
                <div style={{ marginTop: 12, textAlign: "center" }}>
                  <img
                    src={selectedEditFotoItem.LINK_FOTO_BARANG}
                    alt={selectedEditFotoItem.NAMA_INVENTARIS || "Foto aset"}
                    style={{
                      maxWidth: "100%",
                      maxHeight: 220,
                      borderRadius: 10,
                      objectFit: "contain",
                      border: "1px solid #e2e8f0",
                    }}
                  />
                </div>
              )}

              <div style={{ marginTop: 16 }}>
                <label style={{ display: "block", marginBottom: 8, fontWeight: 600 }}>
                  Foto Baru <span style={{ color: "#dc2626" }}>*</span>
                </label>

                <input
                  type="file"
                  accept=".jpg,.jpeg,.png"
                  ref={editFotoRef}
                  onChange={(e) => {
                    const file = e.target.files?.[0];

                    if (!file) {
                      setEditFotoFile(null);
                      return;
                    }

                    if (file.size > 2 * 1024 * 1024) {
                      showMsg("Ukuran file maksimal 2MB.", "error");
                      e.target.value = "";
                      setEditFotoFile(null);
                      return;
                    }

                    setEditFotoFile(file);
                  }}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: "1px solid #d6dbe4",
                    outline: "none",
                  }}
                />

                {editFotoFile && (
                  <div style={{ marginTop: 8, fontSize: 12, color: "#64748b" }}>
                    File dipilih: {editFotoFile.name}
                  </div>
                )}
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => {
                    setShowEditFotoModal(false);
                    setSelectedEditFotoItem(null);
                    setEditFotoFile(null);
                  }}
                >
                  Batal
                </button>

                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={confirmEditFoto}
                >
                  Simpan Foto
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showDeleteConfirm && (
        <div className="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-flex align-items-center justify-content-center p-3" style={{ zIndex: 2000 }} onClick={() => setShowDeleteConfirm(false)}>
          <div className="bg-white rounded shadow-lg p-4 w-100" style={{ maxWidth: 960, maxHeight: "90vh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
            <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
              <h2>Konfirmasi Hapus Inventaris</h2>
              <button
                className="btn btn-sm btn-outline-secondary"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setSelectedDeleteId(null);
                }}
              >
                ?
              </button>
            </div>

            <div className="modal-body">
              <p>
                Yakin ingin menghapus inventaris ini? Data akan dinonaktifkan dan tidak tampil lagi di daftar master.
              </p>
              <div style={{ marginTop: 16 }}>
                <label style={{ display: "block", marginBottom: 8, fontWeight: 600 }}>
                  Keterangan Penghapusan <span style={{ color: "#dc2626" }}>*</span>
                </label>

                <textarea
                  rows={3}
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  placeholder="Contoh: Barang rusak berat dan sudah tidak dapat digunakan."
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 10,
                    border: "1px solid #d6dbe4",
                    outline: "none",
                    resize: "vertical",
                  }}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setSelectedDeleteId(null);
                  }}
                >
                  Batal
                </button>

                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={confirmDeleteInventaris}
                >
                  Ya, Hapus
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
