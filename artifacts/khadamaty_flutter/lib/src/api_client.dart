import 'dart:async';

import 'package:supabase_flutter/supabase_flutter.dart';

import 'models.dart';

class ApiException implements Exception {
  const ApiException(this.message);

  final String message;

  @override
  String toString() => message;
}

class ApiClient {
  ApiClient({SupabaseClient? client})
    : _client = client ?? Supabase.instance.client;

  final SupabaseClient _client;

  bool get hasActiveSession => _client.auth.currentSession != null;

  String? get currentAccessToken => _client.auth.currentSession?.accessToken;

  String _errorMessage(Object error) {
    if (error is AuthException) {
      return error.message;
    }
    if (error is PostgrestException) {
      return error.message;
    }
    if (error is StorageException) {
      return error.message;
    }
    return error.toString();
  }

  bool _isMissingRpcError(Object error, String functionName) {
    if (error is! PostgrestException) {
      return false;
    }

    final message = error.message.toLowerCase();
    return error.code == 'PGRST202' ||
        (message.contains(functionName.toLowerCase()) &&
            message.contains('schema cache'));
  }

  Map<String, dynamic> _mapRow(dynamic row) {
    if (row is Map<String, dynamic>) {
      return row;
    }
    if (row is Map) {
      return row.map((key, value) => MapEntry(key.toString(), value));
    }
    return <String, dynamic>{};
  }

  List<Map<String, dynamic>> _mapRows(dynamic data) {
    final rows = data as List? ?? const [];
    return rows.map(_mapRow).toList();
  }

  List<String> _normalizeOptions(Iterable<String?> values) {
    final result = <String>[];
    final seen = <String>{};

    for (final value in values) {
      final normalized = value?.trim() ?? '';
      if (normalized.isEmpty) {
        continue;
      }
      if (normalized.toLowerCase() == 'general') {
        continue;
      }
      if (seen.add(normalized)) {
        result.add(normalized);
      }
    }

    result.sort();
    return result;
  }

  Future<Profile> _fetchProfile(String userId) async {
    final row = await _client.from('profiles').select().eq('id', userId).single();
    return Profile.fromJson(_mapRow(row));
  }

  Future<CustomerProfile?> _fetchCustomerProfile(String userId) async {
    final row = await _client
        .from('customers')
        .select()
        .eq('user_id', userId)
        .maybeSingle();

    if (row == null) {
      return null;
    }

    return CustomerProfile.fromJson(_mapRow(row));
  }

  Future<ProviderProfile?> _fetchProviderProfile(String userId) async {
    final row = await _client
        .from('providers')
        .select()
        .eq('user_id', userId)
        .maybeSingle();

    if (row == null) {
      return null;
    }

    return ProviderProfile.fromJson(_mapRow(row));
  }

  Future<Map<String, ProviderProfile>> _fetchProvidersByIds(
    List<String> providerIds,
  ) async {
    if (providerIds.isEmpty) {
      return <String, ProviderProfile>{};
    }

    final rows = await _client.from('providers').select().inFilter('id', providerIds);
    final map = <String, ProviderProfile>{};

    for (final row in _mapRows(rows)) {
      final provider = ProviderProfile.fromJson(row);
      map[provider.id] = provider;
    }

    return map;
  }

  Future<Map<String, Map<String, dynamic>>> _fetchServiceRowsByIds(
    List<String> serviceIds,
  ) async {
    if (serviceIds.isEmpty) {
      return <String, Map<String, dynamic>>{};
    }

    final rows = await _client.from('services').select().inFilter('id', serviceIds);
    final map = <String, Map<String, dynamic>>{};

    for (final row in _mapRows(rows)) {
      final id = row['id']?.toString();
      if (id != null && id.isNotEmpty) {
        map[id] = row;
      }
    }

    return map;
  }

