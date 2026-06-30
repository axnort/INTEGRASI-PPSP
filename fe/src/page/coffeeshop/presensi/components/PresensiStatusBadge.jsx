import React from 'react';
import StatusBadge from '../../../../components/ui/StatusBadge.jsx';

function PresensiStatusBadge({ status = 'BELUM HADIR' }) {
  return (
    <StatusBadge
      active={status === 'HADIR'}
      activeText={status}
      inactiveText={status}
    />
  );
}

export default PresensiStatusBadge;
