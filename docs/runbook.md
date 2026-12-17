# Vận hành RepairDesk

## Nhận máy di động P1

Chỉ thử trên môi trường cô lập. DB mới dùng Compose tự nạp SQL. DB v1.6/v1.7 đã tồn tại cần kiểm tra đúng schema repairdesk, sao lưu và thử khôi phục trước khi chạy riêng db/upgrade-intake.sql. Script dùng USE repairdesk, thêm bảng InnoDB intake_requests, không sửa dữ liệu các phiếu. Nếu bảng đã có, đối chiếu cấu trúc vì IF NOT EXISTS không kiểm tra cột. Chưa chạy trên hệ thống cửa hàng.

Thứ tự nâng cấp là DB, API rồi Flutter. Kiểm hai POST cùng khóa bằng suite MySQL trước khi bật nút gửi lại. Client web cũ không gửi khóa vẫn hoạt động. Khi hạ phiên bản, ngừng gửi từ mobile trước khi đổi API và giữ bảng để đối chiếu. Không xóa volume để chạy lại init.

Từ gốc với Docker Linux và Flutter trên PATH, chạy trong PowerShell riêng để kiểm thử. Container MySQL dùng cổng loopback ngẫu nhiên, tự dừng sau test.

```powershell
$env:DART_EXE = Join-Path (Split-Path (Get-Command flutter.bat).Source) 'cache\dart-sdk\bin\dart.exe'
$env:RUN_INVENTORY_DB='1'
node --test backend/test/*.test.js backend/scripts/mobile-contract.cjs
```

## QR tra cứu khi demo

1. Sao lưu DB hiện có. Compose chạy estimates-init để bổ sung bảng ticket_estimates nếu thiếu, giữ nguyên phiếu và báo giá cũ. Cài thủ công cần chạy `db/upgrade-estimates.sql` trong database repairdesk trước khi cập nhật backend.
2. Chạy `docker compose up --build`. Khi web healthy, quick-tunnel kết nối tới web:8081. Tìm dòng https://…trycloudflare.com trong terminal. Khi chạy nền, dùng `docker compose logs --tail 50 quick-tunnel`. Đường dẫn gốc chuyển đến /track. Cổng này chỉ phục vụ trang, tài nguyên và API tra cứu, phản hồi báo giá. Tem nội bộ vẫn trỏ về địa chỉ nhân viên đang mở.
3. Từ localhost mở In phiếu. Backend đọc /ready và /quicktunnel trên cổng metrics nội bộ rồi thử HTTPS /track mà không gửi dữ liệu khách. Trang in kiểm tra lại mỗi 10 giây. Nếu có cảnh báo, kiểm tra bằng điện thoại trước khi in. Nếu DNS lỗi, thử `docker compose restart quick-tunnel` và xem lại log. Địa chỉ có thể đổi, QR trên giấy sẽ không tự cập nhật. Dừng bằng `docker compose stop quick-tunnel`. Đặt QUICK_TUNNEL=0 để tắt ở lượt khởi động tiếp theo.
4. Nơi dùng thật nên đặt QUICK_TUNNEL=0 và PUBLIC_TRACK_ORIGIN=https://ten-mien-cua-ban trong .env, thay bằng tên miền HTTPS đã định tuyến. Dùng connector cố định theo mục dưới. Giữ trống PUBLIC_TRACK_ORIGIN khi thử tên miền tạm.

### Dự phòng khi không có DNS công khai

Chỉ dùng dữ liệu giả trên Wi-Fi riêng đáng tin cậy vì địa chỉ LAN dùng HTTP. Trong PowerShell chạy `ipconfig`, lấy IPv4 của Wi-Fi và thay địa chỉ ví dụ bên dưới. Để trống PUBLIC_TRACK_ORIGIN. Cổng 8081 chỉ mở trang khách trên IP này. Điện thoại phải cùng mạng và tường lửa phải cho phép kết nối.

```powershell
$env:LAN_TRACK_IP = '192.168.1.20'
$env:QUICK_TUNNEL = '0'
docker compose -f docker-compose.yml -f docker-compose.lan.yml up --build
```

