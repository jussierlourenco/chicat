import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SwRegistrar } from '@/components/SwRegistrar';

export const metadata: Metadata = {
  title: 'Little English Adventure',
  description: 'Jogo lúdico offline de inglês para criança de 7–8 anos.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'English Cat',
  },
  other: {
    'apple-mobile-web-app-capable': 'yes',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#895447',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen antialiased bg-[#FFF8EE] text-[#3C3433]">
        <SwRegistrar />
        {children}
      </body>
    </html>
  );
}
