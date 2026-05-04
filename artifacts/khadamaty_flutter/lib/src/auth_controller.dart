import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'api_client.dart';
import 'models.dart';

class AuthController extends ChangeNotifier {
  AuthController({ApiClient? apiClient}) : apiClient = apiClient ?? ApiClient();

  final ApiClient apiClient;
  RealtimeChannel? _providerChannel;
  String? _subscribedProviderId;

  bool isLoading = true;
  String? token;
  Profile? profile;
  CustomerProfile? customerProfile;
  ProviderProfile? providerProfile;

  Future<void> initialize() async {
    if (!apiClient.hasActiveSession) {
      isLoading = false;
      notifyListeners();
      return;
    }

    try {
      final session = await apiClient.getMe();
      _applySession(session);
    } catch (_) {
      _clearState();
    } finally {
      isLoading = false;
      notifyListeners();
    }
  }

  Future<void> signIn({required String email, required String password}) async {
    final session = await apiClient.signIn(email: email, password: password);
    _applySession(session);
    notifyListeners();
  }

  Future<void> signUp({
    required String email,
    required String password,
    required String fullName,
    String? phone,
    required String role,
    String? profession,
  }) async {
    final session = await apiClient.signUp(
      email: email,
      password: password,
      fullName: fullName,
      phone: phone,
      role: role,
      profession: profession,
    );

    _applySession(session);
    notifyListeners();
  }

  Future<void> updateProviderDetails({
    required String profession,
    required String phone,
    required String address,
    int? experienceYears,
    String? bio,
  }) async {
    final session = await apiClient.updateProviderDetails(
      profession: profession,
      phone: phone,
      address: address,
      experienceYears: experienceYears,
      bio: bio,
    );

    _applySession(session);
    notifyListeners();
  }

  Future<void> refresh() async {
    if (!apiClient.hasActiveSession) {
      return;
    }

    final session = await apiClient.getMe();
    _applySession(session);
    notifyListeners();
  }

  Future<void> signOut() async {
    await apiClient.signOut();
    _clearState();
    notifyListeners();
  }

  @override
  void dispose() {
    _unsubscribeFromProviderUpdates();
    super.dispose();
  }

  void _clearState() {
    _unsubscribeFromProviderUpdates();
    token = null;
    profile = null;
    customerProfile = null;
    providerProfile = null;
  }

  void _applySession(AuthSession session) {
    token = session.token ?? apiClient.currentAccessToken;
    profile = session.profile;
    customerProfile = session.customerProfile;
    providerProfile = session.providerProfile;
    _syncProviderRealtimeSubscription();
  }

  void _syncProviderRealtimeSubscription() {
    final providerId = providerProfile?.id;

    if (providerId == null) {
      _unsubscribeFromProviderUpdates();
      return;
    }

    if (_subscribedProviderId == providerId && _providerChannel != null) {
      return;
    }

    _unsubscribeFromProviderUpdates();

    _subscribedProviderId = providerId;
    _providerChannel = Supabase.instance.client
        .channel('provider-status:$providerId')
        .onPostgresChanges(
          event: PostgresChangeEvent.update,
          schema: 'public',
          table: 'providers',
          filter: PostgresChangeFilter(
            type: PostgresChangeFilterType.eq,
            column: 'id',
            value: providerId,
          ),
          callback: (_) {
            unawaited(refresh().catchError((_) {}));
          },
        )
        .subscribe();
  }

  void _unsubscribeFromProviderUpdates() {
    final channel = _providerChannel;
    _providerChannel = null;
    _subscribedProviderId = null;
    if (channel != null) {
      unawaited(Supabase.instance.client.removeChannel(channel));
    }
  }
}
