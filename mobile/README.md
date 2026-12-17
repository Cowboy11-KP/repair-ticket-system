# RepairDesk · Android thử nghiệm

## Nhập giọng nói trên Flutter Web

Dùng HTTPS hoặc localhost. Trong biểu mẫu nhận máy, chọn **Nhập giọng nói** rồi **Bắt đầu nói**. Cấp quyền micro nếu muốn, nói một câu rồi chọn **Dừng**. Kiểm tra lời gốc, sửa và chọn **Dùng mô tả này**. Hủy để giữ nguyên mô tả trước đó. Nếu trình duyệt thiếu nhận dạng cục bộ vi-VN hoặc quyền micro, nhập tay. Chưa bật chức năng này trong ứng dụng Android.

### Đo thử nhận dạng cục bộ bằng Playwright

Chạy riêng trong thư mục mobile với Chrome và môi trường Python 3.12 tách biệt. Hai lệnh tải mô hình và cài gói Chrome cần mạng. Hồ sơ Chrome thử nghiệm nằm trong thư mục tạm repairdesk-voice-bench. Không dùng hồ sơ cá nhân. Các phụ thuộc chỉ dùng cho QA.

```powershell
flutter build web --no-wasm-dry-run --no-web-resources-cdn --base-href /mobile/ --dart-define=IDEMPOTENT_INTAKE=true
python -m pip install playwright==1.66.0 piper-tts==1.9.2
python -m piper_tts.download_voices --download-dir $env:TEMP vi_VN-vais1000-medium
python tool/install_voice_qa.py
python tool/voice_qa.py "$env:TEMP\vi_VN-vais1000-medium.onnx"
```

Playwright phục vụ bản build tại 127.0.0.1, giả lập đăng nhập và chặn yêu cầu trang ngoài bộ tệp thử. Không tạo phiếu. Bốn câu tổng hợp luân phiên với dán văn bản. Đo từ thao tác bắt đầu nhập đến khi màn hình duyệt xuất hiện, gồm cả thời gian chờ tự động hóa. So sánh các từ sau khi bỏ dấu câu và phân biệt hoa thường, giữ dấu tiếng Việt. Báo riêng số lần không có bản chép lời và trả mã lỗi nếu có lần thất bại. Không suy ra tốc độ gõ, độ chính xác với người thật hoặc chấp nhận cổng P3 từ kết quả này.

## Rà soát mô tả tiếng Việt

Sau khi nhập mô tả lỗi, chọn **Rà soát mô tả** để xem các cụm từ khớp với nhóm triệu chứng. Ví dụ, “Máy không lên nguồn; loa rè” gợi ý hai nhóm nguồn và âm thanh. Phần nội dung dự kiến in chỉ chuẩn hóa khoảng trắng và ngắt dòng sau dấu chấm phẩy. Nhân viên có thể chỉnh tay rồi chọn **Dùng mô tả này**, hoặc hủy để quay lại mà không thay đổi biểu mẫu.

Khi mở lại, có thể khôi phục lời gốc trước lần áp dụng đầu tiên. Lời gốc chỉ được giữ tạm trong bộ nhớ của biểu mẫu và bị xóa khi xóa biểu mẫu, tạo phiếu thành công hoặc kết thúc phiên. Chỉ nội dung cuối cùng được dùng làm issue_description. Phần rà soát chạy bằng quy tắc tiếng Việt cục bộ, không gọi AI, không thu âm, không đề xuất thay linh kiện hay báo giá. Có thể bỏ qua và tạo phiếu thủ công.

## Kiểm tra giao diện trên trình duyệt

Bản Flutter Web dùng chung origin với API và cookie HttpOnly do trình duyệt quản lý. Chỉ dùng môi trường kiểm thử riêng, tránh mở hai tài khoản khác nhau trong cùng hồ sơ trình duyệt. Android tiếp tục dùng API_ORIGIN. Không đưa Flutter vào gói production của React.

Từ gốc kho mã, cần Flutter, Chrome, Python có gói playwright, Node với phụ thuộc backend và frontend, Docker Linux cùng image mysql:8.4. Nếu dùng thư viện Playwright tạm đã cài trên máy này, đặt `$env:PYTHONPATH="$env:TEMP\repairdesk-web-qa"`. Trong terminal PowerShell riêng chạy lần lượt

