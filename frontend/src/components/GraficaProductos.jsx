import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export default function GraficaProductos({ datos }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={datos} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid stroke="#DDE2F0" strokeDasharray="3 3" horizontal={false} />
        <XAxis type="number" tick={{ fill: '#5B6685', fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="nombre" width={150} tick={{ fill: '#0C1530', fontSize: 12 }} axisLine={false} tickLine={false} />
        <Tooltip formatter={(v) => [v, 'Unidades vendidas']} cursor={{ fill: 'rgba(35,66,224,.06)' }} />
        <Bar dataKey="unidades" fill="#0FB5A5" radius={[0, 6, 6, 0]} barSize={22} />
      </BarChart>
    </ResponsiveContainer>
  );
}
