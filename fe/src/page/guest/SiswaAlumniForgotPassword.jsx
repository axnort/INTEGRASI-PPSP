import { forgotPasswordSiswaAlumni } from "../../api/kesiswaan/siswa-auth-api.js";
import ActorForgotPasswordPage from "./ActorForgotPasswordPage.jsx";

const SiswaAlumniForgotPassword = () => (
    <ActorForgotPasswordPage
        pageTitle="Lupa Kata Sandi Siswa dan Alumni - SIMS"
        heading="Lupa Kata Sandi"
        description="Masukkan email siswa atau alumni untuk mendapatkan password sementara"
        emailLabel="Email Siswa atau Alumni"
        emailPlaceholder="Masukkan email"
        loginPath="/siswa/login"
        loginLabel="Kembali ke Halaman Login"
        submitForgotPassword={forgotPasswordSiswaAlumni}
        successFallback="Password sementara telah dikirim ke email siswa atau alumni."
    />
);

export default SiswaAlumniForgotPassword;
