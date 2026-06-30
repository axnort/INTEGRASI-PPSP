import React, { useState } from 'react';

/**
 * FlipBadge - Badge interaktif yang bisa di-flip untuk menampilkan detail
 *
 * @param {boolean} isDraft - Apakah status draft
 * @param {string} label - Label sisi depan
 * @param {string} keterangan - Keterangan sisi belakang
 */
const FlipBadge = ({ isDraft, keterangan, label }) => {
    const [isFlipped, setIsFlipped] = useState(false);

    return (
        <div 
            style={{ perspective: '1000px', cursor: 'pointer', display: 'inline-block', width: '110px', height: '24px' }}
            onClick={() => setIsFlipped(!isFlipped)}
            title="Klik untuk melihat detail"
        >
            <div 
                style={{
                    position: 'relative',
                    width: '100%',
                    height: '100%',
                    textAlign: 'center',
                    transition: 'transform 0.4s',
                    transformStyle: 'preserve-3d',
                    transform: isFlipped ? 'rotateX(180deg)' : 'rotateX(0deg)'
                }}
            >
                {/* Bagian Depan (Status) */}
                <div 
                    style={{
                        position: 'absolute',
                        width: '100%',
                        height: '100%',
                        backfaceVisibility: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}
                >
                    <span className={`badge ${isDraft ? 'bg-warning text-dark' : 'bg-success'} w-100 h-100 d-flex align-items-center justify-content-center`}>
                        {label}
                    </span>
                </div>
                
                {/* Bagian Belakang (Keterangan) */}
                <div 
                    style={{
                        position: 'absolute',
                        width: '100%',
                        height: '100%',
                        backfaceVisibility: 'hidden',
                        transform: 'rotateX(180deg)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: isDraft ? '#fff3cd' : '#d1e7dd',
                        color: isDraft ? '#664d03' : '#0f5132',
                        border: `1px solid ${isDraft ? '#ffecb5' : '#badbcc'}`,
                        borderRadius: '4px',
                        fontSize: '0.65rem',
                        lineHeight: '1'
                    }}
                    className="px-1 shadow-sm fw-medium"
                >
                    <span className="text-truncate w-100">{keterangan}</span>
                </div>
            </div>
        </div>
    );
};

export default FlipBadge;
