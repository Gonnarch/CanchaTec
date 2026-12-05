const estilos = {
  disponible: { caja: 'bg-pitch-50 text-pitch-700 ring-pitch-200', punto: 'bg-pitch-500' },
  mantenimiento: { caja: 'bg-amber-50 text-amber-700 ring-amber-200', punto: 'bg-amber-500' },
  inhabilitada: { caja: 'bg-rose-50 text-rose-700 ring-rose-200', punto: 'bg-rose-500' },
};

export default function EstadoCancha({ estado }) {
  const e = estilos[estado] || estilos.disponible;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ring-1 ring-inset ${e.caja}`}>
      <span className="relative flex h-1.5 w-1.5">
        {estado === 'disponible' && <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${e.punto}`} />}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${e.punto}`} />
      </span>
      {estado}
    </span>
  );
}
