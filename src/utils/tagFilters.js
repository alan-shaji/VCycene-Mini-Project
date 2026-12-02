export const FILTER_TAGS = [
  {
    id: 'ALL',
    label: 'All Tickets',
    matches: () => true
  },
  {
    id: 'URGENT_P1',
    label: 'Urgent (P1)',
    matches: (t) => t.analysis?.tier === 'P1'
  },
  {
    id: 'REPLY_SLA',
    label: '1-Day Reply SLA',
    matches: (t) =>
      t.status !== 'resolved' &&
      Array.isArray(t.analysis?.ruleBadges) &&
      t.analysis.ruleBadges.some((b) => b.toLowerCase().includes('overdue') || b.toLowerCase().includes('reply'))
  },
  {
    id: 'REFUND_30D',
    label: '30-Day Refund Window',
    matches: (t) =>
      Array.isArray(t.analysis?.ruleBadges) &&
      t.analysis.ruleBadges.some((b) => b.toLowerCase().includes('30-day') || b.toLowerCase().includes('refund'))
  },
  {
    id: 'DAMAGE_14D',
    label: '14-Day Damage Window',
    matches: (t) =>
      Array.isArray(t.analysis?.ruleBadges) &&
      t.analysis.ruleBadges.some((b) => b.toLowerCase().includes('14-day') || b.toLowerCase().includes('damage'))
  },
  {
    id: 'WAREHOUSE_REFUND',
    label: 'Warehouse Refund Check',
    matches: (t) =>
      t.status === 'waiting on warehouse' ||
      (Array.isArray(t.analysis?.ruleBadges) &&
        t.analysis.ruleBadges.some((b) => b.toLowerCase().includes('warehouse')))
  },
  {
    id: 'FW_241_CLUSTER',
    label: 'Firmware 2.4.1 Cluster',
    matches: (t) => Boolean(t.analysis?.isFirmwareBugCluster)
  }
];