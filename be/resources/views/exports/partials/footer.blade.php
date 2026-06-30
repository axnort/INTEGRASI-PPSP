{{--
Partial: Footer Dokumen - SMK BOPKRI 2
Untuk mengubah footer di SEMUA template PDF, edit file ini.
Usage: @include('exports.partials.footer')
--}}
<div class="footer">
    Dokumen ini dicetak otomatis melalui Sistem Informasi SMK BOPKRI 2 Yogyakarta pada: {{ date('d/m/Y H:i') }}<br>
    @php
        $record = $jurnal ?? $evaluasi ?? $pkg ?? $karyawan;
        $val = ($record->id ?? $record->NIP_KARYAWAN ?? $record->nip_karyawan ?? 'none') . ($record->updated_at ?? 'none');
        $integrityKey = strtoupper(substr(hash_hmac('sha256', $val, config('app.key')), 0, 12));
    @endphp
    <!-- <span style="color: #A0A0A0;">Document Integrity Key: {{ $integrityKey }}</span> -->
</div>