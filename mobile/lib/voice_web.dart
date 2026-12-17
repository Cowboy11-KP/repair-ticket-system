import 'dart:js_interop';

@JS('startVoice')
external JSPromise<JSString> _start();
@JS('cancelVoice')
external void cancelVoice();
@JS('stopVoice')
external void stopVoice();

Future<String> startVoice() async => (await _start().toDart).toDart;
