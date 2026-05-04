import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'src/app_scope.dart';
import 'src/auth_controller.dart';
import 'src/pages.dart';
import 'src/supabase_config.dart';
import 'src/theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await Supabase.initialize(
    url: resolveSupabaseUrl(),
    anonKey: resolveSupabaseAnonKey(),
  );

  final authController = AuthController();
  await authController.initialize();

  runApp(KhadamatyApp(authController: authController));
}

class KhadamatyApp extends StatelessWidget {
  const KhadamatyApp({super.key, required this.authController});

  final AuthController authController;

  @override
  Widget build(BuildContext context) {
    return AppScope(
      controller: authController,
      child: MaterialApp(
        debugShowCheckedModeBanner: false,
        title: 'خدماتي',
        theme: buildKhadamatyTheme(),
        locale: const Locale('ar'),
        supportedLocales: const [Locale('ar'), Locale('en')],
        localizationsDelegates: const [
          GlobalMaterialLocalizations.delegate,
          GlobalWidgetsLocalizations.delegate,
          GlobalCupertinoLocalizations.delegate,
        ],
        home: const AppGateway(),
      ),
    );
  }
}

class AppGateway extends StatelessWidget {
  const AppGateway({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = AppScope.of(context);

    return AnimatedBuilder(
      animation: auth,
      builder: (context, _) {
        if (auth.isLoading) {
          return const SplashPage();
        }

        final profile = auth.profile;
        if (profile == null) {
          return const RoleSelectionPage();
        }

        switch (profile.role) {
          case 'customer':
            return const CustomerShell();
          case 'provider':
            final status =
                auth.providerProfile?.verificationStatus ?? 'pending';
            if (status == 'approved') {
              return const ProviderShell();
            }
            if (status == 'rejected') {
              return const RejectedPage();
            }
            return const PendingApprovalPage();
          default:
            return const UnsupportedRolePage();
        }
      },
    );
  }
}
