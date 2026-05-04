Map<String, dynamic> _asMap(dynamic value) {
  if (value is Map<String, dynamic>) {
    return value;
  }
  if (value is Map) {
    return value.map((key, val) => MapEntry(key.toString(), val));
  }
  return <String, dynamic>{};
}

dynamic _firstValue(Map<String, dynamic> json, List<String> keys) {
  for (final key in keys) {
    if (json.containsKey(key)) {
      return json[key];
    }
  }
  return null;
}

String? _stringOrNull(dynamic value) {
  if (value == null) {
    return null;
  }
  final text = value.toString().trim();
  return text.isEmpty ? null : text;
}

double? _doubleOrNull(dynamic value) {
  if (value == null) {
    return null;
  }
  if (value is num) {
    return value.toDouble();
  }
  return double.tryParse(value.toString());
}

int? _intOrNull(dynamic value) {
  if (value == null) {
    return null;
  }
  if (value is int) {
    return value;
  }
  if (value is num) {
    return value.toInt();
  }
  return int.tryParse(value.toString());
}

DateTime? _dateOrNull(dynamic value) {
  final text = _stringOrNull(value);
  if (text == null) {
    return null;
  }
  return DateTime.tryParse(text);
}

bool _boolValue(dynamic value, {bool fallback = false}) {
  if (value == null) {
    return fallback;
  }
  if (value is bool) {
    return value;
  }
  final text = value.toString().toLowerCase().trim();
  if (text == 'true') {
    return true;
  }
  if (text == 'false') {
    return false;
  }
  return fallback;
}

Profile? profileFromJsonNullable(dynamic value) {
  final json = _asMap(value);
  if (json.isEmpty || json['id'] == null) {
    return null;
  }
  return Profile.fromJson(json);
}

class Profile {
  const Profile({
    required this.id,
    required this.fullName,
    required this.email,
    required this.phone,
    required this.role,
    required this.avatarUrl,
    required this.isActive,
    required this.createdAt,
  });

  final String id;
  final String fullName;
  final String email;
  final String? phone;
  final String role;
  final String? avatarUrl;
  final bool isActive;
  final DateTime? createdAt;

  factory Profile.fromJson(Map<String, dynamic> json) {
    return Profile(
      id: json['id'].toString(),
      fullName:
          _stringOrNull(_firstValue(json, ['fullName', 'full_name'])) ?? '',
      email: _stringOrNull(json['email']) ?? '',
      phone: _stringOrNull(json['phone']),
      role: _stringOrNull(json['role']) ?? 'customer',
      avatarUrl: _stringOrNull(_firstValue(json, ['avatarUrl', 'avatar_url'])),
      isActive: _boolValue(
        _firstValue(json, ['isActive', 'is_active']),
        fallback: true,
      ),
      createdAt: _dateOrNull(_firstValue(json, ['createdAt', 'created_at'])),
    );
  }
}

class CustomerProfile {
  const CustomerProfile({
    required this.id,
    required this.userId,
    required this.address,
    required this.createdAt,
  });

  final String id;
  final String userId;
  final String? address;
  final DateTime? createdAt;

  factory CustomerProfile.fromJson(Map<String, dynamic> json) {
    return CustomerProfile(
      id: json['id'].toString(),
      userId: _firstValue(json, ['userId', 'user_id']).toString(),
      address: _stringOrNull(json['address']),
      createdAt: _dateOrNull(_firstValue(json, ['createdAt', 'created_at'])),
    );
  }
}

CustomerProfile? customerProfileFromJsonNullable(dynamic value) {
  final json = _asMap(value);
  if (json.isEmpty || json['id'] == null) {
    return null;
  }
  return CustomerProfile.fromJson(json);
}

class ProviderProfile {
  const ProviderProfile({
    required this.id,
    required this.userId,
    required this.profession,
    required this.bio,
    required this.phone,
    required this.address,
    required this.experienceYears,
    required this.verificationStatus,
    required this.ratingAvg,
    required this.createdAt,
  });

