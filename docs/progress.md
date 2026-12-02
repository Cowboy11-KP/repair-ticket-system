# Nhật ký tiến trình: repair-ticket-system

Cập nhật lần cuối: 02/12/2026

Cách dùng: cuối mỗi buổi làm, đánh dấu `[x]` cho việc đã xong, ghi thêm vào mục "Sự cố và cách xử lý" nếu gặp lỗi, rồi commit file này cùng code.

## Tổng quan 30 ngày (01/12 đến 30/12)

| Giai đoạn | Thời gian | Nội dung chính | Trạng thái |
|---|---|---|---|
| 1. Nền tảng | 01 đến 07/12 | Code web chạy local, đăng nhập, tạo phiếu, đổi trạng thái | Đang làm |
| 2. Chức năng | 08 đến 14/12 | Phân quyền, tra cứu của khách, in phiếu. Mốc: bắt đầu nộp hồ sơ | Chưa bắt đầu |
| 3. Vận hành | 15 đến 21/12 | Deploy lên VM, HTTPS, backup, thử khôi phục, Docker Compose, rate limit | Chưa bắt đầu |
| 4. Giám sát | 22 đến 28/12 | Uptime Kuma, runbook, sơ đồ, thống kê, README đầy đủ | Chưa bắt đầu |
| 5. Dự phòng | 29 đến 30/12 | Sửa lỗi, cập nhật CV bản cuối | Chưa bắt đầu |

Ghi chú: thứ tự thực tế là code trước, chạy thử ở máy cá nhân, rồi mới đưa lên server.

## Nhật ký theo ngày

### 01/12: Phân tích và khởi tạo

- [x] Viết file phân tích yêu cầu (chức năng, phi chức năng, dữ liệu, API, rủi ro)
- [x] Chốt tên dự án: `repair-ticket-system`
- [x] Tạo cấu trúc thư mục và `git init`
- [x] Viết `db/schema.sql` (3 bảng: `users`, `tickets`, `ticket_history`)
- [x] Tách thư mục `backend` và `frontend`
- [x] Khởi tạo frontend bằng Vite + React, backend bằng `npm init`
- [x] Dọn `node_modules` thừa ở thư mục gốc

### 02/12: Docker, MySQL, khung backend

- [x] Viết `docker-compose.yml` cho MySQL (tự nạp `schema.sql`)
- [x] Viết `backend/src/db/pool.js` và `backend/src/server.js`
- [x] Chạy MySQL bằng Docker, kiểm tra có 3 bảng
- [ ] Endpoint `/api/health` trả về `{"status":"ok","db":"connected"}`
  - Đang xử lý lỗi `caching_sha2_password` (xem mục sự cố bên dưới)

### 03/12: Tài khoản chủ tiệm và đăng nhập (kế hoạch)

- [ ] Script tạo tài khoản chủ tiệm đầu tiên (băm mật khẩu bằng bcrypt)
- [ ] API `POST /api/login`, `POST /api/logout`, `GET /api/me`
- [ ] Middleware kiểm tra đăng nhập và quyền
- [ ] Giới hạn số lần đăng nhập sai (rate limit)

### 04/12: Phiếu sửa chữa (kế hoạch)

- [ ] API tạo phiếu, sinh mã phiếu khó đoán
- [ ] API đổi trạng thái theo quy trình hợp lệ, ghi `ticket_history`
- [ ] API danh sách phiếu, lọc theo trạng thái, tìm kiếm

### 05/12: Giao diện React (kế hoạch)

- [ ] Màn hình Đăng nhập
- [ ] Màn hình Danh sách phiếu
- [ ] Màn hình Tạo phiếu
- [ ] Màn hình Chi tiết phiếu

### 06 đến 07/12: Chốt giai đoạn 1 (kế hoạch)

- [ ] Màn hình Tra cứu của khách
- [ ] Rà lại README, cập nhật tài liệu
- [ ] Commit và đẩy lên GitHub

## Quyết định kỹ thuật

| Quyết định | Lý do |
|---|---|
| Tách `backend` và `frontend` ngang hàng | Mỗi thư mục là một dịch vụ riêng khi dùng Docker Compose |
| Frontend dùng React (Vite) | Hợp với nền tảng đã có, phổ biến, dễ trình bày trên CV |
| Trạng thái phiếu lưu bằng tiếng Anh trong database | Gọn cho code, tránh lỗi dấu. Giao diện hiển thị tiếng Việt |
| Cột `phone_last4` riêng | Trang tra cứu chỉ cần so 4 số cuối, không đọc cả số điện thoại |
| Đăng nhập bằng JWT trong cookie HttpOnly | Đơn giản, không cần bảng phiên. Kiểm tra `is_active` mỗi request để khóa tài khoản có hiệu lực ngay |
| Cấu hình đọc từ `.env`, không viết cứng | Dễ chuyển lên server, không lộ bí mật trong Git |
| `allowPublicKeyRetrieval` bật bằng biến môi trường | Chỉ bật cho kết nối nội bộ, quyết định lại khi triển khai thật |

## Sự cố và cách xử lý

### Lỗi `caching_sha2_password` khi backend kết nối MySQL

- Triệu chứng: server báo cần khóa RSA công khai, `mysql2` từ chối lấy khóa qua kết nối không mã hóa.
- Nguyên nhân: MySQL 8.4 dùng `caching_sha2_password`, `mysql2` bản mới tắt mặc định việc lấy khóa khi không có TLS.
- Cách xử lý: thêm `allowPublicKeyRetrieval` vào `pool.js`, bật bằng biến `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` trong `.env` (chỉ cho kết nối nội bộ).
- Bài học: không bật cờ kiểu này một cách mù quáng, phải hiểu rủi ro (kẻ nằm giữa đường truyền có thể đánh tráo khóa).

## Lệnh hay dùng

```bash
# Database
docker compose up -d            # bật MySQL
docker compose ps               # xem trạng thái
docker compose logs db          # xem log
docker compose down             # tắt (giữ dữ liệu)
docker compose down -v          # tắt và XÓA dữ liệu, dùng khi sửa schema

# Backend
cd backend && npm run dev

# Frontend
cd frontend && npm run dev
```

Lưu ý: `schema.sql` chỉ tự nạp khi volume còn trống.

## Việc làm sau (backlog)

- Quản lý tài khoản nhân viên (tạo, khóa, đặt lại mật khẩu)
- Thống kê theo trạng thái và theo tuần
- In phiếu nhận máy
- Ghi chú nội bộ tách khỏi lịch sử công khai
- Tách ứng dụng chạy trong Docker Compose cùng Nginx
- Backup, thử khôi phục, giám sát (giai đoạn 3 và 4)

## Mẫu ghi chú cuối buổi

```
### DD/MM: tiêu đề

Đã làm:
-

Gặp lỗi:
-

Việc tiếp theo:
-
```