  Future<Map<String, Profile>> _fetchProfilesByIds(List<String> profileIds) async {
    if (profileIds.isEmpty) {
      return <String, Profile>{};
    }

    final rows = await _client.from('profiles').select().inFilter('id', profileIds);
    final map = <String, Profile>{};

    for (final row in _mapRows(rows)) {
      final profile = Profile.fromJson(row);
      map[profile.id] = profile;
    }

    return map;
  }

  Future<List<String>> _getProfessionOptionsFallback() async {
    final results = await Future.wait<dynamic>([
      _client
          .from('providers')
          .select('profession')
          .timeout(const Duration(seconds: 4)),
      _client
          .from('services')
          .select('category')
          .timeout(const Duration(seconds: 4)),
    ]);

    final providerRows = _mapRows(results[0]);
    final serviceRows = _mapRows(results[1]);

    return _normalizeOptions([
      ...providerRows.map((row) => row['profession']?.toString()),
      ...serviceRows.map((row) => row['category']?.toString()),
    ]);
  }

  Future<List<String>> _getManagedProfessionOptions() async {
    final rows = _mapRows(
      await _client
          .from('professions')
          .select('name')
          .eq('is_active', true)
          .order('name')
          .timeout(const Duration(seconds: 2)),
    );

    return _normalizeOptions(rows.map((row) => row['name']?.toString()));
  }

  Map<String, dynamic> _profileJson({
    required String id,
    required String fullName,
    required String role,
    String email = '',
    String? phone,
  }) {
    return <String, dynamic>{
      'id': id,
      'full_name': fullName,
      'email': email,
      'phone': phone,
      'role': role,
      'is_active': true,
    };
  }

  Future<List<ServiceSummary>> _getPublicServicesFallback({
    String? category,
  }) async {
    var query = _client.from('services').select().eq('is_active', true);

    if (category != null && category.isNotEmpty) {
      query = query.eq('category', category);
    }

    final rows = _mapRows(await query.order('created_at', ascending: false));
    final providers = await _fetchProvidersByIds(
      rows
          .map((row) => row['provider_id']?.toString())
          .whereType<String>()
          .toSet()
          .toList(),
    );
    final profiles = await _fetchProfilesByIds(
      providers.values.map((provider) => provider.userId).toSet().toList(),
    );

    return rows
        .where((row) {
          final provider = providers[row['provider_id']?.toString()];
          return provider != null && provider.verificationStatus == 'approved';
        })
        .map((row) {
          final provider = providers[row['provider_id']?.toString()];
          final profile = provider == null ? null : profiles[provider.userId];
          return ServiceSummary.fromJson({
            ...row,
            if (provider != null)
              'provider': {
                'id': provider.id,
                'user_id': provider.userId,
                'profession': provider.profession,
                'phone': provider.phone,
                'address': provider.address,
                'verification_status': provider.verificationStatus,
                'rating_avg': provider.ratingAvg,
                if (profile != null)
                  'profile': {
                    'id': profile.id,
                    'full_name': profile.fullName,
                  },
              },
          });
        })
        .toList();
  }

  Future<ServiceDetail> _getServiceFallback(String serviceId) async {
    final row = await _client
        .from('services')
        .select()
        .eq('id', serviceId)
        .eq('is_active', true)
        .maybeSingle();

    if (row == null) {
      throw const ApiException('Service not found.');
    }

    final serviceRow = _mapRow(row);
    final providerId = serviceRow['provider_id']?.toString();
    if (providerId == null || providerId.isEmpty) {
      throw const ApiException('Service provider is missing.');
    }

    final providers = await _fetchProvidersByIds([providerId]);
    final provider = providers[providerId];
    if (provider == null || provider.verificationStatus != 'approved') {
      throw const ApiException('Service not found.');
    }
    final profiles = await _fetchProfilesByIds([provider.userId]);
    final profile = profiles[provider.userId];

    return ServiceDetail.fromJson({
      ...serviceRow,
      'provider': {
        'id': provider.id,
        'profession': provider.profession,
        'experience_years': provider.experienceYears,
        'rating_avg': provider.ratingAvg,
        'full_name': profile?.fullName ?? 'مزود خدمة',
        'phone': provider.phone,
        'address': provider.address,
      },
    });
  }

