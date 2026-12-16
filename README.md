# Luyện Thi Trắc Nghiệm Đa Môn (Product Web App)

Nền tảng ôn thi trắc nghiệm đa môn xây dựng bằng **Next.js (App Router) + Tailwind CSS** và **Supabase (Auth, PostgreSQL RLS, Storage)** — triển khai miễn phí trên **Vercel**.

## Tính năng chính
- **Trang chủ Đa môn:** Tìm kiếm môn học, xem số câu hỏi theo độ khó & số tài liệu.
- **Phân quyền 3 cấp độ:**
  - **Khách (Chưa đăng nhập):** Xem trang chủ & làm thử **5–10 câu** mỗi môn (server ẩn đáp án, chỉ trả tổng điểm).
  - **Học viên (`user`):** Thi chuẩn 50 câu/60 phút, Ôn tập tức thì, Tùy chỉnh đề, xem chi tiết đáp án, làm lại câu sai, Tra cứu ngân hàng đề, tải Tài liệu & lưu Lịch sử thi.
  - **Quản trị viên (`admin`):** Có toàn bộ quyền của học viên + Trang `/admin` để thêm/sửa/ẩn/xóa môn thi, thêm câu hỏi lẻ hoặc **Import hàng loạt từ `.docx` (tự nhận diện đáp án tô đỏ/in đậm)**, upload tài liệu và quản lý phân quyền tài khoản.

## Cài đặt Supabase & Chạy Local
1. Tạo project miễn phí trên [Supabase](https://supabase.com).
2. Vào **SQL Editor** và chạy lần lượt:
   - `supabase/schema.sql` (tạo bảng, trigger, RPC làm thử bảo mật, RLS & Storage bucket)
   - `supabase/seed_lsd.sql` (nạp sẵn môn **Lịch sử Đảng Cộng sản Việt Nam** với 325 câu hỏi)
3. Copy `.env.example` thành `.env.local` và điền `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (cũng như thêm 2 biến này vào **Vercel → Settings → Environment Variables**).
4. Đăng ký tài khoản của bạn trên web, rồi chạy lệnh SQL sau trong Supabase SQL Editor để cấp quyền Admin đầu tiên:
   ```sql
   update public.profiles set role = 'admin' where email = 'email-cua-ban@example.com';
   ```

## Quy chuẩn Giao diện (Bắt buộc giữ nguyên qua mọi lần nâng cấp)
- Toàn bộ màu sắc, typography, kích thước nút/input, bo góc, bóng đổ và bộ emoji chuẩn được khóa cứng tại [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) và [src/app/globals.css](./src/app/globals.css) (đồng bộ 100% với bản gốc `On_Thi_Lich_Su_Dang_325_Cau.html`).

## Lệnh phát triển & Kiểm thử
```bash
npm install
npm run typecheck
npm test
npm run build
```
