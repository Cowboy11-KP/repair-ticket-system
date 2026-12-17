import 'dart:convert';
import 'dart:io';

import 'package:repairdesk_mobile/desk_api.dart';

Future<void> main(List<String> args) async {
  final api = DeskApi(Uri.parse(args.first), allowLocal: true);
  Future<({int id, String code})> submit() => api.create(
    name: 'Khách thử',
    phone: '0900000000',
    device: 'Laptop',
    issue: 'Mất nguồn',
    // Synthetic 2x2 JPEG used only by the isolated database test.
    photo: args.length > 1
        ? 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wAARCAACAAIDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD8qqKKKAP/2Q=='
        : null,
  );
  Future<void> unauthorized() async {
    try {
      await submit();
      throw StateError('Expected 401');
    } on ApiError catch (e) {
      if (e.status != 401) rethrow;
    }
  }

  await unauthorized();
  await api.login('demo', 'fixture');
  if (args.length > 1) {
    try {
      await submit();
      throw StateError('Expected simulated lost response');
    } on ApiError catch (e) {
      if (e.status != 503) rethrow;
    }
  }
  final result = await submit();
  if (args.length > 1) {
    final customers = await api.customers('Khách thử');
    if (!customers.any((c) => c['customer_phone'] == '0900000000')) {
      throw StateError('Customer missing');
    }
    final id = await api.resolveTicket(
      '${args.first}/track?code=${result.code}',
    );
    final label = await api.resolveTicket('${args.first}/tickets/$id');
    final ticket = await api.detail(label);
    if (id != result.id || ticket['code'] != result.code) {
      throw StateError('Ticket mismatch');
    }
  }
  await api.logout();
  await unauthorized();
  stdout.writeln(jsonEncode({'id': result.id, 'code': result.code}));
}
