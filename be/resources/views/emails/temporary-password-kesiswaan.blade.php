<!DOCTYPE html>
<html>
<head>
    <title>Password Sementara {{ $jenisAkun }}</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
<h2>Halo, {{ $nama }}</h2>
<p>Kami menerima permintaan untuk mereset password akun {{ strtolower($jenisAkun) }} Anda.</p>
<p>Berikut adalah password sementara Anda untuk login:</p>

<div style="background-color: #f4f4f4; padding: 15px; margin: 20px 0; border-radius: 5px; font-size: 18px; font-weight: bold; text-align: center; letter-spacing: 2px;">
    {{ $tempPassword }}
</div>

<p style="color: red;"><strong>Penting:</strong> Segera ganti password Anda setelah berhasil login menggunakan password sementara ini demi keamanan akun Anda.</p>

<p>Jika Anda tidak merasa melakukan permintaan reset password, abaikan email ini atau hubungi administrator.</p>

<br>
<p>Terima kasih,</p>
<p><strong>Sistem Informasi Kesiswaan</strong></p>
</body>
</html>