```powershell
npm.cmd --prefix frontend run build
Set-Location mobile
flutter pub get
npm.cmd --prefix tool/ocr ci --ignore-scripts
node tool/ocr/prepare.mjs
flutter build web --no-web-resources-cdn --base-href /mobile/ --dart-define=IDEMPOTENT_INTAKE=true
Set-Location ..
$env:DART_EXE = Join-Path (Split-Path (Get-Command flutter.bat).Source) 'cache\dart-sdk\bin\dart.exe'
$env:RUN_INVENTORY_DB='1'
$env:RUN_MOBILE_WEB='1'
node --test backend/test/*.test.js backend/scripts/mobile-contract.cjs
```

backend/test/inventory.test.js mở Express tạm ở 127.0.0.1 cổng ngẫu nhiên, phục vụ Flutter tại /mobile/ và React tại /. mobile/tool/web_qa.py dùng Chrome headless, tài khoản và dữ liệu tổng hợp. Ảnh và PDF nằm trong mobile/build/qa/ sau khi chạy. Server và MySQL tự dừng. Kiểm tra giao diện này không cần máy ảo Android.

## Nhãn thiết bị

Sau khi đọc ảnh, chọn **Phóng to nhãn** và dùng hai ngón tay để xem kỹ từng ký tự. Khi quay lại, đối chiếu serial trước khi xác nhận. Cảnh báo O/0, I/1, B/8 và S/5 dựa trên các ký tự có trong kết quả, không phải xác suất đúng của OCR. Ứng dụng không tự đổi chữ thành số hoặc ngược lại. Dừng đọc sẽ bỏ qua kết quả về muộn.

Hỗ trợ nhiều trường có nhãn trên một dòng, ví dụ `Manufacturer: Demo Model No.: X-7 S/N: 007 P/N: FAN-7`. Giữ số 0 đầu mã. Bỏ qua dòng có tiền tố lạ, mã quy định, FCC ID và IMEI thay vì gán vào serial. Nếu OCR thiếu dấu phân cách, kiểm tra lại ảnh và nhập tay.

Chọn **Đọc nhãn thiết bị** rồi chọn ảnh trên web, chụp nhãn trên Android, quét mã vạch hoặc nhập tay. Với nội dung như `Brand: Demo; Model: Demo X2; S/N: 00QA42`, nút **Tách mã từ nhãn** đưa từng mã có nhãn rõ ràng vào ô tương ứng. P/N chỉ để tham khảo. Nhiều ứng viên cùng loại sẽ để trống ô và hiện tối đa năm lựa chọn. Có thể xóa chữ nhận sai và nhập lại. Đối chiếu với máy rồi xác nhận. Hủy để giữ kết quả trước đó. Chỉ hãng, model và serial đã xác nhận được gửi cùng thông tin phiếu. Ảnh tình trạng máy là tệp riêng do nhân viên chủ động đính kèm.

Web dùng Tesseract.js với mô hình tiếng Anh để đọc ký tự Latin. Hai lệnh trong tool/ocr chuẩn bị tài nguyên cục bộ cho bản build web, bao gồm giấy phép. Thư mục web/ocr được tạo lại từ lockfile và không đưa vào Git. Khi OCR không khả dụng, vẫn có thể nhập tay. Đường dẫn Android dùng ML Kit và chưa được kiểm trên thiết bị. Dừng đọc loại bỏ kết quả đến trễ. Nhận dạng có thể sai ngay cả khi ảnh rõ.

Danh mục tùy chọn dùng tham số build `DEVICE_CATALOG` dạng mảng JSON gồm các đối tượng có `brand`, `model`, `aliases` (mảng chuỗi). Có thể dùng --dart-define-from-file với một tệp JSON chứa khóa này và giá trị là chuỗi JSON. Chỉ dùng tên công khai đã xác minh. Không đưa giá hoặc khóa bí mật vào bản build. So khớp chính xác sau khi chuẩn hóa khoảng trắng và chữ hoa, giữ dấu phân cách mã, lọc theo hãng nếu có. Gợi ý chỉ thay đổi khi nhân viên chọn. Mặc định không có dữ liệu danh mục cửa hàng.

### Đọc kết quả kiểm thử OCR

