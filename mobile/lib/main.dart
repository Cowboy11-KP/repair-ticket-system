import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:image_picker/image_picker.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:material_ui/material_ui.dart';

import 'package:flutter_svg/flutter_svg.dart';

import 'desk_style.dart';
import 'desk_api.dart';
import 'device_label.dart';
import 'issue_review.dart';
import 'voice.dart';

const statusLabels = {
  'received': 'Đã nhận',
  'checking': 'Đang kiểm tra',
  'awaiting_approval': 'Chờ duyệt giá',
  'repairing': 'Đang sửa',
  'waiting_parts': 'Chờ linh kiện',
  'quality_check': 'Kiểm tra sau sửa',
  'done': 'Chờ nhận máy',
  'delivered': 'Đã giao',
  'cancelled': 'Đã hủy',
};

Future<void> deleteCapture(String path) async {
  final file = File(path);
  if (file.absolute.path.startsWith('${Directory.systemTemp.absolute.path}/')) {
    await file.delete();
  }
}

void main() {
  final origin = kIsWeb
      ? Uri.parse(Uri.base.origin)
      : Uri.tryParse(const String.fromEnvironment('API_ORIGIN'));
  DeskApi? api;
  try {
    if (origin != null) {
      api = DeskApi(
        origin,
        allowLocal: kDebugMode || (kIsWeb && origin.host == '127.0.0.1'),
      );
    }
  } on ArgumentError {
    api = null;
  }
  runApp(
    MaterialApp(
      debugShowCheckedModeBanner: false,
      theme: deskTheme(),
      home: api == null
          ? const Scaffold(
              body: Center(child: Text('Kiểm tra cấu hình API_ORIGIN')),
            )
          : IntakePage(api: api),
    ),
  );
}

class IntakePage extends StatefulWidget {
  const IntakePage({super.key, required this.api});
  final DeskApi api;
  @override
  State<IntakePage> createState() => _IntakeState();
}

class _IntakeState extends State<IntakePage> {
  final fields = List.generate(4, (_) => TextEditingController());
  final form = GlobalKey<FormState>();
  final scroll = ScrollController();
  bool showPassword = false;
  bool busy = false;
  String? message;
  bool checkWeb = false;
  Uint8List? photo;
  DeviceIds? deviceIds;
  String? originalIssue;

  Future<void> dictate() async {
    final current = fields[3].text;
    final text = await showDialog<String>(
      context: context,
      builder: (_) => VoiceDialog(current: current),
    );
    if (!mounted || text == null || fields[3].text != current) return;
    await reviewIssue(text);
  }

  Future<void> reviewIssue([String? spoken]) async {
    final source = spoken == null
        ? fields[3].text
        : appendVoice(fields[3].text, spoken)!;
    final original = spoken == null
        ? originalIssue ?? source
        : appendVoice(originalIssue ?? fields[3].text, spoken) ?? source;
    if (source.trim().isEmpty) {
      form.currentState?.validate();
      return;
    }
    final result = await Navigator.push<String>(
      context,
      MaterialPageRoute(
        builder: (_) => IssueReview(source: source, original: original),
      ),
    );
    if (!mounted || result == null) return;
    setState(() {
      originalIssue = original;
      fields[3].text = result;
    });
  }

  int? createdId;

