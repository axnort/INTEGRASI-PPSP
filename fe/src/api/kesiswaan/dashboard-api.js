import { getKesiswaanList } from "./api.js";

const PATH = "/dashboard-kesiswaan";

export const getDashboardKesiswaan = async (params = {}) => {
    const response = await getKesiswaanList(PATH, params);
    return response.data;
};
