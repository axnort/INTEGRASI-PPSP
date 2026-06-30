const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const getHeaders = () => {
    return {
        'Authorization': `Bearer ${localStorage.getItem("token")}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
    };
};

const handleResponse = async (response) => {
    const data = await response.json();
    if (!response.ok || (data.status === false)) {
        const error = new Error(data.message || 'Terjadi kesalahan sistem.');
        error.data = data;
        throw error;
    }
    return data;
};

const assignMenu = async (payload) => {
    const res = await fetch(`${API_URL}/access/assign-menu`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(res);
}

export { assignMenu };
