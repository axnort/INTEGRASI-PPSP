import React from 'react';
import PageContainer from '../ui/PageContainer';
import { PageRow, PageCol } from '../ui/PageLayout';
export const DashboardKeuanganSkeleton = () => (
    <>
        <PageContainer>
            <h5 className="mb-3 placeholder-glow"><span className="placeholder col-3"></span></h5>
            <PageRow className="align-items-stretch">
                {[1, 2].map(i => (
                    <PageCol key={i} size={6} className="d-flex flex-column">
                        <div className="card shadow-sm border-0 mb-4 flex-fill placeholder-glow dash-card">
                            <div className="card-body">
                                <h5 className="card-title mb-4"><span className="placeholder col-5"></span></h5>
                                <div className="row mb-4 text-center">
                                    <div className="col-4 border-end">
                                        <div className="mb-2"><span className="placeholder col-8"></span></div>
                                        <h4><span className="placeholder col-6"></span></h4>
                                    </div>
                                    <div className="col-4 border-end">
                                        <div className="mb-2"><span className="placeholder col-8"></span></div>
                                        <h4><span className="placeholder col-6"></span></h4>
                                    </div>
                                    <div className="col-4">
                                        <div className="mb-2"><span className="placeholder col-8"></span></div>
                                        <h4><span className="placeholder col-6"></span></h4>
                                    </div>
                                </div>
                                <div className="mt-4">
                                    <div className="d-flex justify-content-between mb-2">
                                        <span className="placeholder col-3"></span>
                                        <span className="placeholder col-1"></span>
                                    </div>
                                    <div className="progress dash-progress-container">
                                        <div className="progress-bar bg-secondary opacity-25" style={{ width: '100%' }}></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </PageCol>
                ))}
            </PageRow>
            <h5 className="mb-3 mt-2 placeholder-glow"><span className="placeholder col-2"></span></h5>
            <PageRow>
                {[1, 2].map(i => (
                    <PageCol key={i} size={6}>
                        <div className="card shadow-sm border-0 mb-4 placeholder-glow dash-card">
                            <div className="card-header bg-white border-bottom">
                                <h6 className="m-0"><span className="placeholder col-4"></span></h6>
                            </div>
                            <div className="card-body p-4 text-center">
                                <div className="spinner-border text-secondary opacity-50 my-4" role="status"></div>
                            </div>
                        </div>
                    </PageCol>
                ))}
            </PageRow>
        </PageContainer>
    </>
);

export const DashboardRKTSkeleton = () => (
    <>
        <PageContainer>
            <h5 className="mb-3 placeholder-glow"><span className="placeholder col-3"></span></h5>
            <PageRow className="align-items-stretch">
                {[1, 2, 3, 4].map(i => (
                    <PageCol key={i} size={3} className="d-flex">
                        <div className="card shadow-sm border-0 mb-4 w-100 placeholder-glow dash-card">
                            <div className="card-body d-flex flex-column justify-content-center">
                                <h6 className="card-title mb-2"><span className="placeholder col-6"></span></h6>
                                <h5 className="mb-0"><span className="placeholder col-8"></span></h5>
                            </div>
                        </div>
                    </PageCol>
                ))}
            </PageRow>
            <div className="card shadow-sm border-0 mb-5 placeholder-glow dash-card">
                <div className="card-body">
                    <h6 className="mb-2"><span className="placeholder col-3"></span></h6>
                    <div className="progress dash-progress-container">
                        <div className="progress-bar bg-secondary opacity-25" style={{ width: '100%' }}></div>
                    </div>
                    <small className="mt-2 d-block"><span className="placeholder col-5"></span></small>
                </div>
            </div>
            <h5 className="mb-3 placeholder-glow"><span className="placeholder col-4"></span></h5>
            <PageRow>
                {[1, 2, 3].map(i => (
                    <PageCol key={i} size={4}>
                        <div className="card shadow-sm border-0 mb-4 placeholder-glow dash-card">
                            <div className="card-body">
                                <h6 className="card-title mb-2"><span className="placeholder col-5"></span></h6>
                                <h3 className="mb-0"><span className="placeholder col-3"></span></h3>
                            </div>
                        </div>
                    </PageCol>
                ))}
            </PageRow>
            <div className="card shadow-sm border-0 mb-4 placeholder-glow dash-card">
                <div className="card-header bg-white border-bottom">
                    <h6 className="m-0"><span className="placeholder col-3"></span></h6>
                </div>
                <div className="card-body p-4 text-center">
                    <div className="spinner-border text-secondary opacity-50 my-4" role="status"></div>
                </div>
            </div>
        </PageContainer>
    </>
);
