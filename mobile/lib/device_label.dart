import 'package:material_ui/material_ui.dart';
import 'package:flutter/foundation.dart';
import 'package:image_picker/image_picker.dart';

import 'desk_style.dart';
import 'catalog.dart';
import 'ocr_native.dart' if (dart.library.js_interop) 'ocr_web.dart';

typedef DeviceIds = ({String brand, String model, String serial});
typedef Candidates = ({
  Set<String> brands,
  Set<String> models,
  Set<String> serials,
  Set<String> parts,
});

// Keep label boundaries even for fields that we must never use as a device ID.
final _marker = RegExp(
  r'(?:^|\s)(regulatory model(?: number| no\.?)?|regulatory type|fcc id|imei2?|'
  r'brand|manufacturer|model(?: name| number| no\.?)?|s\s*/\s*n|sn|serial(?: number| no\.?)?|'
  r'p\s*/\s*n|pn|part(?: number| no\.?))\s*[:=：]',
  caseSensitive: false,
);
final _value = RegExp(r'^[a-z0-9][a-z0-9 ._/-]{0,99}$', caseSensitive: false);
final _nestedLabel = RegExp(
  r'\s(?:p\s*/\s*n|s\s*/\s*n|serial|sn|pn|model|regulatory|fcc id|imei|part number)\b',
  caseSensitive: false,
);

// Only explicit labels are candidates. A bare barcode could be a part number.
Candidates parseLabel(String text) {
  final brands = <String>{};
  final parts = <String>{};
  final models = <String>{};
  final serials = <String>{};
  for (final segment in text.split(RegExp(r'[\r\n;|]+'))) {
    final line = segment.trim().replaceAll(RegExp(r'\s+'), ' ');
    final markers = _marker.allMatches(line).toList();
    for (var i = 0; i < markers.length; i++) {
      final match = markers[i];
      // Unknown prefixes (e.g. "Battery Model") must not become device labels.
      if (i == 0 && match.start != 0) continue;
      final label = match[1]!.toLowerCase();
      final end = i + 1 < markers.length ? markers[i + 1].start : line.length;
      final value = line.substring(match.end, end).trim();
      if (!_value.hasMatch(value) || _nestedLabel.hasMatch(value)) continue;
      if (label == 'brand' || label == 'manufacturer') {
        if (value.length <= 80) brands.add(value);
      } else if (label.startsWith('model')) {
        models.add(value);
      } else if (label.startsWith('p')) {
        parts.add(value);
      } else if (label.startsWith('s')) {
        serials.add(value);
      }
    }
  }
  return (brands: brands, models: models, serials: serials, parts: parts);
}

class DeviceLabelPage extends StatefulWidget {
  final DeviceIds? initial;
  final Future<String?> Function(BuildContext) scan;
  const DeviceLabelPage({super.key, required this.initial, required this.scan});
  @override
  State<DeviceLabelPage> createState() => _DeviceLabelState();
}

class _DeviceLabelState extends State<DeviceLabelPage> {
  final scroll = ScrollController();
  final raw = TextEditingController();
  late final brand = TextEditingController(text: widget.initial?.brand);
  late final model = TextEditingController(text: widget.initial?.model);
  late final serial = TextEditingController(text: widget.initial?.serial);
  String? message;

  @override
  void dispose() {
    scroll.dispose();
    if (reading) cancelRead();
    forgetPhoto();
    raw.dispose();
    brand.dispose();
    model.dispose();
    serial.dispose();
    super.dispose();
  }

