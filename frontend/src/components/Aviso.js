import { AlertTriangle, CheckCircle2, X, XCircle } from 'lucide-react';

export default function Aviso({ tipo = 'error', children, onClose }) {
  if (!children) return null;
  const estilos = {
    error: { caja: 'border-rose-200 bg-rose-50 text-rose-800', icono: XCircle, color: 'text-rose-500' },
    ok: { caja: 'border-pitch-200 bg-pitch-50 text-pitch-800', icono: CheckCircle2, color: 'text-pitch-600' },
    warn: { caja: 'border-amber-200 bg-amber-50 text-amber-900', icono: AlertTriangle, color: 'text-amber-500' },
  };
  const e = estilos[tipo] || estilos.error;
  const Icono = e.icono;
  return (
    <div role="status" className={`mb-4 flex animate-fade-up items-start gap-3 rounded-xl border px-4 py-3 text-sm ${e.caja}`}>
      <Icono className={`mt-0.5 h-4 w-4 shrink-0 ${e.color}`} />
      <span className="flex-1 leading-relaxed">{children}</span>
      {onClose && (
        <button onClick={onClose} className="-mr-1 rounded-md p-0.5 opacity-50 transition hover:bg-black/5 hover:opacity-100" aria-label="Cerrar">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
