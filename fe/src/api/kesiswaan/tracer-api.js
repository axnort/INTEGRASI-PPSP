import {
    buildKesiswaanQuery,
    getKesiswaanDetail,
    getKesiswaanList,
    kesiswaanRawRequest,
    normalizeKesiswaanPagedObjectResponse,
} from "./api.js";

export const getDashboardTracer = async (params = {}) => {
    const response = await getKesiswaanList("/dashboard-tracer", params);
    return response.data;
};

export const getAlumni = async (params = {}) => {
    const response = await getKesiswaanList("/alumni", params);
    return normalizeKesiswaanPagedObjectResponse(response);
};

export const getDetailAlumni = (id) => getKesiswaanDetail("/alumni", id);

export const downloadAlumniExcel = async (params = {}) => {
    const response = await kesiswaanRawRequest(`/alumni/export-excel${buildKesiswaanQuery(params)}`);
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
    }
    const url = URL.createObjectURL(await response.blob());
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "tracer-study-alumni.xlsx";
    anchor.click();
    URL.revokeObjectURL(url);
};
