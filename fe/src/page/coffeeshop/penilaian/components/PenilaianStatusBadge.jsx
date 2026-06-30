import React from 'react';
import StatusBadge from '../../../../components/ui/StatusBadge.jsx';

function PenilaianStatusBadge({ isVerified = false }) {
  return (
    <StatusBadge
      active={isVerified}
      activeText="Diverifikasi"
      inactiveText="Menunggu Verifikasi"
    />
  );
}

export default PenilaianStatusBadge;
