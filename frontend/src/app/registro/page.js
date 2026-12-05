'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Hash, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import AuthLayout from '@/components/AuthLayout';
import Aviso from '@/components/Aviso';

export default function RegistroPage() {
  const { registrar, usuario, cargando } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ nombre: '', email: '', codigo: '', password: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!cargando && usuario) router.replace('/');
  }, [usuario, cargando, router]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    if (!form.email.toLowerCase().endsWith('@tecsup.edu.pe')) {
      return setError('Usa tu correo institucional @tecsup.edu.pe');
    }
    setEnviando(true);
    try {
      await registrar(form);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  const Campo = ({ icon: Icon, children }) => (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
      {children}
    </div>
  );

  return (
    <AuthLayout titulo="Crea tu cuenta" subtitulo="Solo para estudiantes de Tecsup. Toma menos de un minuto.">
      <Aviso>{error}</Aviso>
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-[13px] font-medium text-stone-600">Nombre completo</label>
          {Campo({ icon: User, children: <input className="input pl-10" value={form.nombre} onChange={set('nombre')} required /> })}
        </div>
        <div>
          <label className="mb-1.5 block text-[13px] font-medium text-stone-600">Correo institucional</label>
          {Campo({
            icon: Mail,
            children: (
              <input
                className="input pl-10"
                type="email"
                placeholder="nombre.apellido@tecsup.edu.pe"
                value={form.email}
                onChange={set('email')}
                required
              />
            ),
          })}
        </div>
        <div>
          <label className="mb-1.5 flex items-center justify-between text-[13px] font-medium text-stone-600">
            Código de alumno <span className="text-xs font-normal text-stone-400">Opcional</span>
          </label>
          {Campo({ icon: Hash, children: <input className="input pl-10" value={form.codigo} onChange={set('codigo')} /> })}
        </div>
        <div>
          <label className="mb-1.5 block text-[13px] font-medium text-stone-600">Contraseña</label>
          {Campo({
            icon: Lock,
            children: (
              <input
                className="input pl-10"
                type="password"
                minLength={8}
                placeholder="Mínimo 8 caracteres"
                value={form.password}
                onChange={set('password')}
                required
              />
            ),
          })}
        </div>
        <button className="btn-primary group mt-2 w-full py-3" disabled={enviando}>
          {enviando ? 'Creando cuenta…' : 'Registrarme'}
          {!enviando && <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />}
        </button>
      </form>
      <p className="mt-8 text-center text-sm text-stone-500">
        ¿Ya tienes cuenta?{' '}
        <Link href="/login" className="font-semibold text-pitch-700 underline-offset-4 hover:underline">
          Inicia sesión
        </Link>
      </p>
    </AuthLayout>
  );
}
