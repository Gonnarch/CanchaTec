'use client';

import { useEffect, useState } from 'react';

// Fotos reales del polideportivo (mejoradas y recortadas en distintos encuadres).
// Para agregar más, pon el archivo en /public/img y súmalo aquí.
export const FOTOS = [
  { src: '/img/polideportivo-1.webp', alt: 'Losa deportiva del polideportivo Tecsup', etiqueta: 'Losa deportiva', pos: '50% 60%' },
  { src: '/img/polideportivo-2.webp', alt: 'Tablero de básquet de la losa deportiva', etiqueta: 'Básquet y fulbito', pos: '50% 50%' },
  { src: '/img/polideportivo-3.webp', alt: 'Losa deportiva con las canchas de grass al fondo', etiqueta: 'Polideportivo Tecsup', pos: '50% 50%' },
];

// Fondo de imágenes que se van alternando con zoom lento (efecto Ken Burns)
export default function FondoCancha({ intervalo = 6500, overlay = 'auth', mostrarEtiqueta = false, className = '' }) {
  const [actual, setActual] = useState(0);

  useEffect(() => {
    const reducido = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducido) return;
    const id = setInterval(() => setActual((i) => (i + 1) % FOTOS.length), intervalo);
    return () => clearInterval(id);
  }, [intervalo]);

  const capas = {
    auth: 'bg-[linear-gradient(90deg,rgba(15,29,14,0.9)_0%,rgba(15,29,14,0.62)_55%,rgba(15,29,14,0.35)_100%),linear-gradient(180deg,rgba(15,29,14,0.55)_0%,transparent_35%,rgba(15,29,14,0.92)_100%)]',
    banner: 'bg-[linear-gradient(100deg,rgba(15,29,14,0.94)_0%,rgba(15,29,14,0.78)_45%,rgba(15,29,14,0.35)_100%)]',
  };

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {FOTOS.map((f, i) => (
        <img
          key={f.src}
          src={f.src}
          alt=""
          style={{ objectPosition: f.pos }}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-[1400ms] ease-out ${
            i === actual ? 'kenburns opacity-100' : 'opacity-0'
          }`}
          loading={i === 0 ? 'eager' : 'lazy'}
          decoding="async"
        />
      ))}
      <div className={`absolute inset-0 ${capas[overlay]}`} />
      <div className="grain absolute inset-0" />

      {mostrarEtiqueta && (
        <div className="absolute bottom-6 right-6 flex items-center gap-3">
          <span className="rounded-full border border-white/15 bg-black/25 px-3 py-1 text-[11px] font-medium tracking-wide text-white/80 backdrop-blur">
            {FOTOS[actual].etiqueta}
          </span>
          <div className="flex gap-1.5">
            {FOTOS.map((f, i) => (
              <span
                key={f.src}
                className={`h-1.5 rounded-full transition-all duration-500 ${i === actual ? 'w-6 bg-volt-400' : 'w-1.5 bg-white/40'}`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
