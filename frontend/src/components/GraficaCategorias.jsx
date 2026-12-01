import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { dinero } from '../utils/formato.js';

const COLORES = ['#2342E0', '#0FB5A5', '#FFB41F', '#E8484F', '#7A4DE8'];

export default function GraficaCategorias({ datos }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie data={datos} dataKey="ingresos" nameKey="categoria" innerRadius={62} outerRadius={100} paddingAngle={3} stroke="none">
          {datos.map((_, i) => <Cell key={i} fill={COLORES[i % COLORES.length]} />)}
        </Pie>
        <Tooltip formatter={(v) => dinero(v)} />
        <Legend verticalAlign="bottom" iconType="circle" />
      </PieChart>
    </ResponsiveContainer>
  );
}
