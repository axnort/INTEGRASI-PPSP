import { useState, useEffect, useMemo, useRef } from "react";
import { useAuth as useSdmAuth } from "../../context/AuthContext.jsx";
import api from "../../api/sarpras/axiosInstance";

const normalizeText = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[\s._-]+/g, " ");

const resolveRoleCode = (value) => {
  const role = normalizeText(value);
  const compact = role.replace(/\s+/g, "");

  if (["g", "guru"].includes(compact)) return "g";
  if (["s", "sarpras", "koorsarpras", "koordinatorsarpras"].includes(compact)) return "s";
  if (["ks", "kepalasekolah"].includes(compact)) return "ks";
  if (["b", "bendahara"].includes(compact)) return "b";
  if (["a", "admin", "administrator"].includes(compact)) return "a";
  if (["sys", "system", "superadmin"].includes(compact)) return "sys";

  if (role.includes("sarpras") || role.includes("sarana") || role.includes("prasarana")) return "s";
  if (role.includes("kepala sekolah")) return "ks";
  if (role.includes("bendahara")) return "b";
  if (role.includes("admin")) return "a";
  if (role.includes("guru")) return "g";
  if (role.includes("system") || role.includes("super")) return "sys";

  return null;
};

const firstValue = (...values) => values.find((value) => value !== undefined && value !== null && value !== "") || "";

export function useAuth() {
  const sdmAuth = useSdmAuth();
  const { user, activeRole, loading, logout } = sdmAuth || {};
  const [sarprasRole, setSarprasRole] = useState(null);
  const [roleLoading, setRoleLoading] = useState(true);
  const initialLoadDone = useRef(false);

  // Fetch role_name dari endpoint Sarpras khusus
  // (KaryawanResource tidak mengembalikan jabatan_aktif, jadi perlu
  // cara sendiri untuk tahu role yang dipilih user)
  useEffect(() => {
    let cancelled = false;

    // Loading state hanya untuk fetch pertama, bukan re-fetch (ganti role)
    if (!initialLoadDone.current) {
      setRoleLoading(true);
    }

    api
      .get("/sarpras/auth/role")
      .then((res) => {
        if (!cancelled) {
          const name = res?.data?.role_name || "";
          setSarprasRole(name);
          initialLoadDone.current = true;
        }
      })
      .catch(() => {
        if (!cancelled) setSarprasRole("");
      })
      .finally(() => {
        if (!cancelled) setRoleLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]); // pake [user] agar re-fetch saat ganti role (object reference berubah)

  return useMemo(() => {
    // Tentukan roleCode dari berbagai sumber, prioritas:
    // 1. activeRole?.deskripsi_jabatan (dari AuthContext, jika ada jabatan_aktif)
    // 2. sarprasRole (dari endpoint /sarpras/auth/role — token ability role_name)
    // 3. Cari di user?.jabatan_roles (iterasi semua role, cari yg match)
    // 4. user?.jabatan_fungsional (fallback terakhir)
    let roleCode = resolveRoleCode(
      firstValue(
        activeRole?.deskripsi_jabatan,
        sarprasRole,
        user?.jabatan_fungsional,
        user?.role,
        user?.jabatan_aktif?.deskripsi_jabatan,
        activeRole?.kode_jabatan,
        activeRole?.kode,
        activeRole?.nama_jabatan,
        user?.jabatan_aktif?.nama_jabatan
      )
    );

    // Fallback: iterasi user?.jabatan_roles cari yang match
    if (!roleCode && Array.isArray(user?.jabatan_roles)) {
      for (const role of user.jabatan_roles) {
        const code = resolveRoleCode(role.deskripsi_jabatan);
        if (code) {
          roleCode = code;
          break;
        }
      }
    }

    const nip = firstValue(user?.nip_karyawan, user?.nip, user?.npp, user?.NIP_KARYAWAN);
    const nama = firstValue(user?.nama_karyawan, user?.nama, user?.name, user?.NAMA_KARYAWAN);
    const roleLabel = firstValue(
      user?.jabatan_fungsional,
      activeRole?.deskripsi_jabatan,
      activeRole?.nama_jabatan,
      sarprasRole,
      user?.role,
      user?.ROLE
    );

    const userAdapter = user
      ? {
          ...user,
          NIP_KARYAWAN: nip,
          NAMA_KARYAWAN: nama,
          nip,
          npp: nip,
          nama,
          name: nama,
          role: roleLabel,
          ROLE: roleLabel,
        }
      : null;

    const can = (allowedRoles = []) => {
      if (!Array.isArray(allowedRoles)) return false;
      if (!roleCode) return false;
      return allowedRoles.includes(roleCode);
    };

    return {
      user: userAdapter,
      menus: Array.isArray(user?.menus) ? user.menus : [],
      roleCode,
      loading: Boolean(loading || roleLoading),
      can,
      onLogout: logout,
    };
  }, [user, activeRole, sarprasRole, roleLoading, loading, logout]);
}
