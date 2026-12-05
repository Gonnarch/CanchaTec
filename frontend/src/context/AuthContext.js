'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken } from '@/lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(true);

  const refrescar = useCallback(async () => {
    if (!getToken()) {
      setUsuario(null);
      return null;
    }
    try {
      const u = await api('/auth/me');
      setUsuario(u);
      return u;
    } catch {
      setToken(null);
      setUsuario(null);
      return null;
    }
  }, []);

  useEffect(() => {
    refrescar().finally(() => setCargando(false));
  }, [refrescar]);

  async function login(email, password) {
    const { token, usuario } = await api('/auth/login', { method: 'POST', body: { email, password } });
    setToken(token);
    setUsuario(usuario);
    return usuario;
  }

  async function registrar(datos) {
    const { token, usuario } = await api('/auth/register', { method: 'POST', body: datos });
    setToken(token);
    setUsuario(usuario);
    return usuario;
  }

  function logout() {
    setToken(null);
    setUsuario(null);
  }

  return (
    <AuthContext.Provider value={{ usuario, cargando, login, registrar, logout, refrescar }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