Sau demo dừng Compose, mở cửa sổ PowerShell mới và chạy lại Compose mặc định để trở về Quick Tunnel.

## Docker Desktop và Cloudflare Tunnel

Chạy Docker Desktop ở chế độ Linux containers, bật tự khởi động khi đăng nhập Windows. Đặt WEB_PORT=127.0.0.1:8080 và dùng NODE_ENV=production khi phục vụ HTTPS. Chỉ dùng một connector cho cấu hình đã chọn.

| Nơi chạy cloudflared | Đích HTTP trong Cloudflare | Cách vận hành |
|---|---|---|
| Trên Windows | http://127.0.0.1:8080 | Giữ dịch vụ hiện tại và chạy docker compose up -d --wait |
| Profile tunnel trong Compose | http://web:80 | Đặt TUNNEL_TOKEN trong .env rồi chạy docker compose --profile tunnel up -d --wait |

Tham khảo [tài liệu Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/) và [phiên bản connector đã ghim](https://github.com/cloudflare/cloudflared/releases/tag/2026.12.0). Chỉ bật profile khi có tunnel tương ứng. Không đưa token, log kết nối hay tệp .env vào Git. Nếu đã chạy connector ngoài Compose, việc không thấy cloudflared trong danh sách Compose chưa đủ để kết luận mất kết nối.

Sau khi cập nhật, kiểm tra localhost và tên miền riêng biệt. Nếu localhost hoạt động nhưng tên miền không vào được, kiểm tra trạng thái connector trong Cloudflare và địa chỉ đích ở bảng trên. Truy cập /track qua HTTPS trên điện thoại ngoài Wi-Fi cửa hàng. Mở giao diện nhân viên bằng tên miền khi in QR cho khách.

## Phản hồi báo giá v1.7

Hoàn tất nâng cấp v1.6 trước khi chạy ứng dụng mới. Phiên bản v1.7 không yêu cầu thêm bảng. Dùng `docker compose up -d --build --no-deps --wait backend web` khi MySQL đã sẵn sàng. Kiểm tra `/api/health`, trang tra cứu và biểu tượng chuông.

Khách dùng mã phiếu và 4 số cuối để xem tiến độ, sau đó nhập số điện thoại đầy đủ khi xác nhận. Bước này đối chiếu số đã đăng ký, không gửi OTP. Khách muốn điều chỉnh giá cần liên hệ cửa hàng trước khi từ chối. Nhân viên kiểm tra tiền cọc và linh kiện đã xuất khi phiếu bị hủy.

Phản hồi trực tuyến lưu trong `quotes` với thời điểm quyết định và `decided_by` trống. API ghép phản hồi vào lịch sử hiển thị. Phiên bản báo giá đã thay thế không nhận được phản hồi mới. Khi xuất dữ liệu trực tiếp từ MySQL cần đọc cả `quotes` và `ticket_history`.

Thông báo nội bộ làm mới sau mỗi phút khi tab đang hiển thị và ngay khi mở danh sách. Khách cần mở trang tra cứu và bật theo dõi để nhận cập nhật trong trang. Không gửi SMS, email hay thông báo hệ điều hành.

## Nâng cấp lên v1.6

Với bản v1.5 đang chạy, sao lưu cơ sở dữ liệu và tạm dừng ghi dữ liệu. Nếu dùng bản cũ hơn, hoàn tất các bước nâng cấp v1.3 và tài khoản bên dưới trước. Chạy từ thư mục gốc bằng PowerShell với dịch vụ `db` đang chạy.

```powershell
Get-Content -Raw db/upgrade-v16.sql | docker compose exec -T db sh -c 'MYSQL_PWD=$MYSQL_ROOT_PASSWORD mysql -uroot repairdesk'
if ($LASTEXITCODE -ne 0) { throw 'Kiểm tra lỗi nâng cấp trước khi tiếp tục' }
docker compose up -d --build --wait
```

Migration bổ sung `part_lots`, `part_moves` và `repair_terms` trong cơ sở dữ liệu `repairdesk`. Chạy lại được nếu một bảng chưa tạo xong. Volume mới chạy tự động cả hai tệp SQL. Nếu cài MySQL thủ công, chạy `db/schema.sql` rồi `db/upgrade-v16.sql`.

Sau nâng cấp, kiểm tra trang kho, một phiếu hiện có, tra cứu và báo cáo tuần. Nhập tồn đầu kỳ theo lô. Bảo hành 0 ngày nghĩa là chưa áp dụng. Hạn cuối bằng ngày giao máy theo giờ Việt Nam cộng số ngày đã đặt, có hiệu lực đến hết ngày đó.

Để chạy kiểm thử tích hợp từ PowerShell sau khi cài phụ thuộc backend, dùng `$env:RUN_INVENTORY_DB='1'` rồi `node --test backend/test/inventory.test.js`. Bài kiểm thử tạo một container MySQL 8.4 riêng và dọn container khi hoàn tất.

## Nâng cấp tài khoản sau v1.3

Database cài mới có sẵn users.session_version. Với database cũ, sao lưu trước. Kiểm tra cột và chỉ chạy lệnh ALTER một lần nếu chưa có. Các lệnh dưới đây dùng Git Bash tại gốc dự án.

```bash
bash scripts/backup.sh
echo "SHOW COLUMNS FROM users LIKE 'session_version';" | docker compose exec -T db sh -c 'MYSQL_PWD=$MYSQL_ROOT_PASSWORD mysql -uroot $MYSQL_DATABASE'
# Chỉ chạy dòng sau nếu truy vấn thành công và không trả dòng nào
docker compose exec -T db sh -c 'MYSQL_PWD=$MYSQL_ROOT_PASSWORD mysql -uroot $MYSQL_DATABASE' < db/upgrade-sessions.sql
docker compose up -d --build --wait --no-deps backend web
```

## Lịch Windows

Chạy từ gốc dự án trong PowerShell bằng tài khoản đang dùng Docker Desktop và Git for Windows. Chế độ Install đăng ký hai tác vụ chạy với quyền người dùng khi đăng nhập. Kiểm tra trước khi cài để tránh trùng lịch.

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/maintenance.ps1 -Mode Backup
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/maintenance.ps1 -Mode Check
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File scripts/maintenance.ps1 -Mode Install
Get-ScheduledTask -TaskName 'RepairDesk-*' | Get-ScheduledTaskInfo
```

RepairDesk-Backup chạy 19 giờ địa phương, giữ bản repairdesk-daily trong 7 ngày. RepairDesk-Check chạy mỗi 5 phút, kiểm tra đường web tới MySQL và tuổi bản sao không quá 26 giờ. Khi có lỗi, xem backups/maintenance.log và thông báo tại máy. Cảnh báo cùng loại lặp lại tối đa mỗi giờ. Có thể tạm dừng từng tác vụ trong Task Scheduler. Lịch phụ thuộc Windows, phiên người dùng và Docker Desktop. Kiểm tra này không xác nhận được tên miền công khai.

## Nghiệm thu

Chạy npm --prefix frontend run lint và npm --prefix frontend run build. Trên dữ liệu thử riêng, kiểm tra tạo phiếu, phân công, báo giá, nhận cọc, giao máy, tra cứu, thống kê và đổi mật khẩu. Không dùng tài khoản cửa hàng cho diễn tập.

## Kiểm tra đầu ca

1. Chạy `docker compose ps` ở thư mục dự án. Xác nhận db và backend healthy, web đang chạy.
2. Kiểm tra `/api/health` qua địa chỉ web của cửa hàng. Kỳ vọng HTTP 200 và database connected. Nếu lỗi, ghi thời điểm và dịch vụ lỗi, báo người vận hành. Tránh gửi dữ liệu khách hoặc cấu hình riêng vào báo cáo.
3. Đối chiếu thời điểm bản sao thành công gần nhất, dung lượng còn trống và biên nhận bản sao ngoài máy theo lịch được duyệt. Báo chủ tiệm nếu trễ hạn.

## Sao lưu và khôi phục thử

- Đọc mục sao lưu của [README](../README.md) trước khi thực hiện. Dùng Bash từ thư mục gốc. Xác nhận đúng project Compose và thư mục đích. `bash scripts/backup.sh` tạo bản nén, kiểm tra đủ bảng rồi mới công bố tệp hoàn chỉnh. Script dọn bản cũ theo tiền tố và KEEP_DAYS, mặc định 7 ngày.
- Không đưa bản sao vào Git. Chỉ chuyển bản sao đến nơi lưu được chủ tiệm phê duyệt, có kiểm soát truy cập. Không coi bản lưu cùng máy là bản sao ngoài máy.
- Để diễn tập với bản sao được duyệt, sử dụng môi trường phục hồi biệt lập. Kiểm tra tên database tạm `restore_test` chưa được dùng vì script sẽ tạo lại rồi xóa nó. Chạy `bash scripts/restore.sh backups/TEN_FILE.sql.gz` sau khi thay tên tệp. Không dùng tùy chọn ghi đè trong diễn tập.
- Đọc cả thông báo KHOP hoặc KHAC. Mã thoát thành công chỉ cho biết việc nạp chạy được. So sánh số dòng không chứng minh từng trường giống nhau. Đối chiếu thêm mã phiếu mẫu, trạng thái, ghi chú, thời điểm và tổng theo tuần trên một bản phục hồi riêng nếu cần nghiệm thu nội dung.
- Nếu sao lưu thất bại, bảo toàn bản tốt gần nhất, kiểm tra dung lượng, trạng thái Docker và nhật ký lỗi. Không coi tệp .partial là bản sao hoàn chỉnh. Nếu phục hồi lỗi, giữ nguyên nguồn và báo chủ tiệm. Chỉ khôi phục vào hệ thống đang dùng theo kế hoạch đã duyệt có thời điểm dừng ghi và phương án quay lại.

## Nhật ký và trách nhiệm

Ghi ngày giờ có múi giờ, người phụ trách, mã lần sao lưu, nơi lưu đã duyệt, số dòng theo từng bảng, thời gian phục hồi, chênh lệch và xử lý. Trước khi vận hành thật, chủ tiệm cần chỉ định người nhận cảnh báo, thời gian gián đoạn tối đa, mức dữ liệu được phép mất, lịch chạy, chu kỳ thử lại và thời hạn lưu. Chưa chuyển dữ liệu ra ngoài máy.

## Nâng cấp lên v1.3

Cài mới dùng db/schema.sql. Với MySQL v1.0 có ba bảng và chưa có cột tickets.serial_no, tạm ngừng tiếp nhận thay đổi và chạy từ thư mục gốc bằng Bash. Chỉ chạy migration một lần. Nếu lệnh lỗi, dừng và kiểm tra cấu trúc bảng trước khi tiếp tục vì MySQL có thể đã áp dụng một phần thay đổi.

```bash
set -e
docker compose build backend web
BACKUP_PREFIX=before-v13 bash scripts/backup.sh
docker compose exec -T db sh -c 'MYSQL_PWD=$MYSQL_ROOT_PASSWORD mysql -uroot $MYSQL_DATABASE' < db/upgrade-v13.sql
docker compose exec -T db sh -c 'MYSQL_PWD=$MYSQL_ROOT_PASSWORD mysql -uroot $MYSQL_DATABASE' < db/upgrade-sessions.sql
docker compose up -d --wait --no-deps backend web
curl -f http://localhost:8080/api/health
```

Đối chiếu số phiếu, thử mở phiếu cũ và xem trước bản in. Kiểm tra bản sao mới bằng scripts/restore.sh ở chế độ thử. So sánh số dòng gồm cả quotes. Bản sao v1.0 cần được khôi phục trong cơ sở dữ liệu trống với mã ứng dụng tương ứng trước khi nâng cấp lại. Bản sao có ảnh có thể lớn hơn đáng kể.
