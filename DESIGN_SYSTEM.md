# DESIGN SYSTEM (BẤT BIẾN - KHÓA CHUẨN THEO BẢN GEMINI WEB GỐC)

> [!IMPORTANT]
> Mọi tính năng mới, màn hình mới hoặc bản cập nhật về sau **BẮT BUỘC** phải tuân thủ đúng bộ màu sắc, typography, kích thước, bo góc, bố cục 3 thẻ chế độ độc lập (Đỏ `KHUYÊN DÙNG` • Vàng cam `Luyện tập ngay` • Xanh dương `Tạo đề & Bắt đầu thi`), và icon badge pastel bo góc chuẩn dưới đây.

## 1. Bảng màu & Topbar
- **Topbar Gradient:** `linear-gradient(135deg, #991b1b 0%, #b91c1c 60%, #dc2626 100%)`
- **Màu chủ đạo (Đỏ cờ):** `--primary: #b91c1c`, `--primary-dark: #991b1b`, `--primary-light: #fef2f2`, `--primary-border: #fecaca`
- **3 Thẻ Chế Độ Thi Độc Lập (UI chuẩn từ Gemini Web Canvas):**
  1. **Thi thử Tiêu chuẩn (Đỏ + Ribbon `KHUYÊN DÙNG`):** Icon square `bg-rose-100 text-rose-700` (`GraduationCap`), checklist icon đỏ, nút `bg-red-600 hover:bg-red-700` (`Bắt đầu Thi thử ... →`).
  2. **Ôn tập nhanh (Vàng cam):** Icon square `bg-amber-100 text-amber-800` (`Zap`), chọn chương + mức độ + số câu, nút `bg-amber-500 hover:bg-amber-600` (`Luyện tập ngay ▶`).
  3. **Tùy chỉnh bộ đề thi (Xanh dương):** Icon square `bg-blue-100 text-blue-700` (`SlidersHorizontal`), phạm vi chương + độ khó + số câu/thời gian + 2 checkbox (`Đảo thứ tự câu`, `Đảo đáp án A/B/C/D`), nút `bg-blue-600 hover:bg-blue-700` (`Tạo đề & Bắt đầu thi 🪄`).
- **Nền & Văn bản:** `--bg: #f8fafc`, `--surface: #ffffff`, `--text: #0f172a`, `--text-muted: #475569`, `--border: #e2e8f0`. **KHÔNG** dùng thẻ/banner nền tối (`bg-slate-900`) trên giao diện sáng.

## 2. Typography & Bo góc
- **Font:** `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`
- **Container tối đa:** `1240px`
- **Bo góc:** Card lớn `rounded-2xl` (`16px`), Icon badge & Nút hành động chính `rounded-xl` (`12px`), Input/Select `.field-input` `9px` (`padding: 9px 12px`).