  final String id;
  final String userId;
  final String profession;
  final String? bio;
  final String? phone;
  final String? address;
  final int? experienceYears;
  final String verificationStatus;
  final double? ratingAvg;
  final DateTime? createdAt;

  factory ProviderProfile.fromJson(Map<String, dynamic> json) {
    return ProviderProfile(
      id: json['id'].toString(),
      userId: _firstValue(json, ['userId', 'user_id']).toString(),
      profession: _stringOrNull(json['profession']) ?? '',
      bio: _stringOrNull(json['bio']),
      phone: _stringOrNull(json['phone']),
      address: _stringOrNull(json['address']),
      experienceYears: _intOrNull(
        _firstValue(json, ['experienceYears', 'experience_years']),
      ),
      verificationStatus:
          _stringOrNull(
            _firstValue(json, ['verificationStatus', 'verification_status']),
          ) ??
          'pending',
      ratingAvg: _doubleOrNull(_firstValue(json, ['ratingAvg', 'rating_avg'])),
      createdAt: _dateOrNull(_firstValue(json, ['createdAt', 'created_at'])),
    );
  }
}

ProviderProfile? providerProfileFromJsonNullable(dynamic value) {
  final json = _asMap(value);
  if (json.isEmpty || json['id'] == null) {
    return null;
  }
  return ProviderProfile.fromJson(json);
}

class AuthSession {
  const AuthSession({
    required this.token,
    required this.profile,
    required this.customerProfile,
    required this.providerProfile,
  });

  final String? token;
  final Profile profile;
  final CustomerProfile? customerProfile;
  final ProviderProfile? providerProfile;

  factory AuthSession.fromJson(Map<String, dynamic> json) {
    return AuthSession(
      token: _stringOrNull(json['token']),
      profile: Profile.fromJson(_asMap(json['profile'])),
      customerProfile: customerProfileFromJsonNullable(json['customerProfile']),
      providerProfile: providerProfileFromJsonNullable(json['providerProfile']),
    );
  }
}

class ServiceSummary {
  const ServiceSummary({
    required this.id,
    required this.providerId,
    required this.title,
    required this.description,
    required this.price,
    required this.category,
    required this.isActive,
    required this.createdAt,
    required this.providerName,
    required this.providerRating,
  });

  final String id;
  final String providerId;
  final String title;
  final String? description;
  final String price;
  final String category;
  final bool isActive;
  final DateTime? createdAt;
  final String? providerName;
  final double? providerRating;

  factory ServiceSummary.fromJson(Map<String, dynamic> json) {
    final providerJson = _asMap(json['provider']);
    return ServiceSummary(
      id: json['id'].toString(),
      providerId: _firstValue(json, ['providerId', 'provider_id']).toString(),
      title: _stringOrNull(json['title']) ?? '',
      description: _stringOrNull(json['description']),
      price: _stringOrNull(json['price']) ?? '0',
      category: _stringOrNull(json['category']) ?? '',
      isActive: _boolValue(
        _firstValue(json, ['isActive', 'is_active']),
        fallback: true,
      ),
      createdAt: _dateOrNull(_firstValue(json, ['createdAt', 'created_at'])),
      providerName:
          _stringOrNull(_firstValue(json, ['providerName', 'provider_name'])) ??
          _stringOrNull(
            _firstValue(_asMap(providerJson['profile']), [
              'fullName',
              'full_name',
            ]),
          ),
      providerRating:
          _doubleOrNull(
            _firstValue(json, ['providerRating', 'provider_rating']),
          ) ??
          _doubleOrNull(_firstValue(providerJson, ['ratingAvg', 'rating_avg'])),
    );
  }
}

class ProviderContact {
  const ProviderContact({
    required this.id,
    required this.profession,
    required this.experienceYears,
    required this.ratingAvg,
    required this.fullName,
    required this.phone,
    required this.address,
  });

