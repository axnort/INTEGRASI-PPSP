import { createPortal } from "react-dom";

import {
    KategoriForm,
    KategoriModalShell,
} from "./KategoriCreateModal.jsx";

export default function KategoriUpdateModal({
    isOpen,
    form,
    errorMessage,
    validationErrors = {},
    isSubmitting = false,
    onChange,
    onClose,
    onSubmit,
}) {
    if (!isOpen) return null;

    return createPortal(
        <KategoriModalShell
            title="Edit Kategori Buku"
            subtitle="Perbarui data kategori koleksi buku perpustakaan."
            submitLabel="Simpan Perubahan"
            formId="updateKategoriForm"
            errorMessage={errorMessage}
            isSubmitting={isSubmitting}
            onClose={onClose}
        >
            <KategoriForm
                formId="updateKategoriForm"
                form={form}
                validationErrors={validationErrors}
                isSubmitting={isSubmitting}
                showStatus
                onChange={onChange}
                onSubmit={onSubmit}
            />
        </KategoriModalShell>,
        document.body,
    );
}
