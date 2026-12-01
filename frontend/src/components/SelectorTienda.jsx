export default function SelectorTienda({ tiendas, valor, onChange, id = 'tienda', etiqueta = 'Sucursal', oscuro = false }) {
  return (
    <label className={oscuro ? 'campo campo-oscuro' : 'campo'} htmlFor={id}>
      <span>{etiqueta}</span>
      <select id={id} value={valor} onChange={(e) => onChange(e.target.value)}>
        <option value="" disabled>Selecciona una sucursal</option>
        {tiendas.map((t) => (
          <option key={t._id} value={t._id}>{t.nombre} · {t.ciudad}</option>
        ))}
      </select>
    </label>
  );
}
