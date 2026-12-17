import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Steal Time: Eclipse — Bot Dashboard',
  description: 'Web dashboard for Steal Time: Eclipse Discord bot'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
