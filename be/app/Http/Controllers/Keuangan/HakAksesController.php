<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Requests\HakAkses\AssignJabatanRequest;
use App\Http\Requests\HakAkses\UpdateJabatanAssignmentRequest;
use App\Http\Requests\HakAkses\UpdateJabatanMenusRequest;
use App\Http\Resources\HakAkses\JabatanResource;
use App\Http\Resources\HakAkses\KaryawanJabatanResource;
use App\Http\Resources\HakAkses\KaryawanResource;
use App\Http\Resources\HakAkses\MenuResource;
use App\Http\Resources\HakAkses\SistemInformasiResource;
use App\Models\JabatanMenu;
use App\Models\MstKaryawan;
use App\Models\MstSi;
use App\Models\MstSiMenu;
use App\Models\Keuangan\RefJabatanStr;
use App\Models\Keuangan\TrJabatan;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class HakAksesController extends Controller
{
    // =============================================
    // JABATAN (ROLE) MANAGEMENT
    // =============================================

    public function indexJabatan(Request $request)
    {
        $query = RefJabatanStr::with(['menus.menu'])
            ->where('IS_VALID_JABATAN', 1);

        if ($request->filled('search')) {
            $search = '%' . $request->search . '%';
            $query->where('DESKRIPSI_JABATAN', 'like', $search);
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');
            if ($sortBy === 'nama_jabatan') {
                $query->orderBy('DESKRIPSI_JABATAN', $sortDir);
            } else {
                $query->orderBy('DESKRIPSI_JABATAN', 'asc');
            }
        } else {
            $query->orderBy('DESKRIPSI_JABATAN', 'asc');
        }

        return $this->success(JabatanResource::collection($query->get())->resolve());
    }

    public function showJabatan($id)
    {
        $jabatan = RefJabatanStr::with(['menus.menu'])
            ->where('IS_VALID_JABATAN', 1)
            ->find($id);

        if (!$jabatan) {
            return $this->error('Jabatan tidak ditemukan.', 404);
        }

        return $this->success((new JabatanResource($jabatan))->resolve());
    }

    public function updateJabatanMenus(UpdateJabatanMenusRequest $request, $id)
    {
        $jabatan = RefJabatanStr::where('IS_VALID_JABATAN', 1)->find($id);

        if (!$jabatan) {
            return $this->error('Jabatan tidak ditemukan.', 404);
        }

        $menuIds = $request->validated('menu_ids');

        DB::beginTransaction();
        try {
            JabatanMenu::where('ID_JABATAN', $id)->delete();

            foreach ($menuIds as $menuId) {
                JabatanMenu::create([
                    'ID_SI_ROLE_MENU' => $menuId,
                    'ID_JABATAN'      => $id,
                ]);
            }

            DB::commit();
        } catch (\Exception $e) {
            DB::rollBack();

            return $this->error('Gagal memperbarui hak akses.', 500);
        }

        $jabatan->load('menus.menu');

        return $this->success((new JabatanResource($jabatan))->resolve(), 'Hak akses jabatan berhasil diperbarui.');
    }

    // =============================================
    // KARYAWAN–JABATAN ASSIGNMENT
    // =============================================

    public function indexKaryawan(Request $request)
    {
        $perPage = $this->getPerPage($request);
        $today   = Carbon::today()->toDateString();

        $query = MstKaryawan::where(function ($q) {
                $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            })
            ->with(['unit']);

        if ($request->filled('search')) {
            $search = '%' . $request->search . '%';
            $query->where(function ($q) use ($search) {
                $q->where('NIP_KARYAWAN', 'like', $search)
                  ->orWhere('NAMA_KARYAWAN', 'like', $search)
                  ->orWhere('NAMA_LENGKAP_GELAR', 'like', $search);
            });
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');
            $sortMap = [
                'nip' => 'NIP_KARYAWAN',
                'nama' => 'NAMA_KARYAWAN',
            ];
            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            } else {
                $query->orderBy('NAMA_KARYAWAN', 'asc');
            }
        } else {
            $query->orderBy('NAMA_KARYAWAN', 'asc');
        }

        $karyawanList = $query->paginate($perPage);

        $karyawanList->getCollection()->transform(function ($karyawan) use ($today) {
            $jabatanAktif = TrJabatan::with('jabatan')
                ->where('NIP_KARYAWAN', $karyawan->NIP_KARYAWAN)
                ->where(function ($q) use ($today) {
                    $q->whereNull('TGL_SELESAI_JABATAN')
                      ->orWhere('TGL_SELESAI_JABATAN', '>=', $today);
                })
                ->get();

            $karyawan->jabatan_aktif = $jabatanAktif;
            return (new KaryawanResource($karyawan))->resolve();
        });

        return $this->paginated($karyawanList->getCollection()->all(), $karyawanList);
    }

    public function showKaryawan($nip)
    {
        $karyawan = MstKaryawan::where(function ($q) {
                $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            })
            ->with(['unit'])
            ->find($nip);

        if (!$karyawan) {
            return $this->error('Karyawan tidak ditemukan.', 404);
        }

        $semuaJabatan = TrJabatan::with('jabatan')
            ->where('NIP_KARYAWAN', $nip)
            ->orderBy('TGL_MULAI_JABATAN', 'desc')
            ->get();

        $karyawan->semua_jabatan = $semuaJabatan;

        return $this->success((new KaryawanResource($karyawan))->resolve());
    }

    public function assignJabatan(AssignJabatanRequest $request, $nip)
    {
        $karyawan = MstKaryawan::where(function ($q) {
                $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            })->find($nip);

        if (!$karyawan) {
            return $this->error('Karyawan tidak ditemukan.', 404);
        }

        $validated = $request->validated();

        $trJabatan = TrJabatan::create([
            'ID_JABATAN'          => $validated['id_jabatan'],
            'NIP_KARYAWAN'        => $nip,
            'TGL_MULAI_JABATAN'   => $validated['tgl_mulai_jabatan'],
            'TGL_SELESAI_JABATAN' => $validated['tgl_selesai_jabatan'] ?? null,
            'NO_SK_JABATAN'       => $validated['no_sk_jabatan'] ?? null,
        ]);

        $trJabatan->load('jabatan');

        return $this->created((new KaryawanJabatanResource($trJabatan))->resolve(), 'Jabatan berhasil ditetapkan ke karyawan.');
    }

    public function updateJabatanAssignment(UpdateJabatanAssignmentRequest $request, $id)
    {
        $trJabatan = TrJabatan::find($id);

        if (!$trJabatan) {
            return $this->error('Data jabatan karyawan tidak ditemukan.', 404);
        }

        $trJabatan->update($request->validated());
        $trJabatan->refresh();
        $trJabatan->load('jabatan');

        return $this->success((new KaryawanJabatanResource($trJabatan))->resolve(), 'Data jabatan karyawan berhasil diperbarui.');
    }

    public function removeJabatanAssignment($id)
    {
        $trJabatan = TrJabatan::find($id);

        if (!$trJabatan) {
            return $this->error('Data jabatan karyawan tidak ditemukan.', 404);
        }

        $trJabatan->update([
            'TGL_SELESAI_JABATAN' => Carbon::today()->toDateString(),
        ]);

        return $this->success(null, 'Jabatan karyawan berhasil diakhiri.');
    }

    // =============================================
    // REFERENCE DATA
    // =============================================

    public function indexMenus(Request $request)
    {
        $query = MstSiMenu::with('si')
            ->where(function ($q) {
                $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            });

        if ($request->filled('id_si')) {
            $query->where('ID_SI', $request->input('id_si'));
        } else {
            $sistemKeuanganId = MstSi::where('NAMA_SI', 'Sistem Keuangan')->value('ID_SI');
            if ($sistemKeuanganId) {
                $query->where('ID_SI', $sistemKeuanganId);
            }
        }

        return $this->success(MenuResource::collection($query->orderBy('NAMA_MENU')->get())->resolve());
    }

    public function indexSistemInformasi()
    {
        $siList = MstSi::where(function ($q) {
                $q->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            })
            ->orderBy('NAMA_SI')
            ->get();

        return $this->success(SistemInformasiResource::collection($siList)->resolve());
    }
}