  final String id;
  final String profession;
  final int? experienceYears;
  final double? ratingAvg;
  final String fullName;
  final String? phone;
  final String? address;

  factory ProviderContact.fromJson(Map<String, dynamic> json) {
    return ProviderContact(
      id: json['id'].toString(),
      profession: _stringOrNull(json['profession']) ?? '',
      experienceYears: _intOrNull(
        _firstValue(json, ['experienceYears', 'experience_years']),
      ),
      ratingAvg: _doubleOrNull(_firstValue(json, ['ratingAvg', 'rating_avg'])),
      fullName:
          _stringOrNull(_firstValue(json, ['fullName', 'full_name'])) ?? '',
      phone: _stringOrNull(json['phone']),
      address: _stringOrNull(json['address']),
    );
  }
}

class ServiceDetail {
  const ServiceDetail({
    required this.id,
    required this.providerId,
    required this.title,
    required this.description,
    required this.price,
    required this.category,
    required this.isActive,
    required this.createdAt,
    required this.provider,
  });

  final String id;
  final String providerId;
  final String title;
  final String? description;
  final String price;
  final String category;
  final bool isActive;
  final DateTime? createdAt;
  final ProviderContact provider;

  factory ServiceDetail.fromJson(Map<String, dynamic> json) {
    return ServiceDetail(
      id: json['id'].toString(),
      providerId: _firstValue(json, ['providerId', 'provider_id']).toString(),
      title: _stringOrNull(json['title']) ?? '',
      description: _stringOrNull(json['description']),
      price: _stringOrNull(json['price']) ?? '0',
      category: _stringOrNull(json['category']) ?? '',
      isActive: _boolValue(
        _firstValue(json, ['isActive', 'is_active']),
        fallback: true,
      ),
      createdAt: _dateOrNull(_firstValue(json, ['createdAt', 'created_at'])),
      provider: ProviderContact.fromJson(_asMap(json['provider'])),
    );
  }
}

class OrderServiceInfo {
  const OrderServiceInfo({
    required this.id,
    required this.title,
    required this.category,
  });

  final String id;
  final String title;
  final String category;

  factory OrderServiceInfo.fromJson(Map<String, dynamic> json) {
    return OrderServiceInfo(
      id: json['id'].toString(),
      title: _stringOrNull(json['title']) ?? '',
      category: _stringOrNull(json['category']) ?? '',
    );
  }
}

class OrderItem {
  const OrderItem({
    required this.id,
    required this.customerId,
    required this.providerId,
    required this.serviceId,
    required this.status,
    required this.address,
    required this.notes,
    required this.totalPrice,
    required this.createdAt,
    required this.customer,
    required this.provider,
    required this.service,
  });

  final String id;
  final String customerId;
  final String providerId;
  final String serviceId;
  final String status;
  final String? address;
  final String? notes;
  final String? totalPrice;
  final DateTime? createdAt;
  final Profile? customer;
  final Profile? provider;
  final OrderServiceInfo service;

  factory OrderItem.fromJson(Map<String, dynamic> json) {
    return OrderItem(
      id: json['id'].toString(),
      customerId: _firstValue(json, ['customerId', 'customer_id']).toString(),
      providerId: _firstValue(json, ['providerId', 'provider_id']).toString(),
      serviceId: _firstValue(json, ['serviceId', 'service_id']).toString(),
      status: _stringOrNull(json['status']) ?? 'pending',
      address: _stringOrNull(json['address']),
      notes: _stringOrNull(json['notes']),
      totalPrice: _stringOrNull(
        _firstValue(json, ['totalPrice', 'total_price']),
      ),
      createdAt: _dateOrNull(_firstValue(json, ['createdAt', 'created_at'])),
      customer: profileFromJsonNullable(json['customer']),
      provider: profileFromJsonNullable(json['provider']),
      service: OrderServiceInfo.fromJson(_asMap(json['service'])),
    );
  }
}
