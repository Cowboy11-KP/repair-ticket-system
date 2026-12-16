# Vận hành RepairDesk

## Nghiệm thu độc lập

Yêu cầu Node.js 22.12 trở lên, npm, Chrome, Docker Compose v2 với Linux containers và Bash có gzip. Trên Windows dùng Git Bash tại vị trí cài đặt mặc định. Từ thư mục gốc, cài thư viện khi thiết lập lần đầu hoặc khi lockfile đổi.

```sh
npm ci --prefix frontend
npm ci --prefix tests
npm --prefix tests test
npm --prefix tests run test:e2e
```

Lệnh cuối build backend, khởi động MySQL 8.4 trong bộ nhớ và chạy frontend qua Vite trên loopback. Chrome chạy nền bằng Playwright Core, không cần Python. Mỗi lần chạy sinh tên Compose riêng bắt đầu bằng `repairqa`, dùng tài khoản mẫu và thư mục tạm riêng. Quá trình kết thúc sẽ dừng dịch vụ thử và xóa thư mục tạm. Không dùng môi trường này làm nơi lưu dữ liệu.

Nếu bị ngắt giữa chừng, đối chiếu tên in ở dòng `Isolated project` với `docker compose ls`. Chỉ dọn project thử đúng tên sau khi xác nhận. Không dừng stack cửa hàng để xử lý lỗi kiểm thử.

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

Ghi ngày giờ có múi giờ, người phụ trách, mã lần sao lưu, nơi lưu đã duyệt, số dòng theo từng bảng, thời gian phục hồi, chênh lệch và xử lý. Trước khi vận hành thật, chủ tiệm cần chỉ định người nhận cảnh báo, thời gian gián đoạn tối đa, mức dữ liệu được phép mất, lịch chạy, chu kỳ thử lại và thời hạn lưu. Chưa kích hoạt lịch hay chuyển dữ liệu ra ngoài máy.

## Nâng cấp lên v1.3

Cài mới dùng db/schema.sql. Với MySQL v1.0 có ba bảng và chưa có cột tickets.serial_no, tạm ngừng tiếp nhận thay đổi và chạy từ thư mục gốc bằng Bash. Chỉ chạy migration một lần. Nếu lệnh lỗi, dừng và kiểm tra cấu trúc bảng trước khi tiếp tục vì MySQL có thể đã áp dụng một phần thay đổi.

```bash
set -e
docker compose build backend web
BACKUP_PREFIX=before-v13 bash scripts/backup.sh
docker compose exec -T db sh -c 'MYSQL_PWD=$MYSQL_ROOT_PASSWORD mysql -uroot $MYSQL_DATABASE' < db/upgrade-v13.sql
docker compose up -d --wait --no-deps backend web
curl -f http://localhost:8080/api/health
```

Đối chiếu số phiếu, thử mở phiếu cũ và xem trước bản in. Kiểm tra bản sao mới bằng scripts/restore.sh ở chế độ thử. So sánh số dòng gồm cả quotes. Bản sao v1.0 cần được khôi phục trong cơ sở dữ liệu trống với mã ứng dụng tương ứng trước khi nâng cấp lại. Bản sao có ảnh có thể lớn hơn đáng kể.