  Future<void> action(Future<void> Function() run) async {
    if (busy) return;
    setState(() {
      busy = true;
      message = null;
    });
    try {
      await run();
    } catch (error) {
      if (!mounted) return;
      if (!widget.api.signedIn) {
        clear();
        createdId = null;
        checkWeb = false;
        message = 'Phiên đã hết hạn. Vui lòng đăng nhập lại.';
      } else {
        message = error is FormatException
            ? 'Mã phiếu hoặc địa chỉ QR không hợp lệ.'
            : 'Không tìm thấy dữ liệu hoặc kết nối bị gián đoạn.';
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> search() async {
    final query = fields[1].text.trim().isNotEmpty
        ? fields[1].text.trim()
        : fields[0].text.trim();
    if (query.isEmpty) {
      message = 'Nhập tên hoặc số điện thoại để tìm khách.';
      return;
    }
    final rows = await widget.api.customers(query);
    if (!mounted) return;
    if (rows.isEmpty) {
      message = 'Chưa tìm thấy khách. Có thể tiếp tục nhập tay.';
      return;
    }
    final row = await showModalBottomSheet<Map<String, dynamic>>(
      context: context,
      builder: (context) => SafeArea(
        child: ListView(
          children: [
            for (final customer in rows)
              ListTile(
                title: Text(customer['customer_name']),
                subtitle: Text(customer['customer_phone']),
                onTap: () => Navigator.pop(context, customer),
              ),
          ],
        ),
      ),
    );
    if (row != null && mounted) {
      fields[0].text = row['customer_name'];
      fields[1].text = row['customer_phone'];
    }
  }

  Future<void> showTicket(int id) async {
    final ticket = await widget.api.detail(id);
    if (!mounted) return;
    await showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('${ticket['code']} · #$id'),
        content: SingleChildScrollView(
          child: Text(
            "${ticket['customer_name']}\n${ticket['device_type']}\n${ticket['issue_description']}\n\nTrạng thái: ${statusLabels[ticket['status']] ?? ticket['status']}",
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Đóng'),
          ),
        ],
      ),
    );
  }

  Future<String?> scanValue(BuildContext context, String title) {
    bool done = false;
    return Navigator.push<String>(
      context,
      MaterialPageRoute(
        builder: (context) => Scaffold(
          appBar: AppBar(title: Text(title)),
          body: MobileScanner(
            errorBuilder: (_, error) => const Center(
              child: Text('Kiểm tra quyền camera hoặc quay lại nhập mã phiếu.'),
            ),
            onDetect: (capture) {
              final code = capture.barcodes
                  .map((b) => b.rawValue)
                  .whereType<String>()
                  .toSet()
                  .join('\n');
              if (!done &&
                  code.isNotEmpty &&
                  context.mounted &&
                  ModalRoute.of(context)?.isCurrent == true) {
                done = true;
                Navigator.pop(context, code);
              }
            },
          ),
        ),
      ),
    );
  }

  Future<void> editDevice() async {
    final result = await Navigator.push<DeviceIds>(
      context,
      MaterialPageRoute(
        builder: (_) => DeviceLabelPage(
          initial: deviceIds,
          scan: (ctx) => scanValue(ctx, 'Quét mã thiết bị'),
        ),
      ),
    );
    if (mounted && result != null) {
      setState(
        () => deviceIds =
            result.brand.isEmpty &&
                result.model.isEmpty &&
                result.serial.isEmpty
            ? null
            : result,
      );
    }
  }

  Future<void> lookup(bool scan) async {
    String manual = '';
    final value = scan
        ? await scanValue(context, 'Quét QR phiếu')
        : await showDialog<String>(
            context: context,
            builder: (context) => AlertDialog(
              title: const Text('Tìm phiếu'),
              content: TextField(
                autofocus: true,
                decoration: const InputDecoration(labelText: 'Mã RT-XXXXXXXX'),
                onChanged: (v) => manual = v,
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(context, manual),
                  child: const Text('Xem'),
                ),
              ],
            ),
          );
    if (value != null && mounted) {
      await showTicket(await widget.api.resolveTicket(value));
    }
  }

  Future<void> capture() async {
    try {
      final image = await ImagePicker().pickImage(
        source: ImageSource.camera,
        maxWidth: 1280,
        maxHeight: 1280,
        imageQuality: 75,
        requestFullMetadata: false,
      );
      if (image == null) return;
      try {
        if (await image.length() <= 600000) {
          final bytes = await image.readAsBytes();
          if (bytes.length >= 4 &&
              bytes[0] == 255 &&
              bytes[1] == 216 &&
              bytes[bytes.length - 2] == 255 &&
              bytes.last == 217) {
            photo = bytes;
            return;
          }
        }
        message = 'Cần ảnh JPEG tối đa 600 KB. Hãy chụp lại.';
      } finally {
        // Only the temporary camera capture returned by image_picker.
        if (!kIsWeb) await deleteCapture(image.path);
      }
    } catch (_) {
      message = 'Kiểm tra quyền camera hoặc tiếp tục nhận máy không ảnh.';
    }
  }

  @override
  void dispose() {
    for (final field in fields) {
      field.dispose();
    }
    scroll.dispose();
    super.dispose();
  }

  void clear() {
    originalIssue = null;
    deviceIds = null;
    photo = null;
    for (final field in fields) {
      field.clear();
    }
  }

