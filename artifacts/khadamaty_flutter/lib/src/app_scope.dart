import 'package:flutter/widgets.dart';

import 'auth_controller.dart';

class AppScope extends InheritedNotifier<AuthController> {
  const AppScope({
    super.key,
    required AuthController controller,
    required super.child,
  }) : super(notifier: controller);

  static AuthController of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<AppScope>();
    assert(scope != null, 'AppScope is missing in the widget tree.');
    return scope!.notifier!;
  }
}
