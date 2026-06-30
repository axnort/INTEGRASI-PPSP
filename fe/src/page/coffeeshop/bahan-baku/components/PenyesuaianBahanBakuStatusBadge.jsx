import React from 'react';
import StatusBadge from '../../../../components/ui/StatusBadge.jsx';

const STATUS_META = {
  untouched: {
    label: 'Belum diubah',
    active: false,
  },
  reviewed: {
    label: 'Sudah dicek',
    active: true,
  },
  changed: {
    label: 'Sudah diubah',
    active: true,
  },
  invalid: {
    label: 'Perlu diperbaiki',
    active: false,
  },
};

function PenyesuaianBahanBakuStatusBadge({
  status = 'untouched',
  label = '',
}) {
  const resolvedMeta = STATUS_META[status] ?? STATUS_META.untouched;
  const text = label || resolvedMeta.label;

  return (
    <StatusBadge
      active={resolvedMeta.active}
      activeText={text}
      inactiveText={text}
    />
  );
}

export default PenyesuaianBahanBakuStatusBadge;
