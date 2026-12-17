# RepairDesk · Hướng dẫn thiết kế giao diện

## Flutter · Biểu mẫu nhận máy

Đối chiếu [desk_style.dart](../mobile/lib/desk_style.dart) với bảng màu web bên dưới. Flutter dùng Inter đóng gói, biểu tượng phiếu của web và bản minh họa bàn sửa đã giản lược họa tiết để tương thích SVG. Nhóm Khách hàng và Thiết bị có tiêu đề, icon, đường phân cách và nền trắng. Nút tạo phiếu và nút xác nhận nhãn ở vùng an toàn cuối màn hình. Lỗi nhập hiện tại trường. Nút đọc nhãn và ảnh tình trạng có chức năng riêng. Xem [cách chạy Playwright](../mobile/README.md) cho các chiều rộng 320 và 390 px.

Đọc tài liệu này trước khi sửa UI, kể cả khi bắt đầu phiên mới. Mục tiêu là giúp nhân viên tìm đúng phiếu, nhận biết trạng thái và chọn bước tiếp theo nhanh chóng. Khách cần tra cứu được trên điện thoại. Dùng tiếng Việt có dấu, căn trái nội dung và giữ các con số thẳng hàng.

**Nhận diện chính** gồm thanh điều hướng xanh dầu, nút xanh ngọc, nền sáng hơi xanh hoặc nền tối xanh xám, biểu tượng phiếu có dấu kiểm và chữ Inter. Ưu tiên thông tin nghiệp vụ. Dành minh họa lớn cho đăng nhập và tra cứu. Giữ bảng phiếu gọn, không thêm thẻ trang trí, gradient hay hiệu ứng chuyển động cho từng dòng.

## Phương án A đã chọn

