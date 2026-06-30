import { useEffect, useState } from "react";
import { useParams } from "react-router";
import api from "../../../../../api/sarpras/axiosInstance";

const displayValue = value => {
  if (value === null || value === undefined || value === "") return "-";
  return String(value);
};

const formatRupiah = value => {
  if (value === null || value === undefined || value === "") return "-";
  const number = Number(value);
  return Number.isFinite(number) ? `Rp ${number.toLocaleString("id-ID")}` : String(value);
};

const formatTanggal = value => {
  if (!value) return "-";
  const date = new Date(String(value).replace(" ", "T"));
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const getKategoriName = item => (
  item?.KATEGORI_NAMA
  || item?.kategori_nama
  || item?.kategori_barang?.NAMA_KAT_BARANG
  || item?.kategoriBarang?.NAMA_KAT_BARANG
  || "-"
);

function DetailRow({ label, value }) {
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "minmax(120px, 38%) 1fr",
      gap: 12,
      padding: "11px 0",
      borderBottom: "1px solid #e2e8f0",
    }}>
      <div style={{ color: "#64748b", fontWeight: 700 }}>{label}</div>
      <div style={{ color: "#0f172a", fontWeight: 600, overflowWrap: "anywhere" }}>{value}</div>
    </div>
  );
}

export default function AssetQrDetail() {
  const { kode } = useParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    api.get(`/public/inventaris/${encodeURIComponent(kode)}`)
      .then(res => {
        if (!ignore) setItem(res.data);
      })
      .catch(() => {
        if (!ignore) setError("Data aset tidak ditemukan.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [kode]);

  return (
    <main style={{
      minHeight: "100vh",
      background: "#f1f5f9",
      padding: "24px 14px",
      fontFamily: "Inter, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
    }}>
      <section style={{
        width: "min(680px, 100%)",
        margin: "0 auto",
        background: "#fff",
        border: "1px solid #dbe3ef",
        borderRadius: 16,
        boxShadow: "0 18px 50px rgba(15, 23, 42, 0.12)",
        overflow: "hidden",
      }}>
        <header style={{
          background: "#2563eb",
          color: "#fff",
          padding: "22px 24px",
          textAlign: "center",
        }}>
          <div style={{ fontSize: 13, letterSpacing: 1, fontWeight: 800, opacity: 0.9 }}>
            DETAIL ASET SARPRAS
          </div>
          <h1 style={{ margin: "8px 0 0", fontSize: 26, lineHeight: 1.2 }}>
            {item?.KODE_INVENTARIS || kode}
          </h1>
        </header>

        <div style={{ padding: 24 }}>
          {loading ? (
            <div style={{ textAlign: "center", color: "#64748b", padding: 36 }}>Memuat detail aset...</div>
          ) : error ? (
            <div style={{ textAlign: "center", color: "#b91c1c", fontWeight: 700, padding: 36 }}>{error}</div>
          ) : (
            <>
              {item.FOTO_URL && (
                <div style={{ textAlign: "center", marginBottom: 20 }}>
                  <img
                    src={item.FOTO_URL}
                    alt={item.NAMA_INVENTARIS || "Foto aset"}
                    style={{
                      maxWidth: "100%",
                      maxHeight: 260,
                      objectFit: "contain",
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                    }}
                  />
                </div>
              )}

              <DetailRow label="Kode Inventaris" value={displayValue(item.KODE_INVENTARIS)} />
              <DetailRow label="Nama Barang" value={displayValue(item.NAMA_INVENTARIS)} />
              <DetailRow label="Kategori" value={displayValue(getKategoriName(item))} />
              <DetailRow label="Lokasi Saat Ini" value={displayValue(item.LOKASI_SAAT_INI)} />
              <DetailRow label="Kondisi Terakhir" value={displayValue(item.KONDISI_TERAKHIR_INV)} />
              <DetailRow label="Status" value={displayValue(item.STATUS_INV)} />
              <DetailRow label="Nilai Inventaris" value={formatRupiah(item.NILAI_INVENTARIS)} />
              <DetailRow label="Tanggal Beli" value={formatTanggal(item.TGL_BELI_INV)} />
              <DetailRow label="Habis Garansi" value={formatTanggal(item.TGL_HABIS_GARANSI)} />
              <DetailRow label="Merek" value={displayValue(item.MEREK_INV)} />
              <DetailRow label="No. Seri" value={displayValue(item.NO_SERI_INV)} />
              <DetailRow label="Dimensi" value={displayValue(item.DIMENSI_INV)} />
              <DetailRow label="Keterangan" value={displayValue(item.KETERANGAN_INV)} />
            </>
          )}
        </div>
      </section>
    </main>
  );
}
