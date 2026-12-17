# Kiểm kê P0 · 17/12/2026

Graphify tìm thấy TicketSlip tại frontend/src/components/TicketSlip.jsx trên đúng HEAD 4bf1ceb. Đối chiếu bản làm việc với README, docs/{requirements,progress,design,runbook}.md và audit/README.md. Mốc v1.3 và báo cáo 8e1a155 là lịch sử. Không thấy AGENTS.md hoặc workflow GitHub Actions. Khi bắt đầu, docs/architecture.md và sáu tệp tests/ đã bị xóa khỏi cây làm việc, START_CODEX.txt và [lộ trình](AI_MOBILE_ROADMAP.md) chưa được Git theo dõi. Giữ nguyên trạng thái này.

## Bằng chứng và cách chạy lại

Từ gốc với Node 26.15.0 và phụ thuộc có sẵn, không kết nối dữ liệu cửa hàng.

| Lệnh | Trước P1 |
|---|---|
| node --test backend/test/*.test.js | 7 đạt (dashboard, intake), 1 bỏ qua. Script npm test của backend chỉ là placeholder |
| npm.cmd --prefix frontend run lint và npm.cmd --prefix frontend run build | Đạt cả hai |
| docker compose config -q | Mã thoát 0, chỉ kiểm cấu hình |
| docker info | Không có pipe dockerDesktopLinuxEngine, chưa chạy stack |
| Get-Command flutter,dart | Không tìm thấy trên PATH ban đầu |

Đọc hai suite CJS bằng git show HEAD:tests/... và chạy trong bộ nhớ với require tương đối theo vị trí cũ. 34 đạt, 5 lỗi ở danh sách trạng thái và các cạnh checking → waiting_parts/done, waiting_parts → checking/done. Bộ cũ thiếu bước báo giá và kiểm tra chất lượng. Không sửa quy trình để khớp test cũ. Playwright acceptance.mjs và compose.yaml cũ vắng mặt nên chưa nghiệm thu trình duyệt.

Khi Docker Linux chạy, dùng PowerShell trong terminal riêng với `$env:RUN_INVENTORY_DB='1'` rồi `node --test backend/test/*.test.js`. inventory.test.js tự tạo MySQL 8.4 riêng và dừng sau test. Kiểm kho, bảo hành, lợi nhuận, phản hồi và nhắc việc. Không dùng volume cửa hàng.

## Hợp đồng đang chạy

Đường dẫn dưới đây tương đối với /api. Xem backend/src/server.js, middleware/auth.js và các tệp trong backend/src/routes. React dùng frontend/src/services/apiClient.js với cookie cùng origin.

- auth.js nhận POST /login JSON {username,password}, trả {username,role} và cookie token JWT 8 giờ, HttpOnly, SameSite=Lax, Secure ở production. GET /me trả cùng hai trường. POST /logout xóa cookie. bcrypt kiểm mật khẩu, middleware kiểm chữ ký, is_active và session_version trong users mỗi lần. users.js tăng phiên khi khóa hoặc đổi mật khẩu. /users và /stats dành cho owner. Kiểm 401 thiếu phiên và 403 sai vai trò. Giới hạn login 10, track 20 mỗi 15 phút, cần kiểm địa chỉ IP thực qua proxy.
- tickets.js cho staff và owner. workshop.js nhận POST /tickets/customers/search {q,offset} trả mảng nhóm tên và điện thoại, id là MIN(id) phiếu. GET /tickets/customers/:id đọc lịch sử. Khách mới được ghi cùng phiếu.
- POST /tickets cần customer_name (100), customer_phone (8–15 chữ số sau chuẩn hóa), device_type (50), issue_description (2000). Giao dịch tạo tickets và ticket_history, trả 201 {id,code,status:"received"}. Dữ liệu sai trả 400. serial_no đang mở trả 409 {error,duplicate}, chỉ gửi confirm_duplicate_id sau khi người dùng xác nhận. photo là data URL JPEG tối đa 600000 byte giải mã, JSON giới hạn 900kb. Kiểm dấu đầu/cuối chưa đảm bảo giải mã ảnh hợp lệ.
- GET /tickets?q=&page=&limit=&status= trả {items,page,limit,total}. GET /tickets/:id trả {ticket,quotes,usage,history,allowed_next}. TicketListPage và TicketDetailPage đọc lại từ API. App.jsx mở /tickets/:id/print, TicketPrintPage gọi window.print(), nhãn nội bộ trỏ /tickets/:id và TicketSlip in QR /track?code= theo origin hiện tại. Kiểm khả năng truy cập origin từ điện thoại.
- PATCH /tickets/:id/status theo utils/statusFlow.js. Từ received sang checking, POST /tickets/:id/quotes tính tổng số lượng nhân giá trừ giảm giá tại server. Phản hồi qua /tickets/:id/decision hoặc POST /track/decision {code,phone,quote_id,decision} cần đủ số và đúng phiên bản khi khách tự thao tác. Duyệt sang repairing, từ chối sang cancelled. Kiểm giữ cọc, phản hồi cũ 409, waiting_parts quay lại repairing, quality_check trước done và delivered. POST /track {code,phone_last4} qua track.js phải che tên, ẩn ảnh và ghi chú nội bộ.
- inventory.js dùng part_lots, part_moves và repair_terms theo db/upgrade-v16.sql. Kiểm xuất, hoàn đúng lô, không âm kho khi song song và ẩn giá vốn với staff. db/schema.sql tạo users, tickets, ticket_history và quotes. Compose chỉ nạp schema rồi v16 trên volume trống. Với DB cũ kiểm tra mốc upgrade-v13.sql và upgrade-sessions.sql theo [runbook](runbook.md), không chạy lại ALTER mù.

## Vận hành và cổng

frontend/vite.config.js chuyển /api tới localhost:3000. Dockerfile backend và nginx dùng npm ci, Nginx phục vụ SPA và proxy backend:3000, Compose kiểm /api/health (SELECT 1), DB bind loopback, tunnel tùy chọn. Giữ DB riêng, HTTPS khi triển khai, cấu hình dev/staging/prod tách biệt. Không đưa .env, cookie, ảnh hay PII vào log. Không triển khai hoặc thay đổi DB.

**P0 đạt tiêu chí kiểm kê** vì đã ghi mốc, luồng, thiếu sót và [kế hoạch kiểm thử](mobile-tasks.md). Chưa xác nhận hồi quy đầy đủ. Chỉ mở P1 cô lập với dữ liệu giả.
