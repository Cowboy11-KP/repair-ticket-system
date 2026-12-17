import 'dart:convert';

import 'package:material_ui/material_ui.dart';

import 'voice_native.dart' if (dart.library.js_interop) 'voice_web.dart';

String? appendVoice(String current, String transcript) {
  if (transcript.trim().isEmpty) return null;
  final value = [
    if (current.trim().isNotEmpty) current,
    transcript.trim(),
  ].join('\n');
  return value.length <= 2000 ? value : null;
}

class VoiceDialog extends StatefulWidget {
  const VoiceDialog({super.key, required this.current});
  final String current;
  @override
  State<VoiceDialog> createState() => _VoiceDialogState();
}

class _VoiceDialogState extends State<VoiceDialog> {
  bool pending = false;
  String? error;

  @override
  void dispose() {
    if (pending) cancelVoice();
    super.dispose();
  }

  Future<void> listen() async {
    setState(() {
      pending = true;
      error = null;
    });
    String message;
    try {
      final result = jsonDecode(await startVoice());
      if (!mounted || ModalRoute.of(context)?.isCurrent != true) return;
      final text = result['text'];
      if (text is String && appendVoice(widget.current, text) != null) {
        pending = false;
        Navigator.pop(context, text);
        return;
      }
      message = switch (result['error']) {
        'denied' => 'Chưa có quyền dùng micro. Bạn có thể nhập tay.',
        'unsupported' => 'Thiếu hỗ trợ tiếng Việt trên thiết bị. Hãy nhập tay.',
        'timeout' => 'Đã hết 25 giây. Hãy thử lại hoặc nhập tay.',
        null => 'Mô tả quá dài. Hãy nói ngắn hơn.',
        _ => 'Chưa nhận được lời nói. Hãy thử lại hoặc nhập tay.',
      };
    } catch (_) {
      message = 'Không mở được micro. Hãy nhập tay.';
    }
    if (mounted) {
      setState(() {
        pending = false;
        error = message;
      });
    }
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    scrollable: true,
    icon: Icon(pending ? Icons.mic : Icons.mic_none),
    title: Text(pending ? 'Đang chờ lời nói' : 'Nói mô tả lỗi'),
    content: Text(
      error ??
          (pending
              ? 'Nói một câu tiếng Việt. Phiên tự dừng sau 25 giây.'
              : 'Chỉ nhận giọng nói trên thiết bị. Ứng dụng không lưu âm thanh. Bạn sẽ rà soát lời nói trước khi thêm vào mô tả.'),
    ),
    actions: [
      TextButton(
        onPressed: () {
          if (pending) cancelVoice();
          Navigator.pop(context);
        },
        child: const Text('Hủy'),
      ),
      FilledButton(
        onPressed: pending ? () => stopVoice() : listen,
        child: Text(pending ? 'Dừng' : 'Bắt đầu nói'),
      ),
    ],
  );
}
