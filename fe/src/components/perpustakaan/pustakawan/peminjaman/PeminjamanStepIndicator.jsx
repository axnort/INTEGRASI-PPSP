export default function PeminjamanStepIndicator({ currentStep }) {
    return (
        <div className="flex items-center justify-center px-3 py-3 sm:px-6 sm:py-4">
            {[1, 2, 3].map((step, index) => {
                const isActive = step === currentStep;
                const isComplete = step < currentStep;

                return (
                    <div key={step} className="flex items-center">
                        <div
                            className={`flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-semibold sm:h-8 sm:w-8 sm:text-[13px] ${
                                isActive || isComplete
                                    ? "bg-[#265F9C] text-white"
                                    : "bg-slate-100 text-slate-500"
                            }`}
                        >
                            {step}
                        </div>
                        {index < 2 && (
                            <div
                                className={`mx-1.5 h-0.5 w-10 sm:mx-2 sm:w-24 ${
                                    isComplete ? "bg-[#265F9C]" : "bg-slate-200"
                                }`}
                            />
                        )}
                    </div>
                );
            })}
        </div>
    );
}
