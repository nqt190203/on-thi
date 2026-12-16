# DESIGN SYSTEM (BẤT BIẾN - ĐỒNG BỘ 100% PHONG CÁCH GEMINI CANVAS / ẢNH 2)

> [!IMPORTANT]
> Toàn bộ ứng dụng (Trang chủ, Đăng nhập, Phòng thi, Kết quả, Tra cứu, Lịch sử và Quản trị Admin) **BẮT BUỘC** sử dụng chung một ngôn ngữ thiết kế thống nhất theo bản Gemini Web Canvas:

## 1. Bảng màu & Thẻ
- **Topbar:** Gradient đỏ đậm `linear-gradient(135deg, #991b1b 0%, #b91c1c 60%, #dc2626 100%)`.
- **Nền chung:** `#f8fafc` (`bg-slate-50`), Card trắng `#ffffff` (`rounded-2xl border border-slate-200 shadow-sm`).
- **Màu nhấn chức năng:**
  - Tiêu chuẩn / Hành động chính: Đỏ `#dc2626` / `#b91c1c` (`bg-red-600 hover:bg-red-700`) + badge `bg-rose-100 text-rose-700`
  - Ôn tập nhanh / Cảnh báo: Vàng cam `#f59e0b` (`bg-amber-500 hover:bg-amber-600`) + badge `bg-amber-100 text-amber-800`
  - Tùy chỉnh / Chỉnh sửa: Xanh dương `#2563eb` (`bg-blue-600 hover:bg-blue-700`) + badge `bg-blue-100 text-blue-700`
  - Thành công / Đáp án đúng: Xanh lục `#15803d` (`bg-emerald-700`) + `bg-emerald-50 border-emerald-300`
- **KHÔNG** dùng nền đen (`bg-slate-900`) làm banner trên giao diện sáng.

## 2. Bộ Icon & Typography
- **Icon:** Dùng thống nhất bộ icon SVG mảnh gọn (`lucide-react`) đặt trong ô vuông bo góc pastel (`w-11 h-11 rounded-xl`) cho đầu mục/thẻ, và icon `w-4 h-4` trong nút bấm/checklist. **KHÔNG** dùng emoji thô rời rạc trên nút bấm hay tiêu đề.
- **Font:** `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
- **Bo góc:** Card `rounded-2xl` (`16px`), Button & Icon box `rounded-xl` (`12px`), Input/Select `9px` (`.field-input`).
