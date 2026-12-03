import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { dinero } from '../utils/formato.js';

const aFecha = (iso) => {
  const [anio, mes, dia] = iso.split('-').map(Number);
  return new Date(anio, mes - 1, dia);
};

const etiquetaCorta = (iso, agrupacion) => {
  const fecha = aFecha(iso);
  if (agrupacion === 'mes')
    return fecha.toLocaleDateString('es-MX', { month: 'short', year: '2-digit' });
  if (agrupacion === 'semana')
    return fecha.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
  return `${String(fecha.getDate()).padStart(2, '0')}/${String(fecha.getMonth() + 1).padStart(2, '0')}`;
};

const etiquetaLarga = (iso, agrupacion) => {
  const fecha = aFecha(iso);
  if (agrupacion === 'mes')
    return fecha.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });
  if (agrupacion === 'semana')
    return `Semana del ${fecha.toLocaleDateString('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })}`;
  return fecha.toLocaleDateString('es-MX', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export default function GraficaVentas({ datos, agrupacion = 'dia' }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={datos} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="relleno" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2342E0" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#2342E0" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#DDE2F0" strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="fecha"
          tickFormatter={(f) => etiquetaCorta(f, agrupacion)}
          tick={{ fill: '#5B6685', fontSize: 12 }}
          axisLine={false}
          tickLine={false}
          minTickGap={24}
        />
        <YAxis
          tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
          tick={{ fill: '#5B6685', fontSize: 12 }}
          axisLine={false}
          tickLine={false}
          width={48}
        />
        <Tooltip
          formatter={(v) => [dinero(v), 'Ingresos']}
          labelFormatter={(f) => etiquetaLarga(f, agrupacion)}
        />
        <Area type="monotone" dataKey="ingresos" stroke="#2342E0" strokeWidth={3} fill="url(#relleno)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
