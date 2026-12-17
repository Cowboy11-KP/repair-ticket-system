import 'package:material_ui/material_ui.dart';

import 'desk_style.dart';

enum IssueGroup {
  power('Nguồn và pin'),
  display('Hiển thị'),
  heat('Nhiệt độ'),
  input('Bàn phím và cảm ứng'),
  network('Kết nối'),
  sound('Âm thanh');

  const IssueGroup(this.label);
  final String label;
}

typedef Evidence = ({IssueGroup group, String excerpt});
typedef IssueDraft = ({String description, List<Evidence> evidence});

// Restrict this provider to local processing. Only original excerpts are shown.
abstract interface class IssueProvider {
  Future<IssueDraft> review(String source);
}

class LocalIssueProvider implements IssueProvider {
  const LocalIssueProvider();
  static final _rules = <IssueGroup, RegExp>{
    IssueGroup.power: RegExp(
      r'^(không (lên nguồn|sạc được|nhận sạc)|sạc không vào|pin (tụt nhanh|nhanh hết)|sập nguồn)',
    ),
    IssueGroup.display: RegExp(
      r'^(không lên hình|màn hình (đen|sọc|nhấp nháy|bị sọc|không sáng))',
    ),
    IssueGroup.heat: RegExp(r'^(nóng máy|quá nóng|nóng bất thường|nóng nhanh)'),
    IssueGroup.input: RegExp(
      r'^(liệt (phím|cảm ứng)|bàn phím không (nhận|hoạt động)|cảm ứng không nhạy)',
    ),
    IssueGroup.network: RegExp(
      r'^(mất (wifi|wi-fi|kết nối mạng)|không (bắt được|kết nối được) (wifi|wi-fi))',
    ),
    IssueGroup.sound: RegExp(r'^(mất tiếng|loa (rè|bị rè|không có tiếng))'),
  };

  @override
  Future<IssueDraft> review(String source) async {
    final matches = <Evidence>[];
    for (final part in source.split(RegExp(r'[;\r\n,.!?]+'))) {
      final excerpt = part.trim();
      final phrase = excerpt
          .toLowerCase()
          .replaceAll(RegExp(r'\s+'), ' ')
          .replaceFirst(
            RegExp(r'^(?:máy |laptop |điện thoại |pc )?(?:bị |thỉnh thoảng )?'),
            '',
          );
      for (final entry in _rules.entries) {
        final match = entry.value.firstMatch(phrase);
        if (match == null) continue;
        final rest = phrase.substring(match.end);
        if (rest.isNotEmpty &&
            !RegExp(r'^ (khi|sau|từ|lúc|khoảng|liên tục|thường xuyên)( |$)')
                .hasMatch(rest)) {
          continue;
        }
        matches.add((group: entry.key, excerpt: excerpt));
        break;
      }
    }
    return (description: formatDescription(source), evidence: matches);
  }
}

String formatDescription(String source) => source
    .trim()
    .replaceAll(RegExp(r'[ \t]+'), ' ')
    .replaceAll(RegExp(r' *; *'), ';\n')
    .replaceAll(RegExp(r'\n+'), '\n');

// Reject output that adds facts, changes order, or cites text absent from the input.
bool validDraft(String source, IssueDraft draft) =>
    draft.description.isNotEmpty &&
    draft.description.length <= 2000 &&
    draft.description == formatDescription(source) &&
    draft.evidence.every(
      (e) => e.excerpt.isNotEmpty && source.contains(e.excerpt),
    );

class IssueReview extends StatefulWidget {
  final String source;
  final String original;
  final IssueProvider provider;
  const IssueReview({
    super.key,
    required this.source,
    required this.original,
    this.provider = const LocalIssueProvider(),
  });
  @override
  State<IssueReview> createState() => _IssueReviewState();
}

class _IssueReviewState extends State<IssueReview> {
  late final controller = TextEditingController(text: widget.source);
  List<Evidence> evidence = [];
  bool loading = true;
  bool failed = false;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    try {
      final draft = await widget.provider
          .review(widget.source)
          .timeout(const Duration(seconds: 3));
      if (!mounted) return;
      if (!validDraft(widget.source, draft)) {
        throw const FormatException();
      }
      controller.text = draft.description;
      evidence = draft.evidence;
    } catch (_) {
      failed = true;
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Rà soát mô tả'),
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
        onPressed:
            loading ||
                controller.text.trim().isEmpty ||
                controller.text.length > 2000
            ? null
            : () => Navigator.pop(context, controller.text.trim()),
        icon: const Icon(Icons.check),
        label: const Text('Dùng mô tả này'),
      ),
    ),
    body: SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 520),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                DeskPanel(
                  title: 'Nội dung gốc',
                  icon: Icons.notes,
                  children: [
                    Text(widget.original, style: const TextStyle(height: 1.5)),
                    TextButton.icon(
                      onPressed: loading
                          ? null
                          : () => setState(
                              () => controller.text = widget.original,
                            ),
                      icon: const Icon(Icons.undo),
                      label: const Text('Khôi phục bản gốc'),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                DeskPanel(
                  title: 'Nhóm triệu chứng',
                  icon: Icons.checklist,
                  children: [
                    if (loading)
                      const LinearProgressIndicator()
                    else if (failed)
                      const Notice(
                        'Chưa thể rà soát. Bạn vẫn có thể sửa mô tả bên dưới.',
                      )
                    else if (evidence.isEmpty)
                      const Text(
                        'Chưa nhận ra nhóm triệu chứng. Giữ nguyên lời khách hoặc sửa bên dưới.',
                      )
                    else ...[
                      for (final item in evidence.take(8))
                        Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                item.group.label,
                                style: const TextStyle(
                                  color: actionColor,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                              Text(item.excerpt),
                            ],
                          ),
                        ),
                      const Text(
                        'Gợi ý theo lời khách, chưa phải kết luận kỹ thuật.',
                        style: TextStyle(color: muted),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 12),
                DeskPanel(
                  title: 'Nội dung trên phiếu',
                  icon: Icons.edit_outlined,
                  children: [
                    TextField(
                      controller: controller,
                      enabled: !loading,
                      minLines: 3,
                      maxLines: 6,
                      maxLength: 2000,
                      onChanged: (_) => setState(() {}),
                      decoration: const InputDecoration(
                        labelText: 'Mô tả đã chỉnh',
                      ),
                    ),
                    const Text(
                      'Chỉ phần này được gửi khi tạo phiếu.',
                      style: TextStyle(color: muted),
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
