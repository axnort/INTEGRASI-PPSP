export function isKaryawanAnggota(anggota) {
  return Boolean(anggota?.NIP_KARYAWAN);
}

export function getRingkasanAnggota(anggota) {
  const isKaryawan = isKaryawanAnggota(anggota);
  const identitasPeminjam = isKaryawan ? anggota?.NIP_KARYAWAN : anggota?.NISN_SISWA;

  return {
    isKaryawan,
    namaPeminjam: isKaryawan ? anggota?.NAMA_KARYAWAN : anggota?.NAMA_SISWA_TETAP,
    identitasLabel: isKaryawan ? "NIP" : "NISN",
    identitasPeminjam,
    rolePeminjam: isKaryawan ? "Guru" : "Siswa",
    idAnggota: isKaryawan ? anggota?.NIP_KARYAWAN : anggota?.ID_SISWA_TETAP,
  };
}

export function getPeminjamanAnggotaPayload(anggota) {
  const isKaryawan = isKaryawanAnggota(anggota);

  return {
    ID_SISWA_TETAP: isKaryawan ? null : anggota?.ID_SISWA_TETAP,
    NIP_KARYAWAN: isKaryawan ? anggota?.NIP_KARYAWAN : null,
  };
}