  Future<List<OrderItem>> _getOrdersFallback({
    String? customerId,
    String? providerId,
  }) async {
    var query = _client.from('orders').select();

    if (customerId != null && customerId.isNotEmpty) {
      query = query.eq('customer_id', customerId);
    }

    if (providerId != null && providerId.isNotEmpty) {
      query = query.eq('provider_id', providerId);
    }

    final rows = _mapRows(await query.order('created_at', ascending: false));
    final serviceMap = await _fetchServiceRowsByIds(
      rows
          .map((row) => row['service_id']?.toString())
          .whereType<String>()
          .toSet()
          .toList(),
    );
    final providerMap = await _fetchProvidersByIds(
      rows
          .map((row) => row['provider_id']?.toString())
          .whereType<String>()
          .toSet()
          .toList(),
    );

    Profile? ownCustomerProfile;
    Profile? ownProviderProfile;

    final currentUser = _client.auth.currentUser;
    if (currentUser != null) {
      try {
        final profile = await _fetchProfile(currentUser.id);
        if (customerId != null && customerId.isNotEmpty) {
          ownCustomerProfile = profile;
        }
        if (providerId != null && providerId.isNotEmpty) {
          ownProviderProfile = profile;
        }
      } catch (_) {
        // Ignore and fall back to placeholders when public relation data is hidden by RLS.
      }
    }

    return rows.map((row) {
      final serviceId = row['service_id']?.toString() ?? '';
      final serviceRow = serviceMap[serviceId];
      final providerRow = providerMap[row['provider_id']?.toString()];

      return OrderItem.fromJson({
        ...row,
        'customer': ownCustomerProfile == null
            ? _profileJson(
                id: row['customer_id']?.toString() ?? '',
                fullName: 'عميل',
                role: 'customer',
              )
            : _profileJson(
                id: ownCustomerProfile.id,
                fullName: ownCustomerProfile.fullName,
                email: ownCustomerProfile.email,
                phone: ownCustomerProfile.phone,
                role: ownCustomerProfile.role,
              ),
        'provider': ownProviderProfile != null
            ? _profileJson(
                id: ownProviderProfile.id,
                fullName: ownProviderProfile.fullName,
                email: ownProviderProfile.email,
                phone: ownProviderProfile.phone,
                role: ownProviderProfile.role,
              )
            : _profileJson(
                id: providerRow?.userId ?? row['provider_id']?.toString() ?? '',
                fullName: 'مزود خدمة',
                phone: providerRow?.phone,
                role: 'provider',
              ),
        'service': {
          'id': serviceId,
          'title': serviceRow?['title'] ?? 'خدمة',
          'category': serviceRow?['category'] ?? '',
        },
      });
    }).toList();
  }

  Future<AuthSession> _buildAuthSession(Session? session) async {
    final user = session?.user ?? _client.auth.currentUser;
    if (user == null) {
      throw const ApiException('No authenticated user was found.');
    }

    final profile = await _fetchProfile(user.id);
    final customerProfile = await _fetchCustomerProfile(user.id);
    final providerProfile = await _fetchProviderProfile(user.id);

    return AuthSession(
      token: session?.accessToken ?? _client.auth.currentSession?.accessToken,
      profile: profile,
      customerProfile: customerProfile,
      providerProfile: providerProfile,
    );
  }

  Future<AuthSession> signIn({
    required String email,
    required String password,
  }) async {
    try {
      final response = await _client.auth.signInWithPassword(
        email: email,
        password: password,
      );
      return _buildAuthSession(response.session);
    } catch (error) {
      throw ApiException(_errorMessage(error));
    }
  }

