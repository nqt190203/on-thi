import type { Metadata } from 'next';
import { Be_Vietnam_Pro } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { getCurrentUserProfile } from '@/lib/supabase/server';

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-be-vietnam',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Ôn Thi Trắc Nghiệm - Hệ thống Luyện đề Đa môn',
  description:
    'Ngân hàng câu hỏi chuẩn hóa • Đề thi phân tầng Dễ → Khó',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { profile } = await getCurrentUserProfile();

  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body
        className={beVietnamPro.className}
        style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}
      >
        <Navbar profile={profile} />
        <main className="container" style={{ flex: 1 }}>
          {children}
        </main>
      </body>
    </html>
  );
}
