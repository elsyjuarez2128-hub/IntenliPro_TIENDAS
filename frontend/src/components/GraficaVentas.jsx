import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { dinero } from '../utils/formato.js';

const corta = (f) => f.slice(8, 10) + '/' + f.slice(5, 7);

export default function GraficaVentas({ datos }) {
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
        <XAxis dataKey="fecha" tickFormatter={corta} tick={{ fill: '#5B6685', fontSize: 12 }} axisLine={false} tickLine={false} minTickGap={24} />
        <YAxis tickFormatter={(v) => `$${Math.round(v / 1000)}k`} tick={{ fill: '#5B6685', fontSize: 12 }} axisLine={false} tickLine={false} width={48} />
        <Tooltip formatter={(v) => [dinero(v), 'Ingresos']} labelFormatter={corta} />
        <Area type="monotone" dataKey="ingresos" stroke="#2342E0" strokeWidth={3} fill="url(#relleno)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
