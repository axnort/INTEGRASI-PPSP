import { useEffect, useState } from "react";
import StepPertama from "./StepPertama";
import StepKedua from "./StepKedua";
import StepKetiga from "./StepKetiga";

export default function PeminjamanScannerModal({
  isOpen,
  onClose,
  onSuccess,
}) {
    const [step, setStep] = useState(1);
    const [selectedSiswa, setSelectedSiswa] = useState(null);
    const [selectedCopyBuku, setSelectedCopyBuku] = useState([]);

    useEffect(() => {
        if (!isOpen) return undefined;

        const resetTimer = window.setTimeout(() => {
          setStep(1);
          setSelectedSiswa(null);
          setSelectedCopyBuku([]);
        }, 0);

        return () => window.clearTimeout(resetTimer);
    }, [isOpen]);

    const handleClose = () => {
        setStep(1);
        setSelectedSiswa(null);
        setSelectedCopyBuku([]);
        onClose();
    };

  return (

    <>
    {step === 1 && (
        <StepPertama
      isOpen={isOpen}
      onClose={handleClose}
      onNext = {(siswa) => {
        setSelectedSiswa(siswa);
        setStep(2);
      }}
    />
    )}

    {step === 2 && (
                <StepKedua
      isOpen={isOpen}
      anggota={selectedSiswa}
      onClose={handleClose}
      onNext = {(copyBuku) => {
        setSelectedCopyBuku(copyBuku);
        setStep(3);
      }}
      onBack={() => setStep(1)}
    />
    )}

    {step === 3 && (
        <StepKetiga
          isOpen={isOpen}
          onClose={handleClose}
          siswa={selectedSiswa}
          copyBuku={selectedCopyBuku}
          onBack={() => setStep(2)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}
