import { forgotPasswordCalonSiswa } from "../../api/kesiswaan/calon-siswa-auth-api.js";
import ActorForgotPasswordPage from "./ActorForgotPasswordPage.jsx";

const CalonSiswaForgotPassword = () => (
    <ActorForgotPasswordPage
        pageTitle="Lupa Kata Sandi Calon Siswa - SIMS"
        heading="Lupa Kata Sandi Calon Siswa"
        description="Masukkan email calon siswa untuk mendapatkan password sementara"
        emailLabel="Email Calon Siswa"
        emailPlaceholder="Masukkan email"
        loginPath="/calon-siswa/login"
        loginLabel="Kembali ke Halaman Login"
        submitForgotPassword={forgotPasswordCalonSiswa}
        successFallback="Password sementara telah dikirim ke email calon siswa."
    />
);

export default CalonSiswaForgotPassword;
