import 'dart:convert';
import 'dart:io';
import 'dart:math';

import 'package:http/http.dart' as http;

class ApiError implements Exception {
  final int status;
  ApiError(this.status);
}

class OpenTicket implements Exception {
  final String code;
  OpenTicket(this.code);
}

class DeskApi {
  final Uri origin;
  Cookie? _token;
  bool _browserSession = false;
  String? _pendingKey;
  void discardIntake() => _pendingKey = null;
  Never _reject(int status, String text) {
    if (status == 409) {
      final data = jsonDecode(text);
      if (data is Map &&
          data['duplicate'] is Map &&
          data['duplicate']['code'] is String) {
        discardIntake();
        throw OpenTicket(data['duplicate']['code']);
      }
    }
    throw ApiError(status);
  }

  bool get signedIn => _browserSession || _token != null;

  DeskApi(this.origin, {bool allowLocal = false}) {
    final local =
        allowLocal &&
        origin.scheme == 'http' &&
        ['127.0.0.1', '10.0.2.2'].contains(origin.host);
    if ((!local && origin.scheme != 'https') ||
        origin.host.isEmpty ||
        origin.userInfo.isNotEmpty ||
        origin.hasQuery ||
        origin.hasFragment ||
        !['', '/'].contains(origin.path)) {
      throw ArgumentError('Cần địa chỉ gốc HTTPS của RepairDesk');
    }
  }

  Future<dynamic> _request(
    String path,
    Map<String, String>? body, {
    String? key,
  }) async {
    if (const bool.fromEnvironment('dart.library.js_interop')) {
      // Browser owns the HttpOnly cookie. Never forward credentials to another origin.
      if (origin.origin != Uri.base.origin) throw StateError('Sai địa chỉ API');
      final client = http.Client();
      try {
        final uri = origin.resolve('/api/$path');
        final response =
            await (body == null
                    ? client.get(uri)
                    : client.post(
                        uri,
                        headers: {
                          'Content-Type': 'application/json',
                          'Idempotency-Key': ?key,
                        },
                        body: utf8.encode(jsonEncode(body)),
                      ))
                .timeout(const Duration(seconds: 15));
        if (response.statusCode == 401) _browserSession = false;
        if (response.statusCode != (path == 'tickets' ? 201 : 200)) {
          _reject(response.statusCode, utf8.decode(response.bodyBytes));
        }
        final data = jsonDecode(utf8.decode(response.bodyBytes));
        if (path == 'login') _browserSession = true;
        return data;
      } finally {
        client.close();
      }
    }
    final client = HttpClient();
    Future<dynamic> send() async {
      final request = await client.openUrl(
        body == null ? 'GET' : 'POST',
        origin.resolve('/api/$path'),
      );
      request.followRedirects = false;
      request.headers.contentType = ContentType.json;
      if (key != null) request.headers.set('Idempotency-Key', key);
      if (_token != null) request.cookies.add(Cookie('token', _token!.value));
      if (body != null) request.add(utf8.encode(jsonEncode(body)));
      final response = await request.close();
      final text = await utf8.decodeStream(response);
      if (response.statusCode == 401) _token = null;
      if (response.statusCode != (path == 'tickets' ? 201 : 200)) {
        _reject(response.statusCode, text);
      }
      final data = jsonDecode(text);
      if (path == 'login') {
        _token = response.cookies.singleWhere(
          (c) => c.name == 'token' && c.value.isNotEmpty,
        );
      }
      return data;
    }

    try {
      return await send().timeout(const Duration(seconds: 15));
    } finally {
      client.close(force: true);
    }
  }

  Future<void> login(String username, String password) async {
    discardIntake();
    _browserSession = false;
    _token = null;
    await _request('login', {'username': username, 'password': password});
  }

  Future<void> logout() async {
    discardIntake();
    try {
      await _request('logout', {});
    } finally {
      _browserSession = false;
      _token = null;
    }
  }

  Future<List<Map<String, dynamic>>> customers(String query) async {
    final rows = await _request('tickets/customers/search', {'q': query});
    return (rows as List).cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> detail(int id) async {
    final result = await _request('tickets/$id', null);
    return result['ticket'] as Map<String, dynamic>;
  }

  Future<int> resolveTicket(String value) async {
    final uri = Uri.tryParse(value.trim());
    if (uri == null) throw const FormatException();
    if (uri.hasScheme &&
        (uri.scheme != origin.scheme ||
            uri.host != origin.host ||
            uri.port != origin.port ||
            uri.userInfo.isNotEmpty)) {
      throw const FormatException();
    }
    final internal = RegExp(r'^/tickets/([1-9][0-9]{0,9})$')
        .firstMatch(uri.path);
    if (uri.hasScheme && internal != null) return int.parse(internal[1]!);
    final code = uri.hasScheme && uri.path == '/track'
        ? uri.queryParameters['code'] ?? ''
        : value.trim().toUpperCase();
    if (!RegExp(r'^RT-[A-HJ-NP-Z2-9]{8}$').hasMatch(code)) {
      throw const FormatException();
    }
    final result = await _request('tickets?q=$code', null);
    final row = (result['items'] as List).firstWhere(
      (item) => item['code'] == code,
      orElse: () => throw ApiError(404),
    );
    return row['id'] as int;
  }

  Future<({int id, String code})> create({
    required String name,
    required String phone,
    required String device,
    required String issue,
    String? model,
    String? brand,
    String? serial,
    String? photo,
  }) async {
    final random = Random.secure();
    _pendingKey ??= base64Url.encode(
      List.generate(24, (_) => random.nextInt(256)),
    );
    try {
      final data = await _request('tickets', {
        'customer_name': name,
        'customer_phone': phone,
        'device_type': device,
        'issue_description': issue,
        if (model != null && model.isNotEmpty) 'model': model,
        if (brand != null && brand.isNotEmpty) 'brand': brand,
        if (serial != null && serial.isNotEmpty) 'serial_no': serial,
        'photo': ?photo,
      }, key: _pendingKey);
      final result = (id: data['id'] as int, code: data['code'] as String);
      discardIntake();
      return result;
    } on ApiError catch (e) {
      if (e.status == 400 || e.status == 401) discardIntake();
      rethrow;
    }
  }
}
