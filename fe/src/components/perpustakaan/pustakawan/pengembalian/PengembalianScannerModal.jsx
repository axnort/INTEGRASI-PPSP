import { useEffect, useState } from "react";

import StepPertama from "./StepPertama.jsx";
import StepKedua from "./StepKedua.jsx";
import StepKetiga from "./StepKetiga.jsx";

export default function PengembalianScannerModal({ isOpen, onClose, onSuccess }) {
    const [step, setStep] = useState(1);
    const [selectedAnggota, setSelectedAnggota] = useState(null);
    const [activeLoans, setActiveLoans] = useState([]);
    const [selectedLoans, setSelectedLoans] = useState([]);

    useEffect(() => {
        if (!isOpen) return undefined;

        const resetTimer = window.setTimeout(() => {
            setStep(1);
            setSelectedAnggota(null);
            setActiveLoans([]);
            setSelectedLoans([]);
        }, 0);

        return () => window.clearTimeout(resetTimer);
    }, [isOpen]);

    const handleClose = () => {
        setStep(1);
        setSelectedAnggota(null);
        setActiveLoans([]);
        setSelectedLoans([]);
        onClose();
    };

    return (
        <>
            {step === 1 && (
                <StepPertama
                    isOpen={isOpen}
                    onClose={handleClose}
                    onNext={(anggota, loans) => {
                        setSelectedAnggota(anggota);
                        setActiveLoans(loans);
                        setStep(2);
                    }}
                />
            )}

            {step === 2 && (
                <StepKedua
                    isOpen={isOpen}
                    loans={activeLoans}
                    onClose={handleClose}
                    onBack={() => setStep(1)}
                    onNext={(loans) => {
                        setSelectedLoans(loans);
                        setStep(3);
                    }}
                />
            )}

            {step === 3 && (
                <StepKetiga
                    isOpen={isOpen}
                    anggota={selectedAnggota}
                    loans={selectedLoans}
                    onClose={handleClose}
                    onBack={() => setStep(2)}
                    onSuccess={(payload) => {
                        onSuccess?.(payload);
                        handleClose();
                    }}
                />
            )}
        </>
    );
}