Giữ nhận diện RepairDesk ở cả hai chủ đề. Tham khảo [Linear](https://getdesign.md/linear.app/design-md) cho mật độ bảng và lọc nhanh, [Vercel](https://getdesign.md/vercel/design-md) cho đường phân cách và điều khiển, [Shopify](https://getdesign.md/shopify/design-md) cho form nghiệp vụ. Dùng Inter, logo và bảng màu bên dưới cho mọi trang mới.

- **Danh sách phiếu** dùng chiều rộng thực của `.tickets` để đổi bố cục. Từ 760px, hiển thị một hàng nút lọc có `aria-pressed` và gạch chân 2px. Dưới mốc đó dùng select. Cả hai dùng chung trạng thái. Phím `/` đưa focus vào ô tìm khi người dùng không nhập liệu hoặc mở hộp thoại. Hàng desktop có đệm dọc 13px.
- **Tiếp nhận** nhóm liên hệ khách và thông tin thiết bị bằng tiêu đề có icon và đường kẻ mảnh. Giữ label hiện rõ. Tách ghi chú nội bộ khỏi nội dung dành cho khách.
- **Điều hướng** giữ hiệu ứng Highlight của Animate UI. Thanh trên hiển thị ngày địa phương khi rộng hơn 640px. Giữ liên kết đổi giữa tra cứu và đăng nhập dưới đường phân cách trong Portal.
- **Bố cục nhỏ** ẩn số kết quả cạnh tiêu đề khi khung danh sách rộng tối đa 400px. Vẫn hiển thị tổng ở cuối bảng. Từ 330px trở xuống cho nút tạo phiếu chiếm trọn hàng.

## 1. Bắt đầu từ mã hiện có

| Cần làm | Nguồn tham chiếu |
|---|---|
| Màu, chữ, form, nút, trang công khai, bản in | [index.css](../frontend/src/index.css) |
| Sidebar, bảng, nhãn trạng thái, biểu đồ, responsive | [workspace.css](../frontend/src/workspace.css) |
| Khung nội bộ và menu theo quyền | [Layout.jsx](../frontend/src/components/Layout.jsx) |
| Đăng nhập và tra cứu | [Portal.jsx](../frontend/src/components/Portal.jsx) |
| Logo và minh họa | [Brand.jsx](../frontend/src/components/Brand.jsx), [repair.svg](../frontend/public/repair.svg), [workbench.svg](../frontend/public/workbench.svg) |
| Khởi tạo và đổi chủ đề | [index.html](../frontend/index.html), [ThemeButton.jsx](../frontend/src/components/ThemeButton.jsx) |
| Quay lại | [BackLink.jsx](../frontend/src/components/BackLink.jsx), [BackLink.css](../frontend/src/components/BackLink.css) |
| Từ ngữ nghiệp vụ | [constants.js](../frontend/src/constants.js), [yêu cầu](requirements.md) |

Stack hiện tại dùng React, Vite, JSX, CSS thuần, React Router, Lucide React, Animate UI và Motion. Tận dụng component sẵn có. Khi CSS có nhiều khai báo, kiểm tra giá trị cuối trong DevTools ở đúng kích thước và chủ đề. Ví dụ, `.ticket-panel` được khai báo bo góc 15px rồi ghi đè thành **12px**.

## 2. Màu và chủ đề

Trong component, dùng `var(--…)` theo vai trò. Các mã dưới đây để đối chiếu. Chỉ định nghĩa màu chung tại `:root` và `:root[data-theme=dark]` trong `index.css`.

| Biến | Sáng | Tối | Cách dùng |
|---|---|---|---|
| `--bg` | `#f2f6f6` | `#0e191e` | Nền trang, đầu bảng, ô nhập trong form nội bộ |
| `--panel` | `#ffffff` | `#17282e` | Bề mặt thẻ, bảng và thanh trên |
| `--ink` | `#142e36` | `#eef9f7` | Tiêu đề, chữ chính, giá trị nhập |
| `--muted` | `#526970` | `#adc3c5` | Gợi ý, thời gian, icon phụ |
| `--border` | `#d7e2e3` | `#345057` | Viền 1px và đường phân cách |
| `--action` | `#007469` | `#007469` | Nền nút chính với chữ trắng, checkbox |
| `--accent` | `#006e63` | `#76e5ca` | Liên kết, viền focus, chữ nhấn |
| `--tint` | `#d9f4ec` | `#193f3c` | Nền nhấn nhẹ, hover |
| `--danger` | `#b42335` | `#ff9caa` | Thông báo lỗi và trạng thái đã hủy |

**Quy tắc quan trọng:** `--action` giữ nguyên ở hai chủ đề để chữ trắng dễ đọc. `--accent` sáng lên trong chế độ tối nên chỉ dùng cho chữ, icon và viền. Đọc lựa chọn `desk-theme` từ localStorage, mặc định theo hệ điều hành. Dùng `<ThemeButton />` để cập nhật `html[data-theme]`, `color-scheme` qua CSS và màu trình duyệt. Không lưu thêm trạng thái theme riêng cho từng trang.

**Sidebar** dùng bảng màu riêng ở cả hai chủ đề. Nền `#10343d`, chữ chính `#f5fffc`, chữ phụ `#c2d8d9`, đường kẻ `#30505a`, hover `#1b444c`. Mục hiện tại dùng chữ `#a3f9dc` trên nền `#205951` và `aria-current="page"`. Giữ các biến ghi đè trong phạm vi `.rail`.

## 3. Kiểu chữ và biểu tượng

Font được đóng gói qua `@fontsource-variable/inter`. Dùng `'Inter Variable', system-ui, sans-serif`, chiều cao dòng 1.5 và `font-variant-numeric: tabular-nums`. Tiêu đề có chiều cao dòng 1.27, khoảng cách chữ −0.03em và `text-wrap: balance`.

| Thành phần | Cỡ chữ và độ đậm |
|---|---|
| Tên RepairDesk | 20px / 750, khoảng cách chữ −0.8px, logo 36×36px |
| Tiêu đề trang | `clamp(24px, 2.3vw, 32px)`, đậm |
| Tiêu đề danh sách phiếu | `clamp(22px, 2vw, 30px)`, khoảng cách chữ −0.04em |
| Tiêu đề khu vực | 19px, đậm |
| Nội dung nội bộ, mã phiếu | 14px / 400, liên kết mã phiếu 650 |
| Thông tin chi tiết, trường nhập trên điện thoại | 16px |
| Đầu bảng, thời gian, nhãn trạng thái | 13px / 600, 13px / 400, 12px / 600 |
| Số thống kê | 2rem / 700 |

Dùng icon nét từ `lucide-react`. Trong `.desk`, SVG thường là 19×19px, nét 1.8. Dùng icon kèm chữ cho hành động chính. Icon trang trí đặt `aria-hidden="true"`. Giữ nguyên cách viết RepairDesk và đặt `translate="no"` cho thương hiệu, mã phiếu.

## 4. Nút và tương tác

| Kiểu | Cách dùng | Hình thức |
|---|---|---|
| Chính | `<button type="submit">` để lưu, `<Link className="btn">` để chuyển trang | Nền action, chữ trắng, cao tối thiểu 44px, bo 9px, đệm 8px 14px, icon cách chữ 8px |
| Phụ | `button.secondary` hoặc `.btn.secondary` cho in, xóa lọc, thao tác tài khoản | Nền trong, viền 1px border, chữ kế thừa |
| Chỉ có icon | `button.icon` cho menu, đổi theme, phân trang | 44×44px, nền trong, màu muted, bắt buộc có tên truy cập |
| Quay lại | `<BackLink />` mặc định về danh sách, truyền `to` và nội dung cho đích khác | ArrowLeft, cao tối thiểu 44px, đệm ngang 14px, bo 10px, viền 1px, chữ 14px / 550 |

Nút trong `.desk` có độ đậm 550, nút chung 600. Nút tạo phiếu ở danh sách có đệm 10px 16px và bóng `0 2px 4px #003b3626`. Giữ một hành động chính nổi bật trong mỗi nhóm. Dùng nhãn cụ thể như “Tạo phiếu”, “Cập nhật”, “In phiếu”. Nút phụ nằm trong form cần `type="button"`.

- Khi chờ lưu, vô hiệu hóa nút và đổi chữ thành “Đang lưu…”. Khi thất bại, giữ dữ liệu nhập và hiện thông báo `role="alert"`. Dùng `aria-live="polite"` cho kết quả cập nhật.
- Focus bàn phím dùng viền 3px accent, cách 2px trong khung nội bộ và 3px ngoài khung. Nút bị vô hiệu hóa có độ mờ 0.6. Nút thông thường khi hover giảm độ sáng còn 92%.
- Dùng Animate UI `Highlight` theo route, 180ms. Drawer trượt vào trong 180ms, đổi màu trong 150ms. Mũi tên quay lại dịch trái 3px trong 160ms. Tôn trọng `prefers-reduced-motion` và `useReducedMotion()`.
- Giữ bộ lọc và trang hiện tại qua `location.state` khi mở phiếu, in rồi quay lại. Xem [TicketListPage.jsx](../frontend/src/pages/TicketListPage.jsx). Không đưa tên khách lên URL.

## 5. Form, bảng và trạng thái

Form dùng `.card.form-card`, khoảng cách trường 18px. Nhãn luôn hiển thị, đậm 550, cách trường 7px. Ô nhập có viền 1px, bo 8px, đệm 8px 10px. Đặt `name`, `type`, `autoComplete` theo dữ liệu. Checkbox 18px đi cùng nhãn bấm được cao ít nhất 44px. Thanh lọc `.tools` dùng ô cao 44px, bo 9px, chừa 39px bên trái cho icon.

Danh sách dùng `.ticket-panel` bo 12px, viền mảnh và bóng `0 3px 12px #17255406`. Giữ thứ tự mã phiếu, khách hàng, thiết bị, trạng thái, ngày nhận. Lịch sử và tài khoản dùng `.records`, thêm `data-label` vào ô dữ liệu để hiện tên trường trên mobile. Xử lý riêng đang tải, danh sách trống, không có kết quả và lỗi.

Nhãn phiếu dùng `.state` với `data-status` lấy từ dữ liệu và chữ lấy từ `STATUS_LABELS`. Chấm tròn 6px, khoảng cách 6px, đệm 5px 10px, bo 20px, nền `color-mix(in srgb, currentColor 10%, transparent)`. Luôn kèm chữ. `.badge.internal` chỉ dành cho ghi chú nội bộ.

| Giá trị | Nhãn | Sáng | Tối |
|---|---|---|---|
| `received` | Đã nhận | `#1d5bc5` | `#89bbff` |
| `checking` | Đang kiểm tra | `#7138bb` | `#cfabff` |
| `waiting_parts` | Chờ linh kiện | `#925000` | `#ffcd78` |
| `done` | Đã xong | `#067653` | `#70e4b9` |
| `delivered` | Đã giao | `#395469` | `#bdd6e7` |
| `cancelled` | Đã hủy | `--danger` | `--danger` |

Ví dụ JSX bên trong trang đã có `ticket`, `submitting` và `handleSubmit`. Import `BackLink` từ `../components/BackLink.jsx` và `STATUS_LABELS` từ `../constants.js` khi dùng trong `src/pages`.

```jsx
<section>
  <BackLink />
  <div className="page-head">
    <h1 translate="no">{ticket.code}</h1>
    <span className="state" data-status={ticket.status}>
      {STATUS_LABELS[ticket.status] || ticket.status}
    </span>
  </div>
  <form className="card form-card" onSubmit={handleSubmit}>
    <label>Ghi chú<textarea name="note" rows={3} maxLength={1000} /></label>
    <button type="submit" disabled={submitting}>
      {submitting ? 'Đang lưu…' : 'Cập nhật'}
    </button>
  </form>
</section>
```

## 6. Bố cục và kích thước màn hình

- **Nội bộ** dùng `Layout`, nội dung rộng tối đa 1380px, đệm `clamp(16px, 3vw, 48px)`. Sidebar 244px, thu gọn 78px. Thanh trên cao tối thiểu 68px. Thẻ nội bộ bo 14px, đệm `clamp(18px, 2.2vw, 30px)`. Khu vực tạo phiếu rộng tối đa 880px.
- **Đăng nhập và tra cứu** dùng `Portal` rộng tối đa 1220px. Khung bo 20px, chia hai cột bằng nhau, form trái và hình laptop bên phải trên nền `#10343d`.
- **Thống kê** dùng số lớn kèm nhãn. Thanh theo trạng thái dùng chung `--status-color` với nhãn phiếu. Thanh theo tuần dùng `#3870a4` sáng và `#7db3dc` tối. Hiện giá trị bằng chữ số, kể cả tuần bằng 0.
- **In phiếu** dùng [TicketSlip.jsx](../frontend/src/components/TicketSlip.jsx) ngoài Layout. Giấy A5, lề 10mm, nền trắng ở cả hai chủ đề. Ẩn `.no-print`, giữ chỗ ký, loại ghi chú nội bộ và lịch sử xử lý.

| Mốc CSS | Hành vi |
|---|---|
| Từ 1100px | Chi tiết và cập nhật song song theo tỷ lệ 1.2fr / 1fr. Hai biểu đồ cạnh nhau. |
| Từ 901px | Sidebar cố định khi cuộn, có thể thu gọn. |
| Đến 900px | Sidebar chuyển thành drawer bằng `dialog`, thanh trên cao tối thiểu 56px. |
| Đến 820px | Ẩn minh họa trang công khai, form một cột, ưu tiên chữ nhập 16px. |
| Đến 720px | Bảng chuyển thành thẻ, bộ lọc xuống hàng, thông tin máy một cột. |
| Đến 500px | Thu gọn phần đệm và cột nhãn của bản xem trước phiếu in. |

## 7. Trước khi bàn giao

1. Kiểm tra bằng Playwright ở 320, 375, 768, 900, 901, 1100 và 1366px. Thử cả sáng và tối, tên dài, danh sách trống, trạng thái tải và lỗi. Không che lỗi tràn bằng cách ẩn cuộn ngang toàn trang.
2. Thử Tab, Enter, Escape, focus sau khi đóng menu và chế độ giảm chuyển động. Kiểm tra quyền chủ tiệm, nhân viên và giao diện khách nếu thay đổi điều hướng.
3. Nếu chạm luồng phiếu, thử lọc → mở phiếu → in → quay lại. Chỉ chụp dữ liệu mẫu. Lưu ảnh tạm trong `docs/ui-check/` đã được Git bỏ qua.
4. Từ thư mục gốc chạy `npm --prefix frontend run lint` và `npm --prefix frontend run build`. Báo rõ những kiểm tra chưa thực hiện.
5. Khi đổi quy ước chung, cập nhật tài liệu này cùng CSS hoặc component tương ứng. Giữ các ngoại lệ trong phạm vi màn hình cần dùng.

## Bổ sung v1.3

Dùng WorkMeta cho người phụ trách, mức ưu tiên và hạn trả. Giữ nhãn chữ Gấp và Quá hạn bên cạnh màu cảnh báo. Ba trạng thái mới dùng cặp màu sáng và tối trong workshop.css. Chờ duyệt giá dùng hổ phách, Đang sửa dùng accent, Kiểm tra sau sửa dùng tím. Trên màn hình nhỏ, tên hạng mục báo giá chiếm riêng một hàng. Bản in và nền QR luôn sáng. Tem nội bộ rộng 55 mm, tách biệt với QR tra cứu trên phiếu A5.
