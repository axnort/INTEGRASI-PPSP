export const downloadPdfFromFetch = async (url, filename) => {
    try {
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem("token")}`
            }
        });

        if (!response.ok) {
            const contentType = response.headers.get("content-type");
            if (contentType && contentType.includes("application/json")) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Gagal mengunduh PDF');
            } else {
                throw new Error('Terjadi kesalahan saat mengunduh file.');
            }
        }

        const blob = await response.blob();
        
        // Buat explicit BLOB agar browser dapat mendeteksinya sebagai tipe PDF.
        const finalBlob = new Blob([blob], { type: 'application/pdf' });
        
        const blobUrl = window.URL.createObjectURL(finalBlob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = blobUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        
        // Membersihkan Memory Blob
        window.URL.revokeObjectURL(blobUrl);
        document.body.removeChild(a);
    } catch (error) {
        throw error;
    }
};
