import './globals.css';
import { AuthProvider } from '@/context/AuthContext';

export const metadata = {
  title: 'CanchaTec — Reservas del polideportivo Tecsup',
  description: 'Reserva las canchas sintéticas y la losa deportiva de Tecsup',
};

export const viewport = {
  themeColor: '#05241a',
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-canvas text-ink">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