  Future<void> submit({bool logout = false}) async {
    if (busy) return;
    final api = widget.api;
    final intake = api.signedIn && !logout;
    final values = fields.map((c) => c.text.trim()).toList();
    if (!logout && form.currentState?.validate() != true) return;
    FocusManager.instance.primaryFocus?.unfocus();
    setState(() {
      busy = true;
      message = null;
    });
    try {
      if (logout) {
        await api.logout();
      } else if (!intake) {
        await api.login(values[0], fields[1].text);
      } else {
        final ticket = await api.create(
          name: values[0],
          phone: values[1],
          device: values[2],
          issue: values[3],
          model: deviceIds?.model,
          brand: deviceIds?.brand,
          serial: deviceIds?.serial,
          photo: photo == null
              ? null
              : 'data:image/jpeg;base64,${base64Encode(photo!)}',
        );
        createdId = ticket.id;
        message = 'Đã nhận ${ticket.code} · ID ${ticket.id}';
      }
      if (mounted) {
        clear();
        showPassword = false;
        if (scroll.hasClients) scroll.jumpTo(0);
      }
      checkWeb = false;
    } on OpenTicket catch (e) {
      checkWeb = false;
      message =
          'Serial đang có phiếu mở ${e.code}. Kiểm tra phiếu trước khi nhận thêm.';
    } catch (error) {
      checkWeb =
          intake &&
          (error is! ApiError ||
              error.status >= 500 ||
              error.status == 409 ||
              checkWeb);
      message = checkWeb
          ? 'Chưa rõ kết quả. Kiểm tra trên web trước khi tạo lại.'
          : logout
          ? 'Đã xóa phiên trên máy. Không liên hệ được máy chủ.'
          : error is ApiError && error.status == 401
          ? 'Đăng nhập lại để tiếp tục.'
          : 'Không thể gửi. Kiểm tra thông tin và kết nối.';
    } finally {
      if (mounted) {
        if (!api.signedIn) {
          createdId = null;
          clear();
          checkWeb = false;
        }
        setState(() => busy = false);
      }
    }
  }

  Widget field(int index, String label, {IconData? icon}) {
    final intake = widget.api.signedIn;
    final password = !intake && index == 1;
    final phone = intake && index == 1;
    return TextFormField(
      key: ValueKey(label),
      controller: fields[index],
      enabled: !busy && !checkWeb,
      obscureText: password && !showPassword,
      autocorrect: false,
      enableSuggestions: false,
      validator: (value) {
        if (value == null || value.trim().isEmpty) {
          return 'Vui lòng nhập ${label.toLowerCase()}';
        }
        if (phone && !RegExp(r'^[0-9]{8,15}$').hasMatch(value.trim())) {
          return 'Nhập từ 8 đến 15 chữ số';
        }
        return null;
      },
      keyboardType: phone ? TextInputType.phone : null,
      textInputAction: index == 3
          ? TextInputAction.newline
          : password
          ? TextInputAction.done
          : TextInputAction.next,
      onFieldSubmitted: password ? (_) => submit() : null,
      maxLines: index == 3 ? 2 : 1,
      maxLength: intake ? [100, 15, 50, 2000][index] : null,
      decoration: InputDecoration(
        labelText: label,
        counterText: '',
        alignLabelWithHint: true,
        prefixIcon: icon == null ? null : Icon(icon, size: 20),
        suffixIcon: password
            ? IconButton(
                tooltip: showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu',
                onPressed: () => setState(() => showPassword = !showPassword),
                icon: Icon(
                  showPassword
                      ? Icons.visibility_off_outlined
                      : Icons.visibility_outlined,
                  size: 21,
                ),
              )
            : null,
      ),
    );
  }

