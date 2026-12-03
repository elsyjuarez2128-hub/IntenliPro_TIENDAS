export const isoFecha = (fecha) => {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
};

export const hoyISO = () => isoFecha(new Date());

export const sumarDias = (iso, dias) => {
  const [anio, mes, dia] = iso.split('-').map(Number);
  const fecha = new Date(anio, mes - 1, dia);
  fecha.setDate(fecha.getDate() + dias);
  return isoFecha(fecha);
};

export const sumarMeses = (iso, meses) => {
  const [anio, mes, dia] = iso.split('-').map(Number);
  const fecha = new Date(anio, mes - 1, 1);
  fecha.setMonth(fecha.getMonth() + meses);
  const ultimoDia = new Date(fecha.getFullYear(), fecha.getMonth() + 1, 0).getDate();
  fecha.setDate(Math.min(dia, ultimoDia));
  return isoFecha(fecha);
};

export const PRESETS = [
  { id: '7d', label: '7 días', tipo: 'dias', valor: 7 },
  { id: '30d', label: '30 días', tipo: 'dias', valor: 30 },
  { id: '90d', label: '90 días', tipo: 'dias', valor: 90 },
  { id: '6m', label: '6 meses', tipo: 'meses', valor: 6 },
  { id: '12m', label: '12 meses', tipo: 'meses', valor: 12 },
  { id: 'todo', label: 'Todo' },
];

export const rangoPreset = (id) => {
  const preset = PRESETS.find((p) => p.id === id) || PRESETS[1];
  if (preset.id === 'todo') return { preset: 'todo', desde: '', hasta: '' };

  const hasta = hoyISO();
  const desde =
    preset.tipo === 'dias'
      ? sumarDias(hasta, -(preset.valor - 1))
      : sumarMeses(hasta, -preset.valor);

  return { preset: preset.id, desde, hasta };
};

export const fechaCorta = (iso) => {
  if (!iso) return '';
  return new Date(`${iso}T12:00:00`).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatoRango = (rango) => {
  if (!rango?.desde || !rango?.hasta) return 'Todo el historial';
  return `${fechaCorta(rango.desde)} – ${fechaCorta(rango.hasta)}`;
};
