import 'package:flutter_test/flutter_test.dart';
import 'package:repairdesk_mobile/voice.dart';

void main() {
  test('Voice preserves existing description and rejects overflow', () {
    expect(appendVoice('Loa rè', ' pin yếu '), 'Loa rè\npin yếu');
    expect(appendVoice('', '  '), isNull);
    expect(appendVoice('', 'a' * 2000), hasLength(2000));
    expect(appendVoice('a' * 1999, 'b'), isNull);
  });
}