  Widget primary(bool intake) {
    if (busy) {
      return const SizedBox(
        height: 50,
        child: Center(child: CircularProgressIndicator.adaptive()),
      );
    }
    if (checkWeb) {
      return Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (const bool.fromEnvironment('IDEMPOTENT_INTAKE'))
            FilledButton(
              onPressed: submit,
              child: const Text('Gửi lại cùng mã yêu cầu'),
            ),
          TextButton(
            onPressed: () => setState(() {
              widget.api.discardIntake();
              clear();
              checkWeb = false;
              message = null;
            }),
            child: const Text('Đã kiểm tra web, xóa biểu mẫu'),
          ),
        ],
      );
    }
    return FilledButton.icon(
      onPressed: submit,
      icon: Icon(
        intake ? Icons.add_task : Icons.arrow_forward_rounded,
        size: 21,
      ),
      label: Text(intake ? 'Tạo phiếu' : 'Đăng nhập'),
    );
  }

  @override
  Widget build(BuildContext context) {
    final intake = widget.api.signedIn;
    final locked = busy || checkWeb;
    final ids = deviceIds;
    return Scaffold(
      appBar: AppBar(
        title: const Brand(),
        titleSpacing: 16,
        actions: [
          if (intake) ...[
            IconButton(
              tooltip: 'Tìm phiếu',
              onPressed: busy ? null : () => action(() => lookup(false)),
              icon: const Icon(Icons.search),
            ),
            IconButton(
              tooltip: 'Quét QR',
              onPressed: busy ? null : () => action(() => lookup(true)),
              icon: const Icon(Icons.qr_code_scanner),
            ),
            IconButton(
              tooltip: 'Đăng xuất',
              onPressed: busy ? null : () => submit(logout: true),
              icon: const Icon(Icons.logout, size: 21),
            ),
          ],
        ],
      ),
      bottomNavigationBar: intake ? ActionBar(child: primary(true)) : null,
      body: SafeArea(
        child: SingleChildScrollView(
          controller: scroll,
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 520),
              child: Form(
                key: form,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    if (!intake) ...[
                      Container(
                        height: MediaQuery.sizeOf(context).height < 690
                            ? 128
                            : 198,
                        margin: const EdgeInsets.only(bottom: 16),
                        decoration: BoxDecoration(
                          color: rail,
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: SvgPicture.asset(
                          'assets/workbench.svg',
                          fit: BoxFit.contain,
                        ),
                      ),
                      DeskPanel(
                        children: [
                          const Text('Đăng nhập nhân viên', style: titleStyle),
                          const SizedBox(height: 6),
                          const Text(
                            'Dùng tài khoản cửa hàng để tiếp nhận và tra cứu phiếu sửa chữa.',
                            style: TextStyle(color: muted, height: 1.5),
                          ),
                          const SizedBox(height: 22),
                          field(0, 'Tài khoản', icon: Icons.person_outline),
                          const SizedBox(height: 16),
                          field(1, 'Mật khẩu', icon: Icons.lock_outline),
                          if (message != null) ...[
                            const SizedBox(height: 12),
                            Notice(message!),
                          ],
                          const SizedBox(height: 20),
                          primary(false),
                        ],
                      ),
                    ] else ...[
                      Row(
                        children: [
                          const Expanded(
                            child: Text('Nhận máy', style: titleStyle),
                          ),
                          if (createdId != null)
                            TextButton(
                              onPressed: busy
                                  ? null
                                  : () => action(() => showTicket(createdId!)),
                              child: Text('Xem phiếu vừa tạo #$createdId'),
                            ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      if (message != null) ...[
                        Notice(
                          message!,
                          success: message!.startsWith('Đã nhận'),
                        ),
                        const SizedBox(height: 12),
                      ],
                      DeskPanel(
                        title: 'Khách hàng',
                        icon: Icons.person_outline_rounded,
                        children: [
                          field(0, 'Tên khách'),
                          const SizedBox(height: 12),
                          field(1, 'Số điện thoại'),
                          TextButton.icon(
                            onPressed: locked ? null : () => action(search),
                            icon: const Icon(Icons.search, size: 19),
                            label: const Text('Tìm khách theo số hoặc tên'),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      DeskPanel(
                        title: 'Thiết bị',
                        icon: Icons.laptop_mac_outlined,
                        children: [
                          field(2, 'Loại máy'),
                          const SizedBox(height: 12),
                          FilledButton.tonalIcon(
                            onPressed: locked ? null : editDevice,
                            style: FilledButton.styleFrom(
                              backgroundColor: tint,
                              foregroundColor: actionColor,
                            ),
                            icon: const Icon(
                              Icons.document_scanner_outlined,
                              size: 20,
                            ),
                            label: Text(
                              ids == null
                                  ? 'Đọc nhãn thiết bị'
                                  : 'Sửa nhãn thiết bị',
                            ),
                          ),
                          if (ids != null)
                            Padding(
                              padding: const EdgeInsets.only(top: 10),
                              child: Text(
                                [
                                  if (ids.brand.isNotEmpty)
                                    'Hãng: ${ids.brand}',
                                  if (ids.model.isNotEmpty)
                                    'Model: ${ids.model}',
                                  if (ids.serial.isNotEmpty)
                                    'Serial: ${ids.serial}',
                                ].join('\n'),
                                style: const TextStyle(
                                  fontWeight: FontWeight.w600,
                                  height: 1.5,
                                ),
                              ),
                            ),
                          const SizedBox(height: 14),
                          field(3, 'Mô tả lỗi'),
                          if (kIsWeb)
                            TextButton.icon(
                              icon: const Icon(Icons.mic_none),
                              label: const Text('Nhập giọng nói'),
                              onPressed: locked ? null : dictate,
                            ),
                          TextButton.icon(
                            icon: const Icon(
                              Icons.fact_check_outlined,
                              size: 20,
                            ),
                            label: const Text('Rà soát mô tả'),
                            onPressed: locked ? null : reviewIssue,
                          ),
                          const SizedBox(height: 12),
                          if (photo != null) Image.memory(photo!, height: 120),
                          OutlinedButton.icon(
                            onPressed: locked
                                ? null
                                : photo == null
                                ? () => action(capture)
                                : () => setState(() => photo = null),
                            icon: Icon(
                              photo == null
                                  ? Icons.photo_camera_outlined
                                  : Icons.delete_outline,
                              size: 20,
                            ),
                            label: Text(
                              photo == null ? 'Chụp ảnh tình trạng' : 'Bỏ ảnh',
                            ),
                          ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
