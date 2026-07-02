import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
  preload: true,
});

export const metadata = {
  title: 'Sistema de Gestión de Proyectos | Dashboard',
  description:
    'Plataforma profesional para la administración de tareas y proyectos empresariales',
  keywords: [
    'gestión de proyectos',
    'tareas',
    'dashboard',
    'productividad empresarial',
  ],
  authors: [{ name: 'ProyectosApp' }],
  openGraph: {
    title: 'Sistema de Gestión de Proyectos | Dashboard',
    description:
      'Plataforma profesional para la administración de tareas y proyectos empresariales',
    type: 'website',
    locale: 'es_ES',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${inter.variable} h-full`}>
      <body className={`${inter.className} min-h-full flex flex-col antialiased`}>
        {children}
      </body>
    </html>
  );
}
