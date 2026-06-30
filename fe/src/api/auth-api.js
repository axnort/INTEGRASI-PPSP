const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const login = async (nip_karyawan, password_karyawan) => {
    const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify({
            nip_karyawan,
            password_karyawan
        })
    });

    const data = await response.json();
    if (!response.ok || !data.status) {
        const error = new Error(data.message || 'Terjadi kesalahan sistem.');
        error.data = data;
        throw error;
    }

    return data;
}

const logout = async (token) => {
    try {
        await fetch(`${API_URL}/auth/logout`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        });
    } catch (error) {
        console.error("Terjadi kesalahan sistem.");
    }
}

const forgotPassword = async (nip_karyawan) => {
    const response = await fetch(`${API_URL}/lupa-password`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify({ nip_karyawan })
    });

    const data = await response.json();
    if (!response.ok || !data.status) {
        const error = new Error(data.message || 'Terjadi kesalahan sistem.');
        error.data = data;
        throw error;
    }

    return data;
}

const selectRole = async (token, id_jabatan) => {
    const response = await fetch(`${API_URL}/auth/select-role`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify({ id_jabatan })
    });

    const data = await response.json();
    if (!response.ok || !data.status) {
        const error = new Error(data.message || 'Terjadi kesalahan sistem.');
        error.data = data;
        throw error;
    }

    return data;
}

const changeRole = async (id_jabatan) => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${API_URL}/auth/change-role`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        body: JSON.stringify({ id_jabatan })
    });

    const data = await response.json();
    if (!response.ok || !data.status) {
        const error = new Error(data.message || 'Gagal mengganti peran.');
        error.data = data;
        throw error;
    }

    return data;
}

export {
    login,
    logout,
    forgotPassword,
    selectRole,
    changeRole,
}