{{--
Partial: Kop Surat Resmi — SMK BOPKRI 2 YOGYAKARTA
Untuk mengubah tampilan header di SEMUA template PDF, edit HANYA file ini.
Usage: @include('exports.partials.kop-surat')
--}}
<div class="kop-surat">
    {{-- Kolom Kiri: Logo --}}
    <div class="kop-col-left">
        <img class="kop-logo-main" src="{{ public_path('images/logogram.png') }}" alt="Logo BOPKRI">
    </div>

    {{-- Kolom Tengah: Teks identitas sekolah --}}
    <div class="kop-col-right">
        <div class="kop-yayasan">YAYASAN BOPKRI YOGYAKARTA</div>
        <div class="kop-sekolah">SEKOLAH MENENGAH KEJURUAN BOPKRI 2 YOGYAKARTA</div>
        <div class="kop-alamat">Jl. Kapten Laut Samadikun No.6, Wirogunan, Mergangsan, Yogyakarta - 55151</div>
        <div class="kop-contact">
            <span class="kop-contact-item">
                <img class="kop-icon" src="{{ public_path('icons/phone.svg') }}" alt="Telp">
                (0274) 376563
            </span>
            <span class="kop-contact-sep">|</span>
            <span class="kop-contact-item">
                <img class="kop-icon" src="{{ public_path('icons/email.svg') }}" alt="Email">
                smkbopkriyogyakarta@gmail.com
            </span>
            <span class="kop-contact-sep">|</span>
            <span class="kop-contact-item">
                <img class="kop-icon" src="{{ public_path('icons/web.svg') }}" alt="Web">
                www.smkbopkri2yogya.sch.id
            </span>
        </div>
    </div>

    {{-- Kolom Kanan: Dummy penyeimbang logo agar teks benar-benar di tengah dokumen --}}
    <div class="kop-col-dummy"></div>
</div>
<hr class="kop-divider">