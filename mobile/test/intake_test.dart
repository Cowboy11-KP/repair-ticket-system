import 'dart:async';

import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:repairdesk_mobile/desk_api.dart';
import 'package:repairdesk_mobile/main.dart';
import 'package:repairdesk_mobile/device_label.dart';
import 'package:repairdesk_mobile/catalog.dart';

class FakeDesk extends DeskApi {
  FakeDesk() : super(Uri.https('example.invalid'));
  @override
  bool signedIn = false;
  int calls = 0;
  final pending = Completer<({int id, String code})>();
  @override
  Future<void> login(String username, String password) async {
    signedIn = true;
  }

  @override
  Future<({int id, String code})> create({
    required String name,
    required String phone,
    required String device,
    required String issue,
    String? model,
    String? brand,
    String? serial,
    String? photo,
  }) {
    calls++;
    return pending.future;
  }
}

void main() {
  test('multiple fields on one line retain delimiters and leading zeroes',(){
    final ids=parseLabel('Manufacturer: Demo Model No.: X-7 S / N：00OI-18 P/N: X7-FAN');
    expect(ids.brands,{'Demo'});
    expect(ids.models,{'X-7'});
    expect(ids.serials,{'00OI-18'});
    expect(ids.parts,{'X7-FAN'});
  });
  test('missing and unrelated identifiers do not become device serials',(){
    final ids=parseLabel('Model: SN: FCC ID: A72 | Regulatory Model: Z9; Battery Model: BX; IMEI: 123456789');
    expect(ids.models,isEmpty);
    expect(ids.serials,isEmpty);
    expect(parseLabel('SN: 0001 SN: 0002').serials,{'0001','0002'});
    expect(parseLabel('Serial No.: 007; Serial Number: 007').serials,{'007'});
  });
  test('catalog leaves ambiguous aliases to staff and respects manufacturer',(){
    final catalog=ModelCatalog('[{"brand":"Demo","model":"X 7","aliases":["AX"]},{"brand":"Sample","model":"Y","aliases":["AX"]}]');
    expect(catalog.match('ax','').length,2);
    expect(catalog.match('AX','demo').single.model,'X 7');
    expect(catalog.match('X  7','Sample'),isEmpty);
    expect(catalog.match('X',''),isEmpty);
  });
  test('brand, parts and regulatory identifiers do not become serials',(){
    final ids=parseLabel('Brand: Demo; P/N: 004; Regulatory model: ZZ; SN: ?; FCC ID: WQ');
    expect(ids.brands,{'Demo'});
    expect(ids.parts,{'004'});
    expect(ids.models,isEmpty);
    expect(ids.serials,isEmpty);
  });
  test('label only extracts explicit model and serial',(){
    final ids=parseLabel('MODEL: Demo Z-7; S/N: 00-ABC; P/N: 787; FCC ID: 234');
    expect(ids.models,{'Demo Z-7'});
    expect(ids.serials,{'00-ABC'});
  });
  test('ambiguous and unlabelled barcodes are not guessed',(){
    expect(parseLabel('SN: A1; Serial: B2').serials.length,2);
    for(final raw in ['123456','P/N: ABC','Regulatory Model: ABC','Model: ???','']){
      expect(parseLabel(raw).serials,isEmpty);
      expect(parseLabel(raw).models,isEmpty);
    }
  });
  test('QR accepts internal labels and blocks other origins', () async {
    final api = DeskApi(Uri.https('example.invalid'));
    expect(await api.resolveTicket('https://example.invalid/tickets/42'), 42);
    await expectLater(
      api.resolveTicket('https://other.invalid/tickets/42'),
      throwsFormatException,
    );
    await expectLater(
      api.resolveTicket('https://example.invalid/users/42'),
      throwsFormatException,
    );
  });
  test('reject insecure production origins', () {
    expect(() => DeskApi(Uri.parse('http://10.0.2.2')), throwsArgumentError);
    expect(
      () => DeskApi(Uri.parse('https://example.invalid/api')),
      throwsArgumentError,
    );
  });
  testWidgets('login clears password and double tap sends once', (
    tester,
  ) async {
    final api = FakeDesk();
    await tester.pumpWidget(MaterialApp(home: IntakePage(api: api)));
    Future<void> fill(List<String> values) async {
      for (var i = 0; i < values.length; i++) {
        await tester.enterText(find.byType(TextField).at(i), values[i]);
      }
    }

    await fill(['demo', 'secret']);
    await tester.tap(find.text('Đăng nhập'));
    await tester.pumpAndSettle();
    expect(find.text('secret'), findsNothing);
    await fill(['Khách', '0900000000', 'Laptop', 'Mất nguồn']);
    final button = find.text('Tạo phiếu');
    await tester.ensureVisible(button);
    await tester.tap(button);
    await tester.tap(button);
    expect(api.calls, 1);
    api.pending.complete((id: 42, code: 'RT-12345678'));
    await tester.pumpAndSettle();
    expect(find.textContaining('RT-12345678'), findsOneWidget);
    expect(find.text('0900000000'), findsNothing);
  });
  testWidgets('timeout blocks retry until web check', (tester) async {
    final api = FakeDesk()..signedIn = true;
    await tester.pumpWidget(MaterialApp(home: IntakePage(api: api)));
    final values = ['Khách', '0900000000', 'Laptop', 'Mất nguồn'];
    for (var i = 0; i < values.length; i++) {
      await tester.enterText(find.byType(TextField).at(i), values[i]);
    }
    final button = find.text('Tạo phiếu');
    await tester.ensureVisible(button);
    await tester.tap(button);
    api.pending.completeError(TimeoutException('fixture'));
    await tester.pumpAndSettle();
    expect(button, findsNothing);
    expect(api.calls, 1);
    expect(find.textContaining('Đã kiểm tra web'), findsOneWidget);
  });
}