  void suggest({bool fromPhoto = false}) {
    final found = parseLabel(raw.text);
    choices = found;
    brand.text = found.brands.length == 1 ? found.brands.single : '';
    model.text = found.models.length == 1 ? found.models.single : '';
    serial.text = found.serials.length == 1 ? found.serials.single : '';
    setState(() {
      message =
          found.brands.length > 1 ||
              found.models.length > 1 ||
              found.serials.length > 1
          ? 'Có nhiều mã khác nhau. Chọn mã đúng hoặc nhập tay.'
          : model.text.isEmpty && serial.text.isEmpty
          ? 'Chưa xác định được loại mã. Kiểm tra nhãn và nhập tay.'
          : model.text.isEmpty || serial.text.isEmpty
          ? 'Thiếu model hoặc serial. Kiểm tra nhãn trước khi xác nhận.'
          : 'Đối chiếu từng mã với nhãn máy trước khi xác nhận.';
      if (fromPhoto && serial.text.isNotEmpty) {
        final pairs = [
          for (final pair in ['O0', 'I1', 'B8', 'S5'])
            if (serial.text.toUpperCase().contains(RegExp('[$pair]')))
              pair.split('').join('/'),
        ];
        if (pairs.isNotEmpty) {
          message = 'Kiểm tra serial, dễ nhầm ${pairs.join(", ")}. $message';
        }
      }
    });
    // Reveal the serial and competing values above the fixed confirmation bar.
    if (found.models.isNotEmpty || found.serials.isNotEmpty) {
      FocusManager.instance.primaryFocus?.unfocus();
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted || !scroll.hasClients || choices != found) return;
        final end = scroll.position.maxScrollExtent;
        if (MediaQuery.disableAnimationsOf(context)) {
          scroll.jumpTo(end);
        } else {
          scroll.animateTo(
            end,
            duration: const Duration(milliseconds: 200),
            curve: Curves.easeOut,
          );
        }
      });
    }
  }

  bool reading = false;
  int generation = 0;
  Uint8List? labelPhoto;
  void forgetPhoto() {
    final bytes = labelPhoto;
    labelPhoto = null;
    if (bytes != null) {
      final provider = MemoryImage(bytes);
      provider.evict();
      ResizeImage.resizeIfNeeded(192, null, provider).evict();
    }
  }

  Candidates? choices;

  void clearCandidates() {
    model.clear();
    serial.clear();
    brand.clear();
    choices = null;
    message = null;
  }

  Future<void> readPhoto() async {
    final id = ++generation;
    setState(() {
      reading = true;
      message = null;
    });
    try {
      final photo = await ImagePicker().pickImage(
        source: kIsWeb ? ImageSource.gallery : ImageSource.camera,
        maxWidth: 2048,
        maxHeight: 2048,
        requestFullMetadata: false,
      );
      if (!mounted || id != generation || photo == null) return;
      raw.clear();
      clearCandidates();
      forgetPhoto();
      if (await photo.length() > 8 * 1024 * 1024) throw const FormatException();
      final image = await photo.readAsBytes();
      if (!mounted || id != generation) return;
      setState(() => labelPhoto = image);
      final text = (await readLabel(photo).timeout(const Duration(seconds: 25)))
          .trim();
      if (!mounted || id != generation) return;
      if (text.isEmpty || text.length > 1024) throw const FormatException();
      raw.text = text;
      suggest(fromPhoto: true);
    } catch (_) {
      if (mounted && id == generation) {
        cancelRead();
        message = 'Không đọc được ảnh. Chụp gần nhãn, đủ sáng hoặc nhập tay.';
      }
    } finally {
      if (mounted && id == generation) setState(() => reading = false);
    }
  }

  Future<void> scan() async {
    try {
      final text = await widget.scan(context);
      if (!mounted || text == null) return;
      if (text.length > 1024) throw const FormatException();
      forgetPhoto();
      raw.text = text;
      suggest();
    } catch (_) {
      if (mounted) {
        setState(() => message = 'Không đọc được mã. Vui lòng nhập tay.');
      }
    }
  }

  Widget review(
    TextEditingController controller,
    String label,
    Set<String>? options,
  ) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      TextField(
        controller: controller,
        maxLength: controller == brand ? 80 : 100,
        onChanged: (_) => setState(() {}),
        autocorrect: false,
        enabled: !reading,
        decoration: InputDecoration(labelText: label, counterText: ''),
      ),
      if (options != null && options.length > 1)
        Wrap(
          spacing: 6,
          children: [
            for (final value in options.take(5))
              ActionChip(
                label: Text(value, overflow: TextOverflow.ellipsis),
                onPressed: reading
                    ? null
                    : () => setState(() => controller.text = value),
              ),
          ],
        ),
    ],
  );

  void inspectPhoto() {
    final bytes = labelPhoto;
    if (bytes == null) return;
    showDialog<void>(
      context: context,
      builder: (context) => Dialog.fullscreen(
        child: Scaffold(
          backgroundColor: ink,
          appBar: AppBar(
            title: const Text('Ảnh nhãn'),
            leading: IconButton(
              tooltip: 'Đóng ảnh',
              icon: const Icon(Icons.close),
              onPressed: () => Navigator.pop(context),
            ),
          ),
          body: SafeArea(
            child: InteractiveViewer(
              maxScale: 8,
              child: Center(
                child: Image.memory(
                  bytes,
                  fit: BoxFit.contain,
                  semanticLabel: 'Nhãn thiết bị gốc',
                  errorBuilder: (_, error, stack) => const Text(
                    'Không xem được ảnh',
                    style: TextStyle(color: Colors.white),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Nhãn thiết bị'),
      automaticallyImplyLeading: false,
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Hủy', style: TextStyle(color: Colors.white)),
        ),
      ],
    ),
    bottomNavigationBar: ActionBar(
      child: FilledButton.icon(
        onPressed: reading
            ? null
            : () => Navigator.pop(context, (
                brand: brand.text.trim(),
                model: model.text.trim(),
                serial: serial.text.trim(),
              )),
        icon: const Icon(Icons.check),
        label: const Text('Xác nhận thông tin'),
      ),
    ),
    body: SafeArea(
      child: SingleChildScrollView(
        controller: scroll,
        padding: const EdgeInsets.all(16),
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 520),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                DeskPanel(
                  title: 'Đọc thông tin',
                  icon: Icons.document_scanner_outlined,
                  children: [
                    if (reading) ...[
                      const LinearProgressIndicator(),
                      const SizedBox(height: 12),
                      const Text('Đang đọc ảnh trên thiết bị…'),
                      TextButton(
                        onPressed: () {
                          generation++;
                          cancelRead();
                          setState(() => reading = false);
                        },
                        child: const Text('Dừng đọc'),
                      ),
                    ] else ...[
                      FilledButton.icon(
                        onPressed: readPhoto,
                        icon: Icon(
                          kIsWeb
                              ? Icons.image_outlined
                              : Icons.photo_camera_outlined,
                        ),
                        label: Text(kIsWeb ? 'Đọc ảnh nhãn' : 'Chụp ảnh nhãn'),
                      ),
                      const SizedBox(height: 8),
                      OutlinedButton.icon(
                        onPressed: scan,
                        icon: const Icon(Icons.qr_code_scanner),
                        label: const Text('Quét mã vạch'),
                      ),
                    ],
                    const SizedBox(height: 12),
                    TextField(
                      controller: raw,
                      enabled: !reading,
                      maxLines: 2,
                      maxLength: 1024,
                      decoration: InputDecoration(
                        labelText: 'Nội dung nhãn',
                        suffixIcon: raw.text.isEmpty
                            ? null
                            : IconButton(
                                tooltip: 'Xóa nội dung nhãn',
                                onPressed: reading
                                    ? null
                                    : () => setState(() {
                                        raw.clear();
                                        clearCandidates();
                                      }),
                                icon: const Icon(Icons.clear, size: 20),
                              ),
                        hintText: 'Model: …; S/N: …',
                        counterText: '',
                      ),
                      onChanged: (_) => setState(clearCandidates),
                    ),
                    TextButton(
                      onPressed: reading ? null : suggest,
                      child: const Text('Tách mã từ nhãn'),
                    ),
                    if (labelPhoto == null)
                      const Text(
                        'Ảnh nhãn chỉ được đọc trên thiết bị.',
                        style: TextStyle(color: muted, fontSize: 13),
                      )
                    else
                      OutlinedButton.icon(
                        onPressed: inspectPhoto,
                        icon: Image.memory(
                          labelPhoto!,
                          width: 64,
                          height: 38,
                          fit: BoxFit.contain,
                          excludeFromSemantics: true,
                          cacheWidth: 192,
                          errorBuilder: (_, error, stack) =>
                              const Icon(Icons.broken_image_outlined),
                        ),
                        label: const Text('Phóng to nhãn'),
                      ),
                  ],
                ),
                const SizedBox(height: 12),
                DeskPanel(
                  title: 'Đối chiếu với nhãn',
                  icon: Icons.fact_check_outlined,
                  children: [
                    if (message != null)
                      Notice(
                        message!,
                        success: message!.startsWith('Đối chiếu'),
                      )
                    else
                      const Text(
                        'Nhập tay nếu thiếu mã. Không dùng mã linh kiện hoặc mã quy định làm serial.',
                        style: TextStyle(color: muted, height: 1.4),
                      ),
                    const SizedBox(height: 14),
                    review(brand, 'Hãng', choices?.brands),
                    const SizedBox(height: 14),
                    review(model, 'Model', choices?.models),
                    for (final item
                        in deviceCatalog
                                ?.match(model.text, brand.text)
                                .take(5) ??
                            <CatalogItem>[])
                      TextButton(
                        onPressed: reading
                            ? null
                            : () => setState(() {
                                brand.text = item.brand;
                                model.text = item.model;
                              }),
                        child: Text('Danh mục · ${item.brand} ${item.model}'),
                      ),
                    const SizedBox(height: 14),
                    review(serial, 'Serial', choices?.serials),
                    if (choices?.parts.isNotEmpty == true)
                      Padding(
                        padding: const EdgeInsets.only(top: 12),
                        child: Text(
                          'Mã linh kiện (tham khảo) · ${choices!.parts.join(", ")}',
                          style: const TextStyle(color: muted),
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}
