# repair-ticket-system

Hệ thống quản lý phiếu sửa chữa cho cửa hàng sửa chữa máy tính. Nhân viên nhận máy và cập nhật tiến độ, khách tự tra cứu bằng mã phiếu và 4 số cuối điện thoại.

Dự án cá nhân, được làm để thực hành xây dựng, bảo mật và vận hành một ứng dụng web hoàn chỉnh. Mọi dữ liệu trong bản demo đều là dữ liệu giả.

## Trạng thái

Giai đoạn 1 và 2 (chạy được ở máy cá nhân, đủ chức năng chính) đã hoàn thành. Các phần đang làm hoặc chưa làm được ghi rõ ở mục [Hạn chế đã biết](#hạn-chế-đã-biết).

## Tính năng

- Đăng nhập, đăng xuất, hai vai trò: nhân viên (`staff`) và chủ tiệm (`owner`)
- Tạo phiếu nhận máy, mã phiếu ngẫu nhiên dạng `RT-XXXXXXXX`
- Đổi trạng thái theo quy trình hợp lệ, ghi lại lịch sử từng lần đổi
- Danh sách phiếu có lọc theo trạng thái, tìm theo mã hoặc tên khách, phân trang
- Ghi chú nội bộ: khách không đọc được
- Khách tra cứu tiến độ không cần tài khoản, tên được che, không lộ số điện thoại
- Chủ tiệm quản lý tài khoản nhân viên: tạo, khóa, mở khóa, đặt lại mật khẩu
- Thống kê cho chủ tiệm: số phiếu theo trạng thái và theo tuần (8 tuần gần nhất, tính theo giờ Việt Nam)
- In phiếu nhận máy bằng chức năng in của trình duyệt (khổ A5), kèm đường dẫn tra cứu cho khách

### Quy trình trạng thái

```
Đã nhận → Đang kiểm tra ⇄ Chờ linh kiện
              ↓
           Đã xong → Đã giao
```

Phiếu có thể chuyển sang "Đã hủy" từ các trạng thái chưa hoàn tất. "Đã xong" có thể quay lại "Đang kiểm tra" nếu cần làm lại. Quy tắc nằm ở `backend/src/utils/statusFlow.js`, server là nơi duy nhất quyết định chuyển trạng thái có hợp lệ hay không.

## Công nghệ

| Phần | Công nghệ |
|---|---|
| Backend | Node.js, Express |
| Cơ sở dữ liệu | MySQL 8.4 (chạy bằng Docker Compose) |
| Giao diện | React (Vite), React Router |
| Xác thực | bcrypt, JWT trong cookie HttpOnly |
| Máy chủ web, đóng gói | Nginx (phục vụ giao diện, chuyển tiếp `/api`), Docker Compose |

## Cách chạy ở máy cá nhân

Yêu cầu: Node.js (bản LTS), Docker Desktop, Git.

**1. Lấy mã nguồn và tạo file cấu hình**

```bash
git clone <địa chỉ repo>
cd repair-ticket-system
cp .env.example .env
```

Mở `.env` và sửa các giá trị (xem bảng biến môi trường bên dưới). Tạo chuỗi bí mật cho `SESSION_SECRET` bằng:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**2. Bật cơ sở dữ liệu**

```bash
docker compose up -d
docker compose ps        # chờ trạng thái healthy
```

`db/schema.sql` được nạp tự động ở lần chạy đầu tiên.

**3. Chạy backend**

```bash
cd backend
npm install
node scripts/create-owner.js    # tạo tài khoản chủ tiệm đầu tiên
npm run dev
```

Kiểm tra: mở `http://localhost:3000/api/health`, kết quả mong đợi là `{"status":"ok","db":"connected"}`.

**4. Chạy giao diện**

```bash
cd frontend
npm install
npm run dev
```

Mở `http://localhost:5173`. Trang tra cứu của khách ở `/track`.

## Chạy toàn bộ bằng Docker Compose

Cách này chạy cả database, backend và giao diện (qua Nginx) trong container, gần với môi trường triển khai thật.

```bash
cp .env.example .env          # nếu chưa có, rồi sửa các giá trị
docker compose up -d --build
docker compose ps             # chờ các dịch vụ chuyển sang healthy
docker compose exec backend node scripts/create-owner.js    # tạo chủ tiệm đầu tiên nếu database còn trống
```

Mở `http://localhost:8080` (đổi cổng bằng biến `WEB_PORT`).

```
Người dùng → Nginx (cổng 8080) ─┬→ file giao diện đã build
                                └→ /api → backend (không mở cổng ra ngoài) → MySQL
```

Chỉ Nginx mở cổng ra máy chủ. Backend và MySQL chỉ nói chuyện với nhau trong mạng riêng của Docker Compose.

Lưu ý: khi thử qua `http://localhost`, đặt `NODE_ENV=development` trong `.env` để cookie đăng nhập không có cờ `Secure`. Khi triển khai thật qua HTTPS thì đặt `production`.

### Biến môi trường

| Biến | Ý nghĩa |
|---|---|
| `NODE_ENV` | `development` khi code ở máy cá nhân, `production` khi triển khai |
| `PORT` | Cổng backend, mặc định 3000 |
| `WEB_PORT` | Cổng Nginx mở ra máy chủ khi chạy bằng Docker Compose, mặc định 8080 |
| `DB_HOST`, `DB_PORT` | Địa chỉ MySQL. Chạy backend ngoài Docker thì `DB_HOST=127.0.0.1` |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Thông tin kết nối của ứng dụng |
| `DB_ROOT_PASSWORD` | Mật khẩu root MySQL, chỉ dùng trong Docker Compose |
| `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` | `true` cho kết nối nội bộ với MySQL 8.4 (xem ghi chú bên dưới) |
| `SESSION_SECRET` | Chuỗi bí mật để ký token đăng nhập, tối thiểu 32 ký tự |

Lưu ý: MySQL 8.4 dùng `caching_sha2_password`. Khi kết nối không có TLS, driver `mysql2` cần cờ `allowPublicKeyRetrieval` mới lấy được khóa RSA. Chỉ bật cờ này cho kết nối nội bộ (máy cá nhân, mạng nội bộ của Docker).

### Thông tin cửa hàng trên phiếu in

Tên, địa chỉ và số điện thoại in trên phiếu nằm trong `SHOP_INFO` ở `frontend/src/constants.js`. Mặc định để trống địa chỉ và số điện thoại, hãy đổi thành thông tin thật của cửa hàng khi dùng.

## API

| Phương thức | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| GET | `/api/health` | Công khai | Kiểm tra server và database |
| POST | `/api/login` | Công khai, giới hạn tần suất | Đăng nhập |
| POST | `/api/logout` | Công khai | Đăng xuất |
| GET | `/api/me` | Đã đăng nhập | Thông tin người dùng hiện tại |
| GET | `/api/tickets` | Đã đăng nhập | Danh sách, lọc, tìm kiếm, phân trang |
| POST | `/api/tickets` | Đã đăng nhập | Tạo phiếu |
| GET | `/api/tickets/:id` | Đã đăng nhập | Chi tiết, lịch sử, các trạng thái được phép chuyển tới |
| PATCH | `/api/tickets/:id/status` | Đã đăng nhập | Đổi trạng thái |
| POST | `/api/track` | Công khai, giới hạn tần suất | Khách tra cứu bằng mã phiếu và 4 số cuối |
| GET | `/api/users` | Chủ tiệm | Danh sách tài khoản |
| POST | `/api/users` | Chủ tiệm | Tạo tài khoản nhân viên |
| PATCH | `/api/users/:id` | Chủ tiệm | Khóa, mở khóa, đặt lại mật khẩu nhân viên |
| GET | `/api/stats` | Chủ tiệm | Thống kê theo trạng thái và theo tuần |

## Các biện pháp bảo mật đã áp dụng

- Mật khẩu băm bằng bcrypt, không lưu mật khẩu thô
- Token đăng nhập trong cookie `HttpOnly`, `SameSite=Lax`, thêm `Secure` khi `NODE_ENV=production`
- Mọi truy vấn SQL dùng tham số hóa, chống SQL injection
- Giới hạn số lần đăng nhập (10 lần mỗi 15 phút) và tra cứu của khách (20 lần mỗi 15 phút) theo IP
- Kiểm tra tài khoản còn hoạt động ở mỗi request, nên khóa tài khoản có hiệu lực ngay
- Đổi trạng thái chạy trong transaction, khóa dòng phiếu để tránh ghi đè khi hai người thao tác cùng lúc
- Tra cứu của khách trả cùng một thông báo khi sai mã hay sai 4 số cuối, che tên, ẩn nội dung ghi chú nội bộ
- Mã phiếu sinh bằng bộ sinh số ngẫu nhiên an toàn, không dùng số tăng dần
- Không đưa bí mật vào Git: `.env` nằm trong `.gitignore`, repo chỉ có `.env.example`

## Cấu trúc thư mục

```
repair-ticket-system/
├── backend/
│   ├── scripts/create-owner.js
│   └── src/
│       ├── db/          kết nối MySQL
│       ├── middleware/  kiểm tra đăng nhập, phân quyền
│       ├── routes/      auth, tickets, track, users, stats
│       ├── utils/       quy tắc trạng thái, sinh mã phiếu, che tên
│       └── server.js
├── frontend/
│   └── src/
│       ├── services/    gọi API
│       ├── hooks/       logic có state
│       ├── context/     trạng thái đăng nhập
│       ├── components/  Layout, ProtectedRoute
│       ├── pages/       các màn hình
│       └── utils/
├── db/schema.sql
├── docs/                tài liệu, nhật ký tiến trình
├── nginx/               Dockerfile web và cấu hình Nginx
├── scripts/
├── docker-compose.yml
└── .env.example
```

## Tài liệu

- Phân tích yêu cầu: chức năng, phi chức năng, mô hình dữ liệu, giai đoạn thực hiện
- `docs/progress.md`: nhật ký tiến trình, các quyết định kỹ thuật, sự cố đã gặp và cách xử lý

## Hạn chế đã biết

Những điều chưa có, ghi rõ để không gây hiểu nhầm:

- Chưa triển khai lên máy chủ thật (VM, tên miền, HTTPS): thuộc giai đoạn vận hành. Toàn bộ hệ thống đã chạy được bằng Docker Compose ở máy cá nhân
- Chưa có backup tự động và quy trình khôi phục
- Chưa có giám sát hay cảnh báo
- Tài khoản chủ tiệm đầu tiên tạo bằng script, chủ tiệm chưa tự đổi được mật khẩu của chính mình qua giao diện
- Đặt lại mật khẩu chưa vô hiệu hóa token đăng nhập cũ (token hết hạn sau 8 giờ)
- Chưa có kiểm thử tự động
- Chưa thêm các header bảo mật chung (ví dụ `helmet`)

## Lộ trình

| Giai đoạn | Nội dung |
|---|---|
| 1 | Chạy được ở máy cá nhân: đăng nhập, phiếu, tra cứu (xong) |
| 2 | Quản lý tài khoản, thống kê, in phiếu (xong) |
| 3 | Triển khai, HTTPS, backup và khôi phục, giới hạn tần suất ở Nginx (Docker Compose cho toàn hệ thống: xong ở máy cá nhân) |
| 4 | Giám sát, cảnh báo, runbook, sơ đồ kiến trúc |