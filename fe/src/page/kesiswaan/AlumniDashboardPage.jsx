import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import { getAlumniTracer } from "../../api/kesiswaan/alumni-auth-api.js";
import { getRelevantTracerQuestionIds, splitTracerActivityAnswer } from "../../utils/kesiswaan/tracerQuestions.js";

const AlumniDashboardPage = () => {
    const [payload, setPayload] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        const fetchDashboard = async () => {
            setIsLoading(true);
            setErrorMessage("");

            try {
                const response = await getAlumniTracer();
                setPayload(response.data);
            } catch (error) {
                setErrorMessage(error.message || "Dashboard alumni gagal dimuat.");
            } finally {
                setIsLoading(false);
            }
        };

        fetchDashboard();
    }, []);

    const questions = payload?.data || [];
    const relevantQuestionIds = useMemo(() => {
        const activityAnswer = questions.find((item) => Number(item.question_id) === 6)?.answer;
        return getRelevantTracerQuestionIds(splitTracerActivityAnswer(activityAnswer));
    }, [questions]);
    const relevantQuestions = useMemo(
        () => questions.filter((item) => relevantQuestionIds.has(Number(item.question_id))),
        [questions, relevantQuestionIds]
    );
    const totalAnswered = useMemo(
        () => relevantQuestions.filter((item) => String(item.answer || "").trim() !== "").length,
        [relevantQuestions]
    );
    const tracerFilled = totalAnswered > 0;

    if (isLoading) {
        return (
            <div className="d-flex justify-content-center align-items-center py-5">
                <div className="spinner-border spinner-border-sm text-primary me-2" role="status">
                    <span className="visually-hidden">Memuat...</span>
                </div>
                <span className="text-muted small">Memuat dashboard alumni...</span>
            </div>
        );
    }

    return (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="pb-4">
            {errorMessage && (
                <div className="alert alert-danger py-2 mb-3 text-sm">
                    <i className="bi bi-exclamation-triangle me-2"></i>
                    {errorMessage}
                </div>
            )}

            <div className="row g-2 mb-3" style={{ gap: 0 }}>
                <div className="col-12 col-md-4">
                    <div className="bg-white border rounded-3 shadow-sm p-3 h-100 d-flex justify-content-between align-items-center">
                        <div>
                            <div className="text-muted fw-semibold small mb-2">Status Tracer</div>
                            <div className={`fw-bold fs-4 ${tracerFilled ? "text-success" : "text-warning"}`}>
                                {tracerFilled ? "Sudah" : "Belum"}
                            </div>
                            <div className="text-muted small">Pengisian tracer study</div>
                        </div>
                        <div className={`rounded-3 p-2 ${tracerFilled ? "bg-success-subtle text-success" : "bg-warning-subtle text-warning"}`}>
                            <i className={`bi ${tracerFilled ? "bi-check-circle" : "bi-clock"} fs-5`}></i>
                        </div>
                    </div>
                </div>
                <div className="col-12 col-md-4">
                    <div className="bg-white border rounded-3 shadow-sm p-3 h-100 d-flex justify-content-between align-items-center">
                        <div>
                            <div className="text-muted fw-semibold small mb-2">Tahun Lulus</div>
                            <div className="fw-bold fs-4 text-primary">{payload?.alumni?.tahun_lulus || "-"}</div>
                            <div className="text-muted small">Data alumni</div>
                        </div>
                        <div className="rounded-3 p-2 bg-primary-subtle text-primary">
                            <i className="bi bi-mortarboard fs-5"></i>
                        </div>
                    </div>
                </div>
                <div className="col-12 col-md-4">
                    <div className="bg-white border rounded-3 shadow-sm p-3 h-100 d-flex justify-content-between align-items-center">
                        <div>
                            <div className="text-muted fw-semibold small mb-2">Jawaban Terisi</div>
                            <div className="fw-bold fs-4 text-primary">{totalAnswered}/{relevantQuestions.length}</div>
                            <div className="text-muted small">Pertanyaan relevan</div>
                        </div>
                        <div className="rounded-3 p-2 bg-primary-subtle text-primary">
                            <i className="bi bi-list-check fs-5"></i>
                        </div>
                    </div>
                </div>
            </div>

            <div className="bg-white border rounded-3 shadow-sm p-3">
                <h4 className="fw-bold mb-2">Tracer Study Alumni</h4>
                <p className="text-muted mb-3">Lengkapi data tracer study agar sekolah dapat memantau perkembangan alumni.</p>
                <Link to="/alumni/tracer-study" className="btn btn-primary">
                    <i className="bi bi-clipboard-check me-2"></i>
                    {tracerFilled ? "Perbarui Tracer" : "Isi Tracer Study"}
                </Link>
            </div>
        </motion.div>
    );
};

export default AlumniDashboardPage;
