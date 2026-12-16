import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { getCurrentUserProfile } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Luyện Thi Trắc Nghiệm - Nền tảng ôn thi đa môn',
  description:
    'Hệ thống luyện đề trắc nghiệm đa môn thông minh: đề thi phân tầng Dễ đến Khó, tra cứu ngân hàng câu hỏi và quản lý tài liệu.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { profile } = await getCurrentUserProfile();

  return (
    <html lang="vi">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <Navbar profile={profile} />
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {children}
        </main>
        <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
          Nền tảng Luyện Thi Trắc Nghiệm Đa Môn • Dữ liệu ôn tập chuẩn hóa
        </footer>
      </body>
    </html>
  );
}
