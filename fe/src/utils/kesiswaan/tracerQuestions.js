const range = (start, end) => Array.from({ length: end - start + 1 }, (_, index) => start + index);

const BASE_QUESTION_IDS = range(1, 7);
export const EXCLUSIVE_TRACER_ACTIVITIES = ["Belum bekerja", "Lainnya"];

export const splitTracerActivityAnswer = (value) => {
    if (!value) return [];

    if (Array.isArray(value)) {
        return value.map((item) => String(item).trim()).filter(Boolean);
    }

    return String(value)
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
};

export const getRelevantTracerQuestionIds = (selectedActivities = []) => {
    const activities = new Set(splitTracerActivityAnswer(selectedActivities));
    const ids = new Set(BASE_QUESTION_IDS);

    if (activities.has("Bekerja")) {
        [...range(8, 15), 27, 28].forEach((id) => ids.add(id));
    }

    if (activities.has("Berwirausaha")) {
        [...range(16, 22), 29, 30].forEach((id) => ids.add(id));
    }

    if (activities.has("Melanjutkan studi")) {
        range(23, 26).forEach((id) => ids.add(id));
    }

    if (activities.has("Bekerja") && activities.has("Melanjutkan studi")) {
        [31, 32].forEach((id) => ids.add(id));
    }

    if (activities.has("Berwirausaha") && activities.has("Melanjutkan studi")) {
        [33, 34].forEach((id) => ids.add(id));
    }

    return ids;
};
