import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'OpsDesk IT Helpdesk — Enterprise Support & Ticket Management',
  description:
    'Enterprise IT Helpdesk and Support Ticket Management platform for employees, support engineers, and system administrators.',
  openGraph: {
    title: 'OpsDesk IT Helpdesk — Enterprise Support & Ticket Management',
    description:
      'Enterprise IT Helpdesk and Support Ticket Management platform for employees, support engineers, and system administrators.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'OpsDesk IT Helpdesk — Enterprise Support & Ticket Management',
    description:
      'Enterprise IT Helpdesk and Support Ticket Management platform for employees, support engineers, and system administrators.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#F8FAFC] text-[#1E293B] antialiased selection:bg-[#FFF7ED] selection:text-[#EA580C]"
      >
        {children}
      </body>
    </html>
  );
}
