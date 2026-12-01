export default function TarjetaEstadistica({ titulo, valor, color, nota }) {
  return (
    <div className="kpi" style={{ '--kpi': color }}>
      <span className="kpi-titulo">{titulo}</span>
      <strong className="kpi-valor">{valor}</strong>
      {nota && <span className="kpi-nota">{nota}</span>}
    </div>
  );
}
