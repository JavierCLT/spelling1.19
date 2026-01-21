import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Spelling Tutor - Learn to Spell!',
  description: 'Interactive spelling tutor for kindergarten and early elementary students',
  manifest: '/manifest.json',
  themeColor: '#6366f1',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <script src="/register-sw.js" defer />
      </head>
      <body className="antialiased">
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
          {children}
        </div>
      </body>
    </html>
  );
}
