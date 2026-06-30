import React from 'react';

const PageContainer = ({ children }) => {
    return (
        <div className="page-container-wrapper">
            {children}
        </div>
    );
};

export default PageContainer;
