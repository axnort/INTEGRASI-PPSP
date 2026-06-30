import Swal from "sweetalert2";

export function showPerpustakaanAlert(options) {
    const {
        didOpen,
        ...alertOptions
    } = options;

    if (alertOptions.icon === "success" && alertOptions.timer === undefined) {
        alertOptions.timer = 1600;
        alertOptions.showConfirmButton = false;
    }

    if (alertOptions.showCancelButton) {
        alertOptions.cancelButtonColor = "#F59E0B";
        alertOptions.reverseButtons = true;

        alertOptions.confirmButtonColor = alertOptions.icon === "warning"
            ? "#B42318"
            : "#265F9C";
    }

    return Swal.fire({
        ...alertOptions,
        didOpen: (...args) => {
            const container = Swal.getContainer();

            if (container) {
                container.style.zIndex = "10050";
            }

            didOpen?.(...args);
        },
    });
}
