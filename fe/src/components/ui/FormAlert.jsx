import React from 'react';

const FormAlert = ({ message, type = "danger", className = "mb-0" }) => {
    if (!message) return null;
    
    const displayMessage = Array.isArray(message) ? message[0] : message;

    return (
        <div className={`alert alert-${type} ${className}`}>
            {displayMessage}
        </div>
    );
};

export default FormAlert;
