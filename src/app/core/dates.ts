/** Datas de prazo são guardadas como 'aaaa-mm-dd' no fuso local. */
export function isoDay(offset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const short = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' });

export function dueLabel(due: string): string {
  if (due === isoDay()) return 'Hoje';
  if (due === isoDay(1)) return 'Amanhã';
  if (due === isoDay(-1)) return 'Ontem';
  return short.format(new Date(due + 'T12:00')).replace('.', '');
}

export function ago(ts: number): string {
  const min = Math.floor((Date.now() - ts) / 60000);
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'ontem';
  if (d < 7) return `há ${d} dias`;
  return short.format(ts).replace('.', '');
}