  Future<AuthSession> signUp({
    required String email,
    required String password,
    required String fullName,
    String? phone,
    required String role,
    String? profession,
  }) async {
    try {
      final response = await _client.auth.signUp(
        email: email,
        password: password,
        data: <String, dynamic>{
          'full_name': fullName,
          'role': role,
          if (phone != null && phone.isNotEmpty) 'phone': phone,
          if (profession != null && profession.isNotEmpty)
            'profession': profession,
        },
      );

      if (response.session == null) {
        throw const ApiException(
          'Signup succeeded, but no session was returned. Disable email confirmation or confirm the account before signing in.',
        );
      }

      return _buildAuthSession(response.session);
    } catch (error) {
      if (error is ApiException) {
        rethrow;
      }
      throw ApiException(_errorMessage(error));
    }
  }

  Future<void> signOut() async {
    try {
      await _client.auth.signOut();
    } catch (error) {
      throw ApiException(_errorMessage(error));
    }
  }

  Future<AuthSession> getMe() async {
    try {
      return _buildAuthSession(_client.auth.currentSession);
    } catch (error) {
      if (error is ApiException) {
        rethrow;
      }
      throw ApiException(_errorMessage(error));
    }
  }

  Future<List<String>> getProfessionOptions() async {
    Future<List<String>> safeLoad(Future<List<String>> Function() loader) async {
      try {
        return await loader();
      } catch (_) {
        return const <String>[];
      }
    }

    final managedFuture = safeLoad(_getManagedProfessionOptions);
    final fallbackFuture = safeLoad(_getProfessionOptionsFallback);

    final managed = await managedFuture;
    if (managed.isNotEmpty) {
      return managed;
    }

    return fallbackFuture;
  }

  Future<List<ServiceSummary>> getPublicServices({String? category}) async {
    try {
      final data = category == null || category.isEmpty
          ? await _client.rpc('list_public_services')
          : await _client.rpc(
              'list_public_services',
              params: {'p_category': category},
            );

      return _mapRows(data).map((row) => ServiceSummary.fromJson(row)).toList();
    } catch (error) {
      if (_isMissingRpcError(error, 'list_public_services')) {
        return _getPublicServicesFallback(category: category);
      }
      throw ApiException(_errorMessage(error));
    }
  }

  Future<ServiceDetail> getService(String serviceId) async {
    try {
      final data = await _client.rpc(
        'get_service_detail',
        params: {'p_service_id': serviceId},
      );

      final rows = _mapRows(data);
      if (rows.isEmpty) {
        throw const ApiException('Service not found.');
      }

      final row = rows.first;
      return ServiceDetail.fromJson({
        ...row,
        'provider': {
          'id': row['provider_profile_id'],
          'profession': row['provider_profession'],
          'experience_years': row['provider_experience_years'],
          'rating_avg': row['provider_rating'],
          'full_name': row['provider_name'],
          'phone': row['provider_phone'],
          'address': row['provider_address'],
        },
      });
    } catch (error) {
      if (_isMissingRpcError(error, 'get_service_detail')) {
        return _getServiceFallback(serviceId);
      }
      if (error is ApiException) {
        rethrow;
      }
      throw ApiException(_errorMessage(error));
    }
  }

  Future<List<ServiceSummary>> getServices({
    String? providerId,
    bool? isActive,
  }) async {
    try {
      var query = _client.from('services').select();

      if (providerId != null && providerId.isNotEmpty) {
        query = query.eq('provider_id', providerId);
      }

      if (isActive != null) {
        query = query.eq('is_active', isActive);
      }

      final rows = _mapRows(await query.order('created_at', ascending: false));
      final providers = await _fetchProvidersByIds(
        rows
            .map((row) => row['provider_id']?.toString())
            .whereType<String>()
            .toSet()
            .toList(),
      );
      final profiles = await _fetchProfilesByIds(
        providers.values.map((provider) => provider.userId).toSet().toList(),
      );

      return rows.map((row) {
        final provider = providers[row['provider_id']?.toString()];
        final profile = provider == null ? null : profiles[provider.userId];

        return ServiceSummary.fromJson({
          ...row,
          'provider': {
            if (provider != null) ...{
              'id': provider.id,
              'user_id': provider.userId,
              'profession': provider.profession,
              'phone': provider.phone,
              'address': provider.address,
              'verification_status': provider.verificationStatus,
              'rating_avg': provider.ratingAvg,
            },
            if (profile != null)
              'profile': {
                'id': profile.id,
                'full_name': profile.fullName,
                'email': profile.email,
                'phone': profile.phone,
                'role': profile.role,
                'avatar_url': profile.avatarUrl,
                'is_active': profile.isActive,
                'created_at': profile.createdAt?.toIso8601String(),
              },
          },
        });
      }).toList();
    } catch (error) {
      throw ApiException(_errorMessage(error));
    }
  }

