<?php

namespace App\Http\Controllers\Sarpras;

use App\Services\Sarpras\InventarisSyncService;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DropdownController extends Controller
{
    public function __construct(private InventarisSyncService $inventarisSync)
    {
    }

    public function ruangan()
    {
        $data = DB::table('mst_ruang')
            ->select(
                'ID_RUANG as value',
                DB::raw("CONCAT(ID_RUANG, ' - ', NAMA_RUANG) as label"),
                'NAMA_RUANG'
            )
            ->where('IS_DELETE', 0)
            ->orderBy('ID_RUANG', 'asc')
            ->get();

        return response()->json([
            'data' => $data
        ]);
    }

    public function inventaris()
    {
        $data = $this->inventarisSync->baseQuery()
            ->select(
                'ID_INVENTARIS as value',
                DB::raw("CONCAT(ID_INVENTARIS, ' - ', NAMA_INVENTARIS) as label"),
                'NAMA_INVENTARIS'
            )
            ->whereNotIn('STATUS_INV', ['Terjual'])
            ->orderBy('ID_INVENTARIS', 'asc')
            ->get();

        return response()->json([
            'data' => $data
        ]);
    }
}

