# DESIGN SYSTEM (BẤT BIẾN - GIỮ NGUYÊN 100% TỪ BẢN GEMINI WEB GỐC)

> [!IMPORTANT]
> Mọi tính năng mới, màn hình mới hoặc bản cập nhật về sau **BẮT BUỘC** phải tuân thủ đúng bộ màu sắc, typography, kích thước, bo góc, đổ bóng và phong cách icon/emoji dưới đây để giao diện toàn bộ Product đồng nhất 100% với bản gốc `On_Thi_Lich_Su_Dang_325_Cau.html`.

## 1. Bảng màu (CSS Variables trong `src/app/globals.css`)
- **Màu chính (Đỏ cờ):** `--primary: #b91c1c`, `--primary-dark: #991b1b`, `--primary-light: #fef2f2`, `--primary-border: #fecaca`
- **Topbar Gradient:** `linear-gradient(135deg, #991b1b 0%, #b91c1c 60%, #dc2626 100%)`
- **Cảnh báo / Cắm cờ:** `--accent: #d97706`, `--accent-light: #fffbeb`
- **Thành công (Đáp án đúng):** `--success: #15803d`, `--success-bg: #f0fdf4`, `--success-border: #bbf7d0`
- **Lỗi (Đáp án sai):** `--danger: #dc2626`, `--danger-bg: #fef2f2`, `--danger-border: #fecaca`
- **Nền & Văn bản:** `--bg: #f8fafc`, `--surface: #ffffff`, `--text: #0f172a`, `--text-muted: #475569`, `--border: #e2e8f0`
- **KHÔNG** dùng nền tối (`#0f172a` / `bg-slate-900`) làm banner hoặc thẻ trên giao diện sáng.

## 2. Typography & Bố cục
- **Font:** `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`
- **Line-height:** `1.55`
- **Container tối đa:** `1240px` (`.container` và `.topbar-inner`)
- **Bo góc & Bóng đổ:**
  - Card lớn (`.hero-card`, `.card`, `.question-card`, `.sidebar-card`, `.result-banner`): `border-radius: 16px`, `border: 1px solid var(--border)`
  - Box nhỏ / Ô đáp án (`.stat-box`, `.mode-option`, `.option-btn`, `.timer-box`, `.bank-item`): `border-radius: 12px`
  - Nút & Input (`.btn`, `input`, `select`): `border-radius: 9px`, `padding: 9px 16px` (button) / `9px 12px` (input)

## 3. Phong cách Icon / Emoji & Nút bấm
- Luôn dùng **Emoji chuẩn** đồng bộ với bản gốc (`★`, `🏠`, `📚`, `⚡`, `⚙️`, `📝`, `💡`, `🎛️`, `🔀`, `🚀`, `📑`, `🚩`, `✅`, `📊`, `🔍`, `❌`, `🔄`, `📈`, `🔐`, `🚪`, `📄`, `👥`, `🔒`), **KHÔNG** thay thế bằng các bộ icon nét mảnh lạc tông.
- Nút trên Topbar: chỉ dùng `.btn-ghost-white` và `.btn-white`.
- Nút hành động chính: `.btn-primary`, `.btn-outline`, `.btn-success`.
