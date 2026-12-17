# DESIGN SYSTEM (BẤT BIẾN - ĐỒNG BỘ GEMINI CANVAS & DỊU MẮT)

> [!IMPORTANT]
> Toàn bộ ứng dụng giữ cố định bảng màu hài hòa, dịu mắt dưới đây để đảm bảo nhất quán trên mọi tính năng mới về sau:

## 1. Bảng màu chuẩn (Không dùng đỏ tươi neon `#dc2626` hay vàng rực)
- **Topbar:** Gradient đỏ rượu trầm dịu mắt `linear-gradient(135deg, #881337 0%, #9f1239 50%, #b91c1c 100%)`
- **Màu nhấn chính (Primary):** `--primary: #b91c1c`, `--primary-dark: #991b1b`, `--primary-light: #fef2f2`, `--primary-border: #fecaca`
- **Phân cấp nút để tránh chói mắt:**
  - **1 nút hành động chính duy nhất trên Hero/Form (`Primary`):** `bg-[#b91c1c] hover:bg-[#991b1b] text-white`
  - **Nút trên các thẻ lặp lại (Danh sách môn thi) & hành động phụ:** Nút viền dịu (`bg-rose-50/70 border border-rose-200 text-rose-800 hover:bg-[#b91c1c] hover:text-white`) hoặc `.btn-outline` (`bg-white border-slate-200 text-slate-800`) — tuyệt đối không đặt nhiều nút đỏ đặc cạnh nhau hoặc đặt nút đỏ trên nền vàng!
- **3 Thẻ Chế Độ Thi Độc Lập (UI chuẩn Ảnh 2):**
  1. **Thi thử Tiêu chuẩn:** Badge `bg-rose-50 text-rose-700`, ribbon `bg-[#b91c1c]`, nút `bg-[#b91c1c] hover:bg-[#991b1b]`
  2. **Ôn tập nhanh:** Badge `bg-amber-50 text-amber-800`, nút `bg-[#d97706] hover:bg-[#b45309]`
  3. **Tùy chỉnh bộ đề thi:** Badge `bg-blue-50 text-blue-700`, nút `bg-[#2563eb] hover:bg-[#1d4ed8]`
- **Nền & Văn bản:** `--bg: #f8fafc`, `--surface: #ffffff`, `--text: #0f172a`, `--text-muted: #475569`, `--border: #e2e8f0`

## 2. Bộ Icon & Typography
- Dùng thống nhất bộ icon SVG mảnh gọn (`lucide-react`) + hộp icon bo góc pastel (`w-11 h-11 rounded-xl`).
- Font: `Be Vietnam Pro` (`next/font/google`, subsets `latin, vietnamese`, weights `400–800`) với fallback `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
- Bo góc: Card `rounded-2xl` (`16px`), Button & Icon box `rounded-xl` (`12px`), Input/Select `9px` (`.field-input`).