  Future<List<OrderItem>> getOrders({
    String? customerId,
    String? providerId,
  }) async {
    try {
      final data = await _client.rpc(
        'list_scoped_orders',
        params: {'p_customer_id': customerId, 'p_provider_id': providerId},
      );

      return _mapRows(data).map((row) {
        return OrderItem.fromJson({
          ...row,
          'customer': {
            'id': row['customer_profile_id'],
            'full_name': row['customer_full_name'],
            'phone': row['customer_phone'],
            'email': '',
            'role': 'customer',
            'is_active': true,
          },
          'provider': {
            'id': row['provider_profile_id'],
            'full_name': row['provider_full_name'],
            'phone': row['provider_phone'],
            'email': '',
            'role': 'provider',
            'is_active': true,
          },
          'service': {
            'id': row['service_id'],
            'title': row['service_title'],
            'category': row['service_category'],
          },
        });
      }).toList();
    } catch (error) {
      if (_isMissingRpcError(error, 'list_scoped_orders')) {
        return _getOrdersFallback(
          customerId: customerId,
          providerId: providerId,
        );
      }
      throw ApiException(_errorMessage(error));
    }
  }

  Future<void> createOrder({
    required String customerId,
    required String providerId,
    required String serviceId,
    String? address,
    String? notes,
    String? totalPrice,
  }) async {
    try {
      await _client.from('orders').insert({
        'customer_id': customerId,
        'provider_id': providerId,
        'service_id': serviceId,
        'address': address,
        'notes': notes,
        'total_price': totalPrice == null ? null : num.tryParse(totalPrice),
      });
    } catch (error) {
      throw ApiException(_errorMessage(error));
    }
  }

  Future<void> updateOrderStatus({
    required String orderId,
    required String status,
  }) async {
    try {
      await _client.from('orders').update({'status': status}).eq('id', orderId);
    } catch (error) {
      throw ApiException(_errorMessage(error));
    }
  }

  Future<void> createService({
    required String providerId,
    required String title,
    required String price,
    required String category,
    String? description,
  }) async {
    try {
      await _client.from('services').insert({
        'provider_id': providerId,
        'title': title,
        'price': num.tryParse(price),
        'category': category,
        'description': description,
      });
    } catch (error) {
      throw ApiException(_errorMessage(error));
    }
  }

  Future<void> toggleServiceActive({
    required String serviceId,
    required bool isActive,
  }) async {
    try {
      await _client
          .from('services')
          .update({'is_active': isActive})
          .eq('id', serviceId);
    } catch (error) {
      throw ApiException(_errorMessage(error));
    }
  }

  Future<AuthSession> updateProviderDetails({
    required String profession,
    required String phone,
    required String address,
    int? experienceYears,
    String? bio,
  }) async {
    final user = _client.auth.currentUser;
    if (user == null) {
      throw const ApiException('No authenticated user was found.');
    }

    final providerProfile = await _fetchProviderProfile(user.id);
    if (providerProfile == null) {
      throw const ApiException('Provider profile was not found.');
    }

    try {
      await _client.from('profiles').update({'phone': phone}).eq('id', user.id);

      await _client.from('providers').update({
        'profession': profession,
        'phone': phone,
        'address': address,
        'experience_years': experienceYears,
        'bio': bio == null || bio.trim().isEmpty ? null : bio.trim(),
      }).eq('id', providerProfile.id);

      return getMe();
    } catch (error) {
      throw ApiException(_errorMessage(error));
    }
  }
}