Playwright tạo ảnh tổng hợp có chữ DELL, HP, ASUS và ACER. Các mã máy trong ảnh là dữ liệu thử, không dùng làm danh mục. Hai mẫu có serial rõ ràng. Một mẫu chỉ có mã quy định và một mẫu có hai serial khác nhau, cả hai phải để trống serial. Bộ kiểm thử còn dùng ảnh mờ để thử nhập tay, và trả kết quả giả lập trễ để kiểm tra nút dừng.

`mobile/build/qa/ocr-results.json` ghi số mili giây trong hàm đọc ảnh trên Chrome cho từng mẫu sau lần đọc đầu, không gồm chọn tệp và thao tác xác nhận. Trường `serial_match` đúng khi giá trị khớp kỳ vọng, bao gồm để trống nếu không đủ căn cứ. Đây là bài kiểm thử hồi quy giao diện. Cần đo riêng trên điện thoại với ảnh nhãn thật trước khi đánh giá độ chính xác hay tốc độ tại quầy.

## Kiểm tra ứng dụng Flutter

Đăng nhập nhân viên, nhập tay bốn trường, nhận ID và mã phiếu, đăng xuất. Phiên chỉ ở RAM. Dùng môi trường riêng với dữ liệu giả vì nút tạo phiếu sẽ ghi vào API đã cấu hình. Nếu không rõ kết quả, tra cứu trên web trước khi nhập lại.

Đã thử Flutter stable 3.50.3 với Dart 3.14.3. Mở terminal mới để nhận PATH người dùng. Trên máy phát triển Windows hiện tại, SDK nằm ở `%LOCALAPPDATA%\FlutterSDK\flutter`. Kiểm tra bằng `flutter --version` và `flutter doctor`.

```powershell
Set-Location mobile
flutter pub get
flutter analyze
flutter test
flutter build bundle --debug
Set-Location ..
```

Sau khi cài phụ thuộc backend, kiểm hợp đồng từ gốc. Trên Windows chỉ rõ dart.exe để Node chạy trực tiếp.

```powershell
$env:DART_EXE = Join-Path (Split-Path (Get-Command flutter.bat).Source) 'cache\dart-sdk\bin\dart.exe'
node --test backend/scripts/mobile-contract.cjs
```

Trên hệ có dart executable trên PATH, chỉ cần lệnh Node. Script mở Express trên loopback cổng ngẫu nhiên, thay pool bằng dữ liệu giả, gọi tool/intake.dart và tìm phiếu bằng listTickets của React trong phiên khác. Không cần DB hoặc Android SDK cho test này.

## Chạy trên máy ảo

Backend mới cần bảng intake_requests cho yêu cầu từ Flutter. Với DB thử nghiệm có sẵn xem [hướng dẫn nâng cấp](../docs/runbook.md#nhận-máy-di-động-p1). DB mới qua Compose tự nạp bảng. Chỉ thêm `--dart-define=IDEMPOTENT_INTAKE=true` sau khi xác minh backend hỗ trợ khóa. Khi có lỗi mạng, nút gửi lại dùng đúng khóa và dữ liệu đã gửi. Sau khi đóng app, đăng xuất hoặc xóa biểu mẫu, khóa trong RAM mất và phải đối chiếu web trước khi nhập lại.

Nhập số hoặc tên rồi chọn tìm khách. Có thể nhập mã RT bằng tay, quét nhãn nội bộ hoặc QR tra cứu cùng origin API. Nếu địa chỉ web khác API, dùng mã RT. Ảnh JPEG tùy chọn tối đa 600000 byte. Có thể từ chối quyền camera và tiếp tục nhập tay. Chưa kiểm thử phần cứng.

Cần Android SDK và thiết bị hiện trong `flutter devices`. Từ mobile/, đặt biến môi trường API_ORIGIN bằng origin của API thử nghiệm, bao gồm giao thức và cổng thực tế, bỏ /api. Chạy `flutter run --dart-define="API_ORIGIN=$env:API_ORIGIN"`. Chỉ bản debug cho phép HTTP tới 10.0.2.2 (máy chủ từ emulator) hoặc 127.0.0.1. Dùng NODE_ENV=development cho HTTP nội bộ. Thiết bị thật cần HTTPS với chứng chỉ hợp lệ. Không đặt thông tin đăng nhập trong URL.

Tìm mã vừa tạo trên web và đối chiếu ID. Kiểm in, QR và khách tra cứu theo [cổng P1](../docs/mobile-tasks.md). Chưa cấu hình ký phát hành. Tên gói Android do scaffold tạo chỉ dùng thử.
