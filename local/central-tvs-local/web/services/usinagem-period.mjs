export const PERIOD_KEY = 'usinagemFiltersV2';
export function periodRange(period = '30', custom = {}, now = new Date()) {
  const end = new Date(now); end.setHours(0, 0, 0, 0);
  const from = new Date(end);
  const to = new Date(end); to.setDate(to.getDate() + 1);
  if (period === 'custom') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(custom.start || '') || !/^\d{4}-\d{2}-\d{2}$/.test(custom.end || '')) throw new Error('Informe as datas inicial e final.');
    const first = new Date(custom.start + 'T00:00:00');
    const last = new Date(custom.end + 'T00:00:00');
    if (!Number.isFinite(+first) || !Number.isFinite(+last) || first > last) throw new Error('O período informado é inválido.');
    last.setDate(last.getDate() + 1);
    return { from: first, to: last };
  }
  if (period === 'yesterday') { from.setDate(from.getDate() - 1); return { from, to: end }; }
  if (period === 'month') from.setDate(1);
  else if (period !== 'today') from.setDate(from.getDate() - (period === '7' ? 6 : 29));
  return { from, to };
}

export function periodLabel(range) {
  const last = new Date(range.to); last.setMilliseconds(last.getMilliseconds() - 1);
  return `${new Date(range.from).toLocaleDateString('pt-BR')} a ${last.toLocaleDateString('pt-BR')}`;
}
