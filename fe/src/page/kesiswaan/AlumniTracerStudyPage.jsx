/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState } from "react";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import Swal from "sweetalert2";
import {
    getAlumniTracer,
    storeAlumniTracer,
    updateAlumniTracer,
} from "../../api/kesiswaan/alumni-auth-api.js";
import Button from "../../components/ui/Button.jsx";
import { EXCLUSIVE_TRACER_ACTIVITIES, getRelevantTracerQuestionIds, splitTracerActivityAnswer } from "../../utils/kesiswaan/tracerQuestions.js";

const AlumniTracerStudyPage = () => {
    const [tracer, setTracer] = useState(null);
    const [answers, setAnswers] = useState({});
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const questions = tracer?.data || [];
    const hasExistingTracer = useMemo(() => questions.some((item) => item.tracer_id), [questions]);
    const selectedActivities = Array.isArray(answers[6]) ? answers[6] : [];
    const relevantQuestionIds = useMemo(() => getRelevantTracerQuestionIds(selectedActivities), [selectedActivities]);
    const visibleQuestions = useMemo(
        () => questions.filter((question) => relevantQuestionIds.has(Number(question.question_id))),
        [questions, relevantQuestionIds]
    );

    const fetchTracer = async () => {
        setIsLoading(true);
        setErrorMessage("");

        try {
            const response = await getAlumniTracer();
            const data = response.data;
            const initialAnswers = {};

            data.data.forEach((question) => {
                initialAnswers[question.question_id] = question.input_type === "checkbox"
                    ? splitTracerActivityAnswer(question.answer)
                    : (question.answer || "");
            });

            setTracer(data);
            setAnswers(initialAnswers);
        } catch (error) {
            setErrorMessage(error.message || "Data tracer gagal dimuat.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchTracer();
    }, []);

    const updateAnswer = (questionId, value) => {
        setAnswers((previous) => ({
            ...previous,
            [questionId]: value,
        }));
    };

    const toggleCheckboxAnswer = (questionId, option) => {
        setAnswers((previous) => {
            const currentValue = Array.isArray(previous[questionId]) ? previous[questionId] : [];
            let nextValue;

            if (currentValue.includes(option)) {
                nextValue = currentValue.filter((item) => item !== option);
            } else if (questionId === 6 && EXCLUSIVE_TRACER_ACTIVITIES.includes(option)) {
                nextValue = [option];
            } else if (questionId === 6) {
                nextValue = [
                    ...currentValue.filter((item) => !EXCLUSIVE_TRACER_ACTIVITIES.includes(item)),
                    option,
                ];
            } else {
                nextValue = [...currentValue, option];
            }

            return {
                ...previous,
                [questionId]: nextValue,
            };
        });
    };

    const buildPayload = () => ({
        answers: visibleQuestions.map((question) => {
            const value = answers[question.question_id];

            return {
                question_id: question.question_id,
                answer: Array.isArray(value) ? value.join(", ") : String(value || "").trim(),
            };
        }),
    });

    const submitTracer = async (event) => {
        event.preventDefault();
        setIsSubmitting(true);

        try {
            const payload = buildPayload();
            const emptyQuestion = payload.answers.find((item) => item.answer === "");

            if (emptyQuestion) {
                Swal.fire("Data belum lengkap", "Semua pertanyaan tracer yang relevan wajib diisi.", "warning");
                setIsSubmitting(false);
                return;
            }

            if (hasExistingTracer) {
                await updateAlumniTracer(payload);
            } else {
                await storeAlumniTracer(payload);
            }

            await fetchTracer();

            Swal.fire({
                icon: "success",
                title: "Berhasil",
                text: hasExistingTracer ? "Data tracer berhasil diperbarui." : "Data tracer berhasil disimpan.",
                timer: 1600,
                showConfirmButton: false,
            });
        } catch (error) {
            Swal.fire("Gagal", error.message || "Data tracer gagal disimpan.", "error");
        } finally {
            setIsSubmitting(false);
        }
    };

    const renderQuestionInput = (question) => {
        const value = answers[question.question_id];
        const inputId = `tracer-${question.question_id}`;

        if (question.input_type === "radio") {
            return (
                <div className="d-flex flex-wrap gap-3">
                    {question.options.map((option) => (
                        <label key={option} className="d-flex align-items-center gap-2 text-sm text-slate-700">
                            <input
                                type="radio"
                                name={inputId}
                                value={option}
                                checked={value === option}
                                onChange={() => updateAnswer(question.question_id, option)}
                            />
                            {option}
                        </label>
                    ))}
                </div>
            );
        }

        if (question.input_type === "checkbox") {
            const selectedValues = Array.isArray(value) ? value : [];

            return (
                <div className="d-flex flex-wrap gap-3">
                    {question.options.map((option) => (
                        <label key={option} className="d-flex align-items-center gap-2 text-sm text-slate-700">
                            <input
                                type="checkbox"
                                value={option}
                                checked={selectedValues.includes(option)}
                                onChange={() => toggleCheckboxAnswer(question.question_id, option)}
                            />
                            {option}
                        </label>
                    ))}
                </div>
            );
        }

        if (question.input_type === "textarea") {
            return (
                <textarea
                    id={inputId}
                    className="form-control"
                    rows={3}
                    value={value || ""}
                    placeholder={question.placeholder || "Tuliskan jawaban Anda"}
                    onChange={(event) => updateAnswer(question.question_id, event.target.value)}
                />
            );
        }

        return (
            <input
                id={inputId}
                type={question.input_type || "text"}
                className="form-control"
                value={value || ""}
                placeholder={question.placeholder || "Tuliskan jawaban Anda"}
                onChange={(event) => updateAnswer(question.question_id, event.target.value)}
            />
        );
    };

    if (isLoading) {
        return (
            <div className="d-flex justify-content-center align-items-center py-5">
                <div className="spinner-border spinner-border-sm text-primary me-2" role="status">
                    <span className="visually-hidden">Memuat...</span>
                </div>
                <span className="text-muted small">Memuat tracer study...</span>
            </div>
        );
    }

    return (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="pb-5">
            {errorMessage && (
                <div className="alert alert-danger py-2 mb-3 text-sm">
                    <i className="bi bi-exclamation-triangle me-2"></i>
                    {errorMessage}
                </div>
            )}

            <form onSubmit={submitTracer} className="bg-white border rounded-3 shadow-sm">
                <div className="p-4 border-bottom">
                    <div>
                        <h4 className="fw-bold mb-1">Tracer Study</h4>
                        <p className="text-muted mb-0">Isi data tracer sesuai kondisi terbaru Anda.</p>
                    </div>
                </div>

                <div className="p-4 d-flex flex-column gap-4">
                    {questions.length === 0 ? (
                        <div className="text-center text-muted py-5">Pertanyaan tracer belum tersedia.</div>
                    ) : (
                        visibleQuestions.map((question) => (
                            <div key={question.question_id} className="border-bottom border-light pb-4">
                                <label htmlFor={`tracer-${question.question_id}`} className="form-label fw-bold text-dark">
                                    {question.question_id}. {question.question}
                                </label>
                                {renderQuestionInput(question)}
                            </div>
                        ))
                    )}
                </div>

                <div className="px-4 py-3 bg-light border-top d-flex justify-content-end">
                    <Button type="submit" disabled={isSubmitting || visibleQuestions.length === 0}>
                        {isSubmitting ? "Menyimpan..." : hasExistingTracer ? "Perbarui Tracer" : "Simpan Tracer"}
                    </Button>
                </div>
            </form>
        </motion.div>
    );
};

export default AlumniTracerStudyPage;
