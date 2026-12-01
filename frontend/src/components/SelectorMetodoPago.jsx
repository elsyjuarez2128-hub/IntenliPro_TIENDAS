const OPCIONES = [
  { id: 'tarjeta', titulo: 'Tarjeta', detalle: 'Crédito o débito (simulado)', logo: '💳' },
  { id: 'paypal', titulo: 'PayPal', detalle: 'Sandbox o modo simulado', logo: 'P' },
];

export default function SelectorMetodoPago({ valor, onChange }) {
  return (
    <div className="metodos-pago" role="radiogroup" aria-label="Método de pago">
      {OPCIONES.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={valor === o.id}
          className={`metodo-opcion ${valor === o.id ? 'activo' : ''}`}
          onClick={() => onChange(o.id)}
        >
          <span className={`metodo-logo ${o.id === 'paypal' ? 'metodo-logo-paypal' : ''}`} aria-hidden="true">
            {o.logo}
          </span>
          <span className="metodo-texto">
            <strong>{o.titulo}</strong>
            <small>{o.detalle}</small>
          </span>
          <span className="metodo-check" aria-hidden="true">✓</span>
        </button>
      ))}
    </div>
  );
}
