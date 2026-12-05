'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Lock, Mail } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import AuthLayout from '@/components/AuthLayout';
import Aviso from '@/components/Aviso';

export default function LoginPage() {
  const { login, usuario, cargando } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!cargando && usuario) router.replace(usuario.rol === 'encargado' ? '/admin' : '/');
  }, [usuario, cargando, router]);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await login(form.email, form.password);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AuthLayout titulo="Bienvenido de vuelta" subtitulo="Ingresa con tu correo institucional para reservar.">
      <Aviso>{error}</Aviso>
      <form onSubmit={onSubmit} className="space-y-5">
        <div>
          <label className="mb-1.5 block text-[13px] font-medium text-stone-600">Correo</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              className="input pl-10"
              type="email"
              placeholder="nombre.apellido@tecsup.edu.pe"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-[13px] font-medium text-stone-600">Contraseña</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              className="input pl-10"
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </div>
        </div>
        <button className="btn-primary group w-full py-3" disabled={enviando}>
          {enviando ? 'Ingresando…' : 'Ingresar'}
          {!enviando && <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />}
        </button>
      </form>
      <p className="mt-8 text-center text-sm text-stone-500">
        ¿No tienes cuenta?{' '}
        <Link href="/registro" className="font-semibold text-pitch-700 underline-offset-4 hover:underline">
          Regístrate
        </Link>
      </p>
    </AuthLayout>
  );
}
