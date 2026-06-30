import React from 'react';
import { PageRow, PageCol } from './PageLayout';
import FormInput from './FormInput';

/**
 * Mengkonversi format datetime-local (YYYY-MM-DDTHH:mm) ke format backend Laravel (Y-m-d H:i:s)
 * @param {string} datetimeLocalValue - Nilai dari input datetime-local
 * @returns {string} Format "YYYY-MM-DD HH:mm:ss" atau string kosong
 */
const toBackendFormat = (datetimeLocalValue) => {
    if (!datetimeLocalValue) return '';
    // datetime-local value: "2026-04-25T14:30" -> "2026-04-25 14:30:00"
    return datetimeLocalValue.replace('T', ' ') + ':00';
};

/**
 * Mengkonversi format backend Laravel (Y-m-d H:i:s) ke format datetime-local (YYYY-MM-DDTHH:mm)
 * @param {string} backendValue - Nilai dari backend "YYYY-MM-DD HH:mm:ss"
 * @returns {string} Format "YYYY-MM-DDTHH:mm" atau string kosong
 */
const toDatetimeLocalFormat = (backendValue) => {
    if (!backendValue) return '';
    // "2026-04-25 14:30:00" -> "2026-04-25T14:30"
    return backendValue.replace(' ', 'T').slice(0, 16);
};

/**
 * DateRangeFilter - Filter rentang tanggal (kompatibel dengan backend Laravel date_format:Y-m-d H:i:s)
 *
 * Komponen ini menerima & mengembalikan tanggal dalam format backend "YYYY-MM-DD HH:mm:ss",
 * dan secara internal menggunakan input datetime-local.
 *
 * @param {string} startDate - Tanggal mulai (format: "YYYY-MM-DD HH:mm:ss" atau "")
 * @param {string} endDate - Tanggal selesai (format: "YYYY-MM-DD HH:mm:ss" atau "")
 * @param {function} onStartChange - Callback saat tanggal mulai berubah (menerima format backend)
 * @param {function} onEndChange - Callback saat tanggal selesai berubah (menerima format backend)
 * @param {string} startLabel - Label tanggal mulai (default: "Mulai Tanggal")
 * @param {string} endLabel - Label tanggal selesai (default: "Sampai Tanggal")
 */
const DateRangeFilter = ({
    startDate,
    endDate,
    onStartChange,
    onEndChange,
    startLabel = 'Mulai Tanggal',
    endLabel = 'Sampai Tanggal',
}) => {
    return (
        <PageRow>
            <PageCol size={3}>
                <FormInput
                    label={startLabel}
                    type="datetime-local"
                    value={toDatetimeLocalFormat(startDate)}
                    onChange={(e) => onStartChange(toBackendFormat(e.target.value))}
                    max={toDatetimeLocalFormat(endDate)}
                />
            </PageCol>
            <PageCol size={3}>
                <FormInput
                    label={endLabel}
                    type="datetime-local"
                    value={toDatetimeLocalFormat(endDate)}
                    onChange={(e) => onEndChange(toBackendFormat(e.target.value))}
                    min={toDatetimeLocalFormat(startDate)}
                />
            </PageCol>
        </PageRow>
    );
};

export default DateRangeFilter;
