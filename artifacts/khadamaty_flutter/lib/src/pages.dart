import 'dart:async';

import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'app_scope.dart';
import 'models.dart';
import 'theme.dart';

String _formatDate(DateTime? date) {
  if (date == null) {
    return '—';
  }

  final local = date.toLocal();
  final month = local.month.toString().padLeft(2, '0');
  final day = local.day.toString().padLeft(2, '0');
  return '${local.year}/$month/$day';
}

String _statusLabel(String status) {
  switch (status) {
    case 'pending':
      return 'قيد الانتظار';
    case 'approved':
      return 'مقبول';
    case 'rejected':
      return 'مرفوض';
    case 'accepted':
      return 'قيد التنفيذ';
    case 'completed':
      return 'مكتمل';
    case 'cancelled':
      return 'ملغي';
    case 'active':
      return 'نشط';
    case 'inactive':
      return 'متوقف';
    default:
      return status;
  }
}

Color _statusColor(String status) {
  switch (status) {
    case 'pending':
      return AppPalette.warning;
    case 'approved':
    case 'accepted':
    case 'completed':
    case 'active':
      return AppPalette.success;
    case 'rejected':
    case 'cancelled':
    case 'inactive':
      return AppPalette.danger;
    default:
      return AppPalette.primary;
  }
}

bool _isUnsetProfession(String? profession) {
  if (profession == null) {
    return true;
  }

  final normalized = profession.trim().toLowerCase();
  return normalized.isEmpty || normalized == 'general';
}

void _showMessage(
  BuildContext context,
  String message, {
  bool isError = false,
}) {
  ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(
      backgroundColor: isError ? AppPalette.danger : AppPalette.primaryDark,
      content: Text(message, textAlign: TextAlign.right),
    ),
  );
}

class SplashPage extends StatelessWidget {
  const SplashPage({super.key});

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            CircularProgressIndicator(),
            SizedBox(height: 16),
            Text('جاري تهيئة خدماتي...'),
          ],
        ),
      ),
    );
  }
}

class UnsupportedRolePage extends StatelessWidget {
  const UnsupportedRolePage({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = AppScope.of(context);

    return Scaffold(
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.admin_panel_settings_outlined, size: 72),
              const SizedBox(height: 16),
              const Text(
                'تطبيق Flutter هذا مخصص للعميل والمزوّد فقط.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 10),
              const Text(
                'لوحة التحكم الإدارية بقيت على الويب كما طلبت.',
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 24),
              ElevatedButton(
                onPressed: () => auth.signOut(),
                child: const Text('تسجيل الخروج'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class RoleSelectionPage extends StatelessWidget {
  const RoleSelectionPage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color(0xFFE8F4F1), AppPalette.background],
          ),
        ),
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Spacer(),
                const CircleAvatar(
                  radius: 44,
                  backgroundColor: AppPalette.primary,
                  child: Icon(
                    Icons.handyman_rounded,
                    color: Colors.white,
                    size: 40,
                  ),
                ),
                const SizedBox(height: 24),
                Text(
                  'خدماتي',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.headlineMedium,
                ),
                const SizedBox(height: 12),
                const Text(
                  'منصة تربط العملاء بمزودي الخدمات المنزلية عبر تطبيق Flutter.',
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 32),
                _RoleCard(
                  icon: Icons.person_outline,
                  title: 'متابعة كعميل',
                  subtitle: 'ابحث عن الخدمات واطلب المزوّد المناسب.',
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => const LoginPage(role: 'customer'),
                      ),
                    );
                  },
                ),
                const SizedBox(height: 16),
                _RoleCard(
                  icon: Icons.build_outlined,
                  title: 'متابعة كمزوّد خدمة',
                  subtitle: 'أضف خدماتك واستقبل الطلبات بعد اعتماد الحساب.',
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => const LoginPage(role: 'provider'),
                      ),
                    );
                  },
                ),
                const Spacer(),
                const Text(
                  'لوحة التحكم الإدارية بقيت كواجهة ويب مستقلة.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: AppPalette.mutedText),
                ),
                const SizedBox(height: 12),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class LoginPage extends StatefulWidget {
  const LoginPage({super.key, required this.role});

  final String role;

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _submitting = false;
  bool _hidePassword = true;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final auth = AppScope.of(context);
    final email = _emailController.text.trim();
    final password = _passwordController.text.trim();

    if (email.isEmpty || password.isEmpty) {
      _showMessage(
        context,
        'يرجى إدخال البريد الإلكتروني وكلمة المرور.',
        isError: true,
      );
      return;
    }

    setState(() => _submitting = true);
    try {
      await auth.signIn(email: email, password: password);
      if (!mounted) {
        return;
      }
      Navigator.of(context).popUntil((route) => route.isFirst);
    } catch (error) {
      if (!mounted) {
        return;
      }
      _showMessage(context, error.toString(), isError: true);
    } finally {
      if (mounted) {
        setState(() => _submitting = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final isProvider = widget.role == 'provider';

    return Scaffold(
      appBar: AppBar(title: const Text('تسجيل الدخول')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SizedBox(height: 16),
              Icon(
                isProvider
                    ? Icons.build_circle_outlined
                    : Icons.person_search_outlined,
                size: 64,
                color: AppPalette.primary,
              ),
              const SizedBox(height: 16),
              Text(
                isProvider ? 'دخول مزوّد الخدمة' : 'دخول العميل',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 8),
              const Text(
                'استخدم نفس الخادم الحالي للتطبيق المحمول الجديد المبني بـ Flutter.',
                textAlign: TextAlign.center,
                style: TextStyle(color: AppPalette.mutedText),
              ),
              const SizedBox(height: 28),
              TextField(
                controller: _emailController,
                keyboardType: TextInputType.emailAddress,
                textInputAction: TextInputAction.next,
                decoration: const InputDecoration(
                  labelText: 'البريد الإلكتروني',
                  prefixIcon: Icon(Icons.mail_outline),
                ),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: _passwordController,
                obscureText: _hidePassword,
                onSubmitted: (_) => _submit(),
                decoration: InputDecoration(
                  labelText: 'كلمة المرور',
                  prefixIcon: const Icon(Icons.lock_outline),
                  suffixIcon: IconButton(
                    onPressed: () =>
                        setState(() => _hidePassword = !_hidePassword),
                    icon: Icon(
                      _hidePassword
                          ? Icons.visibility_off_outlined
                          : Icons.visibility_outlined,
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 24),
              ElevatedButton(
                onPressed: _submitting ? null : _submit,
                child: _submitting
                    ? const SizedBox(
                        width: 22,
                        height: 22,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : const Text('تسجيل الدخول'),
              ),
              const SizedBox(height: 12),
              OutlinedButton(
                onPressed: _submitting
                    ? null
                    : () {
                        Navigator.of(context).push(
                          MaterialPageRoute<void>(
                            builder: (_) => RegisterPage(role: widget.role),
                          ),
                        );
                      },
                child: const Text('إنشاء حساب جديد'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class RegisterPage extends StatefulWidget {
  const RegisterPage({super.key, required this.role});

  final String role;

  @override
  State<RegisterPage> createState() => _RegisterPageState();
}

class _RegisterPageState extends State<RegisterPage> {
  final _fullNameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _submitting = false;
  bool _hidePassword = true;

  bool get _isProvider => widget.role == 'provider';

  @override
  void dispose() {
    _fullNameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final auth = AppScope.of(context);
    final fullName = _fullNameController.text.trim();
    final email = _emailController.text.trim();
    final phone = _phoneController.text.trim();
    final password = _passwordController.text.trim();

    if (fullName.isEmpty || email.isEmpty || password.isEmpty) {
      _showMessage(context, 'يرجى تعبئة جميع الحقول المطلوبة.', isError: true);
      return;
    }

    if (!_isProvider && phone.isEmpty) {
      _showMessage(context, 'يرجى تعبئة جميع الحقول المطلوبة.', isError: true);
      return;
    }

    setState(() => _submitting = true);
    try {
      await auth.signUp(
        email: email,
        password: password,
        fullName: fullName,
        phone: _isProvider ? null : phone,
        role: widget.role,
      );
      if (!mounted) {
        return;
      }
      Navigator.of(context).popUntil((route) => route.isFirst);
    } catch (error) {
      if (!mounted) {
        return;
      }
      _showMessage(context, error.toString(), isError: true);
    } finally {
      if (mounted) {
        setState(() => _submitting = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('إنشاء حساب')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                _isProvider ? 'تسجيل مزوّد خدمة' : 'تسجيل عميل',
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 24),
              TextField(
                controller: _fullNameController,
                textInputAction: TextInputAction.next,
                decoration: const InputDecoration(
                  labelText: 'الاسم الكامل',
                  prefixIcon: Icon(Icons.person_outline),
                ),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: _emailController,
                keyboardType: TextInputType.emailAddress,
                textInputAction: TextInputAction.next,
                decoration: const InputDecoration(
                  labelText: 'البريد الإلكتروني',
                  prefixIcon: Icon(Icons.mail_outline),
                ),
              ),
              if (_isProvider) ...[
                const SizedBox(height: 16),
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: const Color(0xFFE8F4F1),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: const Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Icon(Icons.info_outline, color: AppPalette.primary),
                      SizedBox(width: 12),
                      Expanded(
                        child: Text(
                          'بعد إنشاء الحساب ستكمل المهنة والخبرة ورقم الجوال والعنوان من صفحة خدماتي.',
                          style: TextStyle(height: 1.6),
                        ),
                      ),
                    ],
                  ),
                ),
              ] else ...[
                const SizedBox(height: 16),
                TextField(
                  controller: _phoneController,
                  keyboardType: TextInputType.phone,
                  textInputAction: TextInputAction.next,
                  decoration: const InputDecoration(
                    labelText: 'رقم الهاتف',
                    prefixIcon: Icon(Icons.phone_outlined),
                  ),
                ),
              ],
              const SizedBox(height: 16),
              TextField(
                controller: _passwordController,
                obscureText: _hidePassword,
                decoration: InputDecoration(
                  labelText: 'كلمة المرور',
                  prefixIcon: const Icon(Icons.lock_outline),
                  suffixIcon: IconButton(
                    onPressed: () =>
                        setState(() => _hidePassword = !_hidePassword),
                    icon: Icon(
                      _hidePassword
                          ? Icons.visibility_off_outlined
                          : Icons.visibility_outlined,
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 24),
              ElevatedButton(
                onPressed: _submitting ? null : _submit,
                child: _submitting
                    ? const SizedBox(
                        width: 22,
                        height: 22,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : const Text('إنشاء الحساب'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class PendingApprovalPage extends StatefulWidget {
  const PendingApprovalPage({super.key});

  @override
  State<PendingApprovalPage> createState() => _PendingApprovalPageState();
}

class _PendingApprovalPageState extends State<PendingApprovalPage> {
  @override
  Widget build(BuildContext context) {
    final auth = AppScope.of(context);

    return Scaffold(
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(
                Icons.hourglass_top_rounded,
                size: 72,
                color: AppPalette.warning,
              ),
              const SizedBox(height: 18),
              Text(
                'الحساب بانتظار المراجعة',
                style: Theme.of(context).textTheme.titleLarge,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 10),
              const Text(
                'تم إنشاء الحساب بنجاح. سيظهر لك التطبيق الكامل للمزوّد بمجرد اعتماد الحالة من لوحة التحكم.',
                textAlign: TextAlign.center,
                style: TextStyle(color: AppPalette.mutedText),
              ),
              const SizedBox(height: 12),
              const Text(
                'يتم تحديث هذه الصفحة تلقائيًا عند اعتماد الحساب عبر Supabase Realtime.',
                textAlign: TextAlign.center,
                style: TextStyle(color: AppPalette.mutedText),
              ),
              const SizedBox(height: 24),
              ElevatedButton(
                onPressed: () => auth.refresh(),
                child: const Text('تحديث الحالة'),
              ),
              const SizedBox(height: 12),
              OutlinedButton(
                onPressed: () => auth.signOut(),
                child: const Text('تسجيل الخروج'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class RejectedPage extends StatelessWidget {
  const RejectedPage({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = AppScope.of(context);

    return Scaffold(
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(
                Icons.cancel_outlined,
                size: 72,
                color: AppPalette.danger,
              ),
              const SizedBox(height: 18),
              Text(
                'تم رفض الحساب',
                style: Theme.of(context).textTheme.titleLarge,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 10),
              const Text(
                'يمكنك التواصل مع الإدارة من خلال لوحة التحكم أو إعادة التسجيل ببيانات صحيحة لاحقًا.',
                textAlign: TextAlign.center,
                style: TextStyle(color: AppPalette.mutedText),
              ),
              const SizedBox(height: 24),
              ElevatedButton(
                onPressed: () => auth.signOut(),
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppPalette.danger,
                ),
                child: const Text('تسجيل الخروج'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class CustomerShell extends StatefulWidget {
  const CustomerShell({super.key});

  @override
  State<CustomerShell> createState() => _CustomerShellState();
}

class _CustomerShellState extends State<CustomerShell> {
  int _index = 0;

  void _openService(String serviceId) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => ServiceDetailPage(serviceId: serviceId),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final pages = <Widget>[
      CustomerHomePage(onOpenService: _openService),
      ServicesPage(onOpenService: _openService),
      const CustomerOrdersPage(),
      const CustomerProfilePage(),
    ];

    const titles = ['الرئيسية', 'الخدمات', 'طلباتي', 'الحساب'];

    return Scaffold(
      appBar: AppBar(title: Text(titles[_index])),
      body: IndexedStack(index: _index, children: pages),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: (index) => setState(() => _index = index),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home),
            label: 'الرئيسية',
          ),
          NavigationDestination(
            icon: Icon(Icons.grid_view_outlined),
            selectedIcon: Icon(Icons.grid_view_rounded),
            label: 'الخدمات',
          ),
          NavigationDestination(
            icon: Icon(Icons.receipt_long_outlined),
            selectedIcon: Icon(Icons.receipt_long),
            label: 'طلباتي',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person),
            label: 'الحساب',
          ),
        ],
      ),
    );
  }
}

class ProviderShell extends StatefulWidget {
  const ProviderShell({super.key});

  @override
  State<ProviderShell> createState() => _ProviderShellState();
}

class _ProviderShellState extends State<ProviderShell> {
  int _index = 0;

  @override
  Widget build(BuildContext context) {
    const titles = ['لوحتي', 'خدماتي', 'الطلبات', 'الحساب'];

    const pages = <Widget>[
      ProviderDashboardPage(),
      MyServicesPage(),
      IncomingOrdersPage(),
      ProviderProfilePage(),
    ];

    return Scaffold(
      appBar: AppBar(title: Text(titles[_index])),
      body: KeyedSubtree(
        key: ValueKey(_index),
        child: pages[_index],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index,
        onDestinationSelected: (index) => setState(() => _index = index),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.dashboard_outlined),
            selectedIcon: Icon(Icons.dashboard),
            label: 'لوحتي',
          ),
          NavigationDestination(
            icon: Icon(Icons.handyman_outlined),
            selectedIcon: Icon(Icons.handyman),
            label: 'خدماتي',
          ),
          NavigationDestination(
            icon: Icon(Icons.move_to_inbox_outlined),
            selectedIcon: Icon(Icons.move_to_inbox),
            label: 'الطلبات',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person),
            label: 'الحساب',
          ),
        ],
      ),
    );
  }
}

class CustomerHomePage extends StatelessWidget {
  const CustomerHomePage({super.key, required this.onOpenService});

  final ValueChanged<String> onOpenService;

  @override
  Widget build(BuildContext context) {
    return ServiceBrowserPage(showGreeting: true, onOpenService: onOpenService);
  }
}

class ServicesPage extends StatelessWidget {
  const ServicesPage({super.key, required this.onOpenService});

  final ValueChanged<String> onOpenService;

  @override
  Widget build(BuildContext context) {
    return ServiceBrowserPage(
      showGreeting: false,
      onOpenService: onOpenService,
    );
  }
}

class ServiceBrowserPage extends StatefulWidget {
  const ServiceBrowserPage({
    super.key,
    required this.showGreeting,
    required this.onOpenService,
  });

  final bool showGreeting;
  final ValueChanged<String> onOpenService;

  @override
  State<ServiceBrowserPage> createState() => _ServiceBrowserPageState();
}

class _ServiceBrowserPageState extends State<ServiceBrowserPage> {
  final _searchController = TextEditingController();
  final _searchNotifier = ValueNotifier<String>('');
  bool _initialized = false;
  bool _loading = true;
  List<String> _categories = const [];
  String? _selectedCategory;
  List<ServiceSummary> _services = const [];

  @override
  void dispose() {
    _searchController.dispose();
    _searchNotifier.dispose();
    super.dispose();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_initialized) {
      return;
    }
    _initialized = true;
    _loadServices();
  }

  Future<void> _loadServices() async {
    setState(() => _loading = true);
    try {
      final auth = AppScope.of(context);
      final results = await Future.wait([
        auth.apiClient.getPublicServices(category: _selectedCategory),
        auth.apiClient.getProfessionOptions(),
      ]);
      final services = results[0] as List<ServiceSummary>;
      final categories = results[1] as List<String>;
      if (!mounted) {
        return;
      }
      setState(() {
        _services = services;
        _categories = categories;
        if (_selectedCategory != null && !_categories.contains(_selectedCategory)) {
          _selectedCategory = null;
        }
      });
    } catch (error) {
      if (mounted) {
        _showMessage(context, error.toString(), isError: true);
      }
    } finally {
      if (mounted) {
        setState(() => _loading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = AppScope.of(context);

    return ValueListenableBuilder<String>(
      valueListenable: _searchNotifier,
      builder: (context, search, _) {
        final normalizedSearch = search.trim();
        final filtered = normalizedSearch.isEmpty
            ? _services
            : _services
                  .where(
                    (service) =>
                        service.title.contains(normalizedSearch) ||
                        service.category.contains(normalizedSearch) ||
                        (service.providerName?.contains(normalizedSearch) ??
                            false),
                  )
                  .toList();

        return RefreshIndicator(
          onRefresh: _loadServices,
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 120),
            children: [
              if (widget.showGreeting) ...[
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'مرحبًا بك',
                          style: TextStyle(color: AppPalette.mutedText),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          auth.profile?.fullName ?? 'عميل',
                          style: Theme.of(context).textTheme.titleLarge,
                        ),
                        const SizedBox(height: 12),
                        const Text(
                          'اختر الخدمة المناسبة ثم اطلبها مباشرة من التطبيق المبني بـ Flutter.',
                          style: TextStyle(color: AppPalette.mutedText),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 16),
              ],
              TextField(
                controller: _searchController,
                onChanged: (value) => _searchNotifier.value = value,
                decoration: const InputDecoration(
                  hintText: 'ابحث عن خدمة أو فئة أو مزوّد',
                  prefixIcon: Icon(Icons.search),
                ),
              ),
              const SizedBox(height: 16),
              const _SectionTitle(title: 'الفئات'),
              const SizedBox(height: 12),
              Wrap(
                spacing: 10,
                runSpacing: 10,
                children: [
                  ChoiceChip(
                    label: const Text('الكل'),
                    selected: _selectedCategory == null,
                    onSelected: (_) {
                      setState(() => _selectedCategory = null);
                      _loadServices();
                    },
                  ),
                  for (final category in _categories)
                    ChoiceChip(
                      label: Text(category),
                      selected: _selectedCategory == category,
                      onSelected: (_) {
                        setState(
                          () => _selectedCategory =
                              _selectedCategory == category ? null : category,
                        );
                        _loadServices();
                      },
                    ),
                ],
              ),
              const SizedBox(height: 20),
              const _SectionTitle(title: 'الخدمات المتاحة'),
              const SizedBox(height: 12),
              if (_loading)
                const _LoadingColumn(itemCount: 4)
              else if (filtered.isEmpty)
                const _EmptyStateCard(
                  icon: Icons.search_off_outlined,
                  title: 'لا توجد خدمات مطابقة',
                  subtitle: 'جرّب تغيير الفئة أو مصطلح البحث.',
                )
              else
                for (final service in filtered) ...[
                  _ServiceCard(
                    service: service,
                    onTap: () => widget.onOpenService(service.id),
                  ),
                  const SizedBox(height: 12),
                ],
            ],
          ),
        );
      },
    );
  }
}

class ServiceDetailPage extends StatefulWidget {
  const ServiceDetailPage({super.key, required this.serviceId});

  final String serviceId;

  @override
  State<ServiceDetailPage> createState() => _ServiceDetailPageState();
}

class _ServiceDetailPageState extends State<ServiceDetailPage> {
  bool _initialized = false;
  bool _loading = true;
  bool _ordering = false;
  ServiceDetail? _service;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_initialized) {
      return;
    }
    _initialized = true;
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final auth = AppScope.of(context);
      final service = await auth.apiClient.getService(widget.serviceId);
      if (!mounted) {
        return;
      }
      setState(() => _service = service);
    } catch (error) {
      if (mounted) {
        _showMessage(context, error.toString(), isError: true);
      }
    } finally {
      if (mounted) {
        setState(() => _loading = false);
      }
    }
  }

  Future<void> _createOrder() async {
    final auth = AppScope.of(context);
    final service = _service;
    final customerProfile = auth.customerProfile;

    if (service == null || customerProfile == null) {
      _showMessage(context, 'تعذر تحديد بيانات الطلب الحالية.', isError: true);
      return;
    }

    setState(() => _ordering = true);
    try {
      await auth.apiClient.createOrder(
        customerId: customerProfile.id,
        providerId: service.providerId,
        serviceId: service.id,
        totalPrice: service.price,
      );
      if (!mounted) {
        return;
      }
      _showMessage(context, 'تم إرسال الطلب بنجاح.');
    } catch (error) {
      if (mounted) {
        _showMessage(context, error.toString(), isError: true);
      }
    } finally {
      if (mounted) {
        setState(() => _ordering = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = AppScope.of(context);

    return Scaffold(
      appBar: AppBar(title: const Text('تفاصيل الخدمة')),
      bottomNavigationBar: auth.profile?.role == 'customer'
          ? SafeArea(
              minimum: const EdgeInsets.fromLTRB(20, 8, 20, 20),
              child: ElevatedButton(
                onPressed: _ordering ? null : _createOrder,
                child: _ordering
                    ? const SizedBox(
                        width: 22,
                        height: 22,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : const Text('اطلب الخدمة'),
              ),
            )
          : null,
      body: SafeArea(
        child: _loading
            ? const Center(child: CircularProgressIndicator())
            : _service == null
            ? const Center(child: Text('تعذر تحميل بيانات الخدمة.'))
            : ListView(
                padding: const EdgeInsets.all(20),
                children: [
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _service!.title,
                            style: Theme.of(context).textTheme.titleLarge,
                          ),
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              _StatusPill(
                                label: _service!.category,
                                color: AppPalette.primary,
                              ),
                              const Spacer(),
                              Text(
                                '${_service!.price} ر.س',
                                style: const TextStyle(
                                  color: AppPalette.accent,
                                  fontSize: 22,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ],
                          ),
                          if ((_service!.description ?? '').isNotEmpty) ...[
                            const SizedBox(height: 18),
                            Text(
                              _service!.description!,
                              style: const TextStyle(height: 1.7),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const _SectionTitle(title: 'بيانات المزوّد'),
                          const SizedBox(height: 12),
                          ListTile(
                            contentPadding: EdgeInsets.zero,
                            leading: const CircleAvatar(
                              backgroundColor: Color(0xFFE8F4F1),
                              child: Icon(
                                Icons.person_outline,
                                color: AppPalette.primary,
                              ),
                            ),
                            title: Text(_service!.provider.fullName),
                            subtitle: Text(
                              _isUnsetProfession(_service!.provider.profession)
                                  ? 'لم يتم تحديد المهنة بعد'
                                  : _service!.provider.profession,
                            ),
                          ),
                          if (_service!.provider.phone != null)
                            Padding(
                              padding: const EdgeInsets.only(bottom: 8),
                              child: Text(
                                'الهاتف: ${_service!.provider.phone}',
                              ),
                            ),
                          if (_service!.provider.address != null)
                            Padding(
                              padding: const EdgeInsets.only(bottom: 8),
                              child: Text(
                                'العنوان: ${_service!.provider.address}',
                              ),
                            ),
                          if (_service!.provider.experienceYears != null)
                            Padding(
                              padding: const EdgeInsets.only(bottom: 8),
                              child: Text(
                                'الخبرة: ${_service!.provider.experienceYears} سنة',
                              ),
                            ),
                          if (_service!.provider.ratingAvg != null)
                            Text(
                              'التقييم: ${_service!.provider.ratingAvg!.toStringAsFixed(1)}',
                              style: const TextStyle(
                                color: AppPalette.mutedText,
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
      ),
    );
  }
}

class CustomerOrdersPage extends StatefulWidget {
  const CustomerOrdersPage({super.key});

  @override
  State<CustomerOrdersPage> createState() => _CustomerOrdersPageState();
}

class _CustomerOrdersPageState extends State<CustomerOrdersPage> {
  bool _initialized = false;
  bool _loading = true;
  List<OrderItem> _orders = const [];

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_initialized) {
      return;
    }
    _initialized = true;
    _loadOrders();
  }

  Future<void> _loadOrders() async {
    final auth = AppScope.of(context);
    final customerProfile = auth.customerProfile;

    if (customerProfile == null) {
      setState(() {
        _loading = false;
        _orders = const [];
      });
      return;
    }

    setState(() => _loading = true);
    try {
      final orders = await auth.apiClient.getOrders(
        customerId: customerProfile.id,
      );
      if (!mounted) {
        return;
      }
      setState(() => _orders = orders);
    } catch (error) {
      if (mounted) {
        _showMessage(context, error.toString(), isError: true);
      }
    } finally {
      if (mounted) {
        setState(() => _loading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      onRefresh: _loadOrders,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(20),
        children: [
          const _SectionTitle(title: 'سجل الطلبات'),
          const SizedBox(height: 12),
          if (_loading)
            const _LoadingColumn(itemCount: 4)
          else if (_orders.isEmpty)
            const _EmptyStateCard(
              icon: Icons.receipt_long_outlined,
              title: 'لا توجد طلبات بعد',
              subtitle: 'عند طلب أول خدمة ستظهر هنا مباشرة.',
            )
          else
            for (final order in _orders) ...[
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(18),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              order.service.title,
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                          _StatusPill(
                            label: _statusLabel(order.status),
                            color: _statusColor(order.status),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'الفئة: ${order.service.category}',
                        style: const TextStyle(color: AppPalette.mutedText),
                      ),
                      const SizedBox(height: 6),
                      if (order.provider != null)
                        Text(
                          'المزوّد: ${order.provider!.fullName}',
                          style: const TextStyle(color: AppPalette.mutedText),
                        ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Text(
                            order.totalPrice == null
                                ? '—'
                                : '${order.totalPrice} ر.س',
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              color: AppPalette.accent,
                            ),
                          ),
                          const Spacer(),
                          Text(
                            _formatDate(order.createdAt),
                            style: const TextStyle(color: AppPalette.mutedText),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
            ],
          const SizedBox(height: 120),
        ],
      ),
    );
  }
}

class CustomerProfilePage extends StatelessWidget {
  const CustomerProfilePage({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = AppScope.of(context);
    final profile = auth.profile;
    final customer = auth.customerProfile;

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              children: [
                const CircleAvatar(
                  radius: 36,
                  backgroundColor: Color(0xFFE8F4F1),
                  child: Icon(
                    Icons.person_outline,
                    size: 36,
                    color: AppPalette.primary,
                  ),
                ),
                const SizedBox(height: 16),
                Text(
                  profile?.fullName ?? 'عميل',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                const SizedBox(height: 6),
                Text(
                  profile?.email ?? '',
                  style: const TextStyle(color: AppPalette.mutedText),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        _InfoRow(label: 'الهاتف', value: profile?.phone ?? 'غير محدد'),
        const SizedBox(height: 12),
        _InfoRow(label: 'العنوان', value: customer?.address ?? 'غير محدد'),
        const SizedBox(height: 12),
        _InfoRow(
          label: 'تاريخ الإنشاء',
          value: _formatDate(profile?.createdAt),
        ),
        const SizedBox(height: 24),
        ElevatedButton(
          onPressed: () => auth.signOut(),
          style: ElevatedButton.styleFrom(backgroundColor: AppPalette.danger),
          child: const Text('تسجيل الخروج'),
        ),
      ],
    );
  }
}

class ProviderDashboardPage extends StatefulWidget {
  const ProviderDashboardPage({super.key});

  @override
  State<ProviderDashboardPage> createState() => _ProviderDashboardPageState();
}

class _ProviderDashboardPageState extends State<ProviderDashboardPage> {
  bool _initialized = false;
  bool _loading = true;
  int _totalOrders = 0;
  int _pendingOrders = 0;
  int _completedOrders = 0;
  int _totalServices = 0;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_initialized) {
      return;
    }
    _initialized = true;
    _loadStats();
  }

  Future<void> _loadStats() async {
    final auth = AppScope.of(context);
    final provider = auth.providerProfile;

    if (provider == null) {
      setState(() => _loading = false);
      return;
    }

    setState(() => _loading = true);
    try {
      final results = await Future.wait([
        auth.apiClient.getOrders(providerId: provider.id),
        auth.apiClient.getServices(providerId: provider.id),
      ]);

      final orders = results[0] as List<OrderItem>;
      final services = results[1] as List<ServiceSummary>;

      if (!mounted) {
        return;
      }

      setState(() {
        _totalOrders = orders.length;
        _pendingOrders = orders
            .where((item) => item.status == 'pending')
            .length;
        _completedOrders = orders
            .where((item) => item.status == 'completed')
            .length;
        _totalServices = services.where((item) => item.isActive).length;
      });
    } catch (error) {
      if (mounted) {
        _showMessage(context, error.toString(), isError: true);
      }
    } finally {
      if (mounted) {
        setState(() => _loading = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final provider = AppScope.of(context).providerProfile;
    final profile = AppScope.of(context).profile;

    return RefreshIndicator(
      onRefresh: _loadStats,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(20),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'مرحبًا ${profile?.fullName ?? ''}',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 6),
                  Text(
                    provider?.profession ?? '',
                    style: const TextStyle(color: AppPalette.mutedText),
                  ),
                  if (provider?.ratingAvg != null) ...[
                    const SizedBox(height: 10),
                    Text(
                      'التقييم: ${provider!.ratingAvg!.toStringAsFixed(1)}',
                      style: const TextStyle(
                        color: AppPalette.accent,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
          const SizedBox(height: 18),
          if (_loading)
            const _LoadingColumn(itemCount: 4)
          else
            Wrap(
              spacing: 12,
              runSpacing: 12,
              children: [
                _MetricCard(
                  label: 'إجمالي الطلبات',
                  value: _totalOrders.toString(),
                  icon: Icons.receipt_long_outlined,
                ),
                _MetricCard(
                  label: 'طلبات معلّقة',
                  value: _pendingOrders.toString(),
                  icon: Icons.schedule_outlined,
                ),
                _MetricCard(
                  label: 'طلبات مكتملة',
                  value: _completedOrders.toString(),
                  icon: Icons.task_alt_outlined,
                ),
                _MetricCard(
                  label: 'خدمات نشطة',
                  value: _totalServices.toString(),
                  icon: Icons.handyman_outlined,
                ),
              ],
            ),
        ],
      ),
    );
  }
}

class MyServicesPage extends StatefulWidget {
  const MyServicesPage({super.key});

  @override
  State<MyServicesPage> createState() => _MyServicesPageState();
}

class _MyServicesPageState extends State<MyServicesPage> {
  bool _initialized = false;
  bool _profileSeeded = false;
  bool _loading = true;
  bool _loadingProfessions = true;
  bool _savingProfile = false;
  String? _busyServiceId;
  List<ServiceSummary> _services = const [];
  List<String> _professionOptions = const [];
  final _phoneController = TextEditingController();
  final _addressController = TextEditingController();
  final _experienceController = TextEditingController();
  String _profession = '';

  @override
  void dispose() {
    _phoneController.dispose();
    _addressController.dispose();
    _experienceController.dispose();
    super.dispose();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_profileSeeded) {
      _profileSeeded = true;
      _seedProviderForm();
    }
    if (_initialized) {
      return;
    }
    _initialized = true;
    _loadProfessions();
    _loadServices();
  }

  void _seedProviderForm() {
    final auth = AppScope.of(context);
    final profile = auth.profile;
    final provider = auth.providerProfile;
    final providerPhone = provider?.phone?.trim();
    final profilePhone = profile?.phone?.trim();
    final profession = provider?.profession.trim() ?? '';

    _phoneController.text = (providerPhone?.isNotEmpty ?? false)
        ? providerPhone!
        : (profilePhone ?? '');
    _addressController.text = provider?.address?.trim() ?? '';
    _experienceController.text = provider?.experienceYears?.toString() ?? '';
    if (_professionOptions.contains(profession)) {
      _profession = profession;
    } else if (_professionOptions.isNotEmpty) {
      _profession = _professionOptions.first;
    } else {
      _profession = '';
    }
  }

  bool _hasCompleteProviderProfile() {
    final auth = AppScope.of(context);
    final profile = auth.profile;
    final provider = auth.providerProfile;
    final providerPhone = provider?.phone?.trim();
    final profilePhone = profile?.phone?.trim();
    final address = provider?.address?.trim();
    final hasPhone =
        (providerPhone != null && providerPhone.isNotEmpty) ||
        (profilePhone != null && profilePhone.isNotEmpty);

    return provider != null &&
        !_isUnsetProfession(provider.profession) &&
        hasPhone &&
        address != null &&
        address.isNotEmpty &&
        provider.experienceYears != null;
  }

  Future<void> _loadProfessions() async {
    try {
      final auth = AppScope.of(context);
      final providerProfession = auth.providerProfile?.profession.trim();
      final fetched = await auth.apiClient
          .getProfessionOptions()
          .timeout(const Duration(seconds: 5));
      final options = <String>[
        ...fetched,
        if (!_isUnsetProfession(providerProfession) &&
            !fetched.contains(providerProfession)) providerProfession!,
      ];

      if (!mounted) {
        return;
      }

      setState(() {
        _professionOptions = options;
        _loadingProfessions = false;
        _seedProviderForm();
      });
    } catch (error) {
      if (!mounted) {
        return;
      }
      final providerProfession =
          AppScope.of(context).providerProfile?.profession.trim();
      setState(() {
        _professionOptions =
            !_isUnsetProfession(providerProfession)
            ? <String>[providerProfession!]
            : const [];
        _loadingProfessions = false;
        _seedProviderForm();
      });
      _showMessage(context, error.toString(), isError: true);
    }
  }

  Future<void> _loadServices() async {
    final auth = AppScope.of(context);
    final provider = auth.providerProfile;

    if (provider == null) {
      setState(() => _loading = false);
      return;
    }

    setState(() => _loading = true);
    try {
      final services = await auth.apiClient.getServices(
        providerId: provider.id,
      );
      if (!mounted) {
        return;
      }
      setState(() => _services = services);
    } catch (error) {
      if (mounted) {
        _showMessage(context, error.toString(), isError: true);
      }
    } finally {
      if (mounted) {
        setState(() => _loading = false);
      }
    }
  }

  Future<void> _saveProviderDetails() async {
    final auth = AppScope.of(context);
    final phone = _phoneController.text.trim();
    final address = _addressController.text.trim();
    final experienceText = _experienceController.text.trim();
    final experienceYears = int.tryParse(experienceText);

    if (_profession.isEmpty ||
        phone.isEmpty ||
        address.isEmpty ||
        experienceText.isEmpty ||
        experienceYears == null ||
        experienceYears < 0) {
      _showMessage(
        context,
        'أدخل المهنة والخبرة ورقم الجوال والعنوان بشكل صحيح.',
        isError: true,
      );
      return;
    }

    setState(() => _savingProfile = true);
    try {
      await auth.updateProviderDetails(
        profession: _profession,
        phone: phone,
        address: address,
        experienceYears: experienceYears,
        bio: auth.providerProfile?.bio,
      );
      if (!mounted) {
        return;
      }
      setState(_seedProviderForm);
      _showMessage(context, 'تم حفظ بياناتك بنجاح.');
      await _loadServices();
    } catch (error) {
      if (mounted) {
        _showMessage(context, error.toString(), isError: true);
      }
    } finally {
      if (mounted) {
        setState(() => _savingProfile = false);
      }
    }
  }

  Future<void> _openAddService() async {
    final auth = AppScope.of(context);
    final provider = auth.providerProfile;
    if (provider == null) {
      _showMessage(context, 'تعذر العثور على حساب مزود الخدمة.', isError: true);
      return;
    }
    if (provider.verificationStatus != 'approved') {
      _showMessage(
        context,
        'لا يمكنك إضافة الخدمات قبل موافقة الإدارة على الحساب.',
        isError: true,
      );
      return;
    }
    if (!_hasCompleteProviderProfile()) {
      _showMessage(
        context,
        'أكمل المهنة والخبرة ورقم الجوال والعنوان أولًا.',
        isError: true,
      );
      return;
    }

    final created = await Navigator.of(context).push<bool>(
      MaterialPageRoute<bool>(builder: (_) => const AddServicePage()),
    );
    if (mounted) {
      if (created == true) {
        _showMessage(context, 'تمت إضافة الخدمة بنجاح.');
      }
      _loadServices();
    }
  }

  Future<void> _toggleService(ServiceSummary service) async {
    final auth = AppScope.of(context);
    setState(() => _busyServiceId = service.id);
    try {
      await auth.apiClient.toggleServiceActive(
        serviceId: service.id,
        isActive: !service.isActive,
      );
      if (mounted) {
        _showMessage(context, 'تم تحديث حالة الخدمة.');
        await _loadServices();
      }
    } catch (error) {
      if (mounted) {
        _showMessage(context, error.toString(), isError: true);
      }
    } finally {
      if (mounted) {
        setState(() => _busyServiceId = null);
      }
    }
  }

  Future<void> _openEditProviderDetails() async {
    final saved = await Navigator.of(context).push<bool>(
      MaterialPageRoute<bool>(
        builder: (_) => EditProviderDetailsPage(
          professionOptions: _professionOptions,
          initialProfession: _profession,
          initialPhone: _phoneController.text.trim(),
          initialAddress: _addressController.text.trim(),
          initialExperience: _experienceController.text.trim(),
        ),
      ),
    );

    if (saved == true && mounted) {
      await AppScope.of(context).refresh();
      _seedProviderForm();
      await _loadServices();
    }
  }

  Future<void> _refreshOverview() async {
    await AppScope.of(context).refresh();
    await _loadProfessions();
    await _loadServices();
  }

  Widget _buildOverview(BuildContext context) {
    final auth = AppScope.of(context);
    final provider = auth.providerProfile;
    final profile = auth.profile;
    final isProfileComplete = _hasCompleteProviderProfile();
    final status = provider?.verificationStatus ?? 'pending';
    final canEdit = !_loadingProfessions && !_savingProfile;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    profile?.fullName ?? 'مزوّد خدمة',
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'الحالة: ${_statusLabel(status)}',
                    style: TextStyle(
                      color: _statusColor(status),
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: 14),
                  Text(
                    'المهنة: ${_profession.isEmpty ? 'غير محددة' : _profession}',
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'الجوال: ${_phoneController.text.trim().isEmpty ? 'غير محدد' : _phoneController.text.trim()}',
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'العنوان: ${_addressController.text.trim().isEmpty ? 'غير محدد' : _addressController.text.trim()}',
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'الخبرة: ${_experienceController.text.trim().isEmpty ? 'غير محددة' : '${_experienceController.text.trim()} سنة'}',
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          if (_loadingProfessions)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Row(
                  children: [
                    SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    ),
                    SizedBox(width: 12),
                    Expanded(
                      child: Text('جاري تحميل بيانات صفحة خدماتي...'),
                    ),
                  ],
                ),
              ),
            ),
          if (!isProfileComplete)
            const Padding(
              padding: EdgeInsets.only(bottom: 16),
              child: Card(
                child: Padding(
                  padding: EdgeInsets.all(16),
                  child: Text(
                    'أكمل المهنة والخبرة والجوال والعنوان قبل إضافة خدمة جديدة.',
                    style: TextStyle(color: AppPalette.danger, height: 1.5),
                  ),
                ),
              ),
            ),
          Wrap(
            spacing: 12,
            runSpacing: 12,
            children: [
              ElevatedButton.icon(
                onPressed: canEdit ? _openEditProviderDetails : null,
                icon: const Icon(Icons.edit_outlined),
                label: const Text('تعديل بياناتي'),
              ),
              OutlinedButton.icon(
                onPressed: (_loading || _loadingProfessions) ? null : _refreshOverview,
                icon: const Icon(Icons.refresh_outlined),
                label: const Text('تحديث'),
              ),
              ElevatedButton.icon(
                onPressed: _openAddService,
                icon: const Icon(Icons.add),
                label: const Text('خدمة جديدة'),
              ),
            ],
          ),
          const SizedBox(height: 24),
          Text(
            'خدماتي الحالية',
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 12),
          if (_loading)
            const Center(child: CircularProgressIndicator())
          else if (_services.isEmpty)
            const _EmptyStateCard(
              icon: Icons.handyman_outlined,
              title: 'لا توجد خدمات بعد',
              subtitle: 'بعد حفظ بياناتك يمكنك إضافة أول خدمة من هذا القسم.',
            )
          else
            for (final service in _services) ...[
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        service.title,
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        service.category,
                        style: const TextStyle(color: AppPalette.mutedText),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        '${service.price} ر.س',
                        style: const TextStyle(
                          color: AppPalette.accent,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 12),
                      Align(
                        alignment: Alignment.centerRight,
                        child: _busyServiceId == service.id
                            ? const SizedBox(
                                width: 20,
                                height: 20,
                                child: CircularProgressIndicator(strokeWidth: 2),
                              )
                            : OutlinedButton(
                                onPressed: () => _toggleService(service),
                                child: Text(
                                  service.isActive ? 'إيقاف الخدمة' : 'تفعيل الخدمة',
                                ),
                              ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
            ],
          const SizedBox(height: 120),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return _buildOverview(context);

    // ignore: dead_code
    final auth = AppScope.of(context);
    final provider = auth.providerProfile;
    final isProfileComplete = _hasCompleteProviderProfile();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            height: 120,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: Colors.red.shade100,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: Colors.red),
            ),
            child: const Text('DEBUG MY SERVICES'),
          ),
          const SizedBox(height: 20),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const _SectionTitle(title: 'بياناتك الظاهرة للعميل'),
                  const SizedBox(height: 8),
                  Text(
                    isProfileComplete
                        ? 'بياناتك مكتملة ويمكن للعميل رؤيتها عند فتح الخدمة.'
                        : 'أكمل هذه البيانات قبل إضافة خدمة جديدة.',
                    style: const TextStyle(
                      color: AppPalette.mutedText,
                      height: 1.6,
                    ),
                  ),
                  const SizedBox(height: 16),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 10,
                    ),
                    decoration: BoxDecoration(
                      color: _statusColor(
                        provider?.verificationStatus ?? 'pending',
                      ).withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Row(
                      children: [
                        Icon(
                          Icons.verified_user_outlined,
                          color: _statusColor(
                            provider?.verificationStatus ?? 'pending',
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            'حالة الحساب: ${_statusLabel(provider?.verificationStatus ?? 'pending')}',
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  if (_loadingProfessions)
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: const Color(0xFFE8F4F1),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: const Row(
                        children: [
                          SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          ),
                          SizedBox(width: 12),
                          Expanded(
                            child: Text(
                              'جاري تحميل المهن المتاحة لك. إذا لم تكن قد طبقت جدول المهن بعد، سيتم عرض المهن الحالية تلقائيًا.',
                              style: TextStyle(height: 1.6),
                            ),
                          ),
                        ],
                      ),
                    )
                  else if (_professionOptions.isEmpty)
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: const Color(0xFFFFF4E5),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: const Text(
                        'لا توجد مهن متاحة بعد. أضف المهن أولًا من لوحة التحكم.',
                        style: TextStyle(height: 1.6),
                      ),
                    )
                  else
                    DropdownButtonFormField<String>(
                      key: ValueKey('provider-profession-$_profession'),
                      initialValue: _profession.isNotEmpty
                          ? _profession
                          : _professionOptions.first,
                      items: _professionOptions
                          .map(
                            (profession) => DropdownMenuItem<String>(
                              value: profession,
                              child: Text(profession),
                            ),
                          )
                          .toList(),
                      onChanged: (value) {
                        if (value != null) {
                          setState(() => _profession = value);
                        }
                      },
                      decoration: const InputDecoration(
                        labelText: 'المهنة',
                        prefixIcon: Icon(Icons.handyman_outlined),
                      ),
                    ),
                  const SizedBox(height: 16),
                  TextField(
                    controller: _experienceController,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(
                      labelText: 'سنوات الخبرة',
                      prefixIcon: Icon(Icons.workspace_premium_outlined),
                    ),
                  ),
                  const SizedBox(height: 16),
                  TextField(
                    controller: _phoneController,
                    keyboardType: TextInputType.phone,
                    decoration: const InputDecoration(
                      labelText: 'رقم الجوال',
                      prefixIcon: Icon(Icons.phone_outlined),
                    ),
                  ),
                  const SizedBox(height: 16),
                  TextField(
                    controller: _addressController,
                    maxLines: 2,
                    decoration: const InputDecoration(
                      labelText: 'العنوان',
                      prefixIcon: Icon(Icons.location_on_outlined),
                    ),
                  ),
                  const SizedBox(height: 18),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton.icon(
                      onPressed: _savingProfile ? null : _saveProviderDetails,
                      icon: _savingProfile
                          ? const SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: Colors.white,
                              ),
                            )
                          : const Icon(Icons.save_outlined),
                      label: Text(
                        _savingProfile ? 'جاري الحفظ...' : 'حفظ بيانات المزود',
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 20),
          Row(
            children: [
              Expanded(
                child: Text(
                  'إدارة خدماتك الحالية',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ),
              IconButton(
                onPressed: _loading || _savingProfile ? null : _loadServices,
                icon: const Icon(Icons.refresh_outlined),
                tooltip: 'طھط­ط¯ظٹط«',
              ),
              ElevatedButton.icon(
                onPressed: _openAddService,
                icon: const Icon(Icons.add),
                label: const Text('خدمة جديدة'),
              ),
            ],
          ),
          if (!isProfileComplete) ...[
            const SizedBox(height: 10),
            const Text(
              'لن تتمكن من إضافة خدمة حتى تكمل المهنة والخبرة ورقم الجوال والعنوان.',
              style: TextStyle(color: AppPalette.danger, height: 1.5),
            ),
          ],
          const SizedBox(height: 16),
          if (_loading)
            const _LoadingColumn(itemCount: 4)
          else if (_services.isEmpty)
            const _EmptyStateCard(
              icon: Icons.handyman_outlined,
              title: 'لا توجد خدمات بعد',
              subtitle: 'أضف أول خدمة لتظهر في التطبيق.',
            )
          else
            for (final service in _services) ...[
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(18),
                  child: Row(
                    children: [
                      const CircleAvatar(
                        backgroundColor: Color(0xFFE8F4F1),
                        child: Icon(
                          Icons.build_outlined,
                          color: AppPalette.primary,
                        ),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              service.title,
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              service.category,
                              style: const TextStyle(
                                color: AppPalette.mutedText,
                              ),
                            ),
                            const SizedBox(height: 8),
                            Text(
                              '${service.price} ر.س',
                              style: const TextStyle(
                                color: AppPalette.accent,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 12),
                      if (_busyServiceId == service.id)
                        const SizedBox(
                          width: 22,
                          height: 22,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      else
                        Switch(
                          value: service.isActive,
                          onChanged: (_) => _toggleService(service),
                        ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
            ],
        ],
      ),
    );
  }
}

class EditProviderDetailsPage extends StatefulWidget {
  const EditProviderDetailsPage({
    super.key,
    required this.professionOptions,
    required this.initialProfession,
    required this.initialPhone,
    required this.initialAddress,
    required this.initialExperience,
  });

  final List<String> professionOptions;
  final String initialProfession;
  final String initialPhone;
  final String initialAddress;
  final String initialExperience;

  @override
  State<EditProviderDetailsPage> createState() => _EditProviderDetailsPageState();
}

class _EditProviderDetailsPageState extends State<EditProviderDetailsPage> {
  late final TextEditingController _phoneController;
  late final TextEditingController _addressController;
  late final TextEditingController _experienceController;
  late String _profession;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _phoneController = TextEditingController(text: widget.initialPhone);
    _addressController = TextEditingController(text: widget.initialAddress);
    _experienceController = TextEditingController(text: widget.initialExperience);
    _profession = widget.initialProfession;
  }

  @override
  void dispose() {
    _phoneController.dispose();
    _addressController.dispose();
    _experienceController.dispose();
    super.dispose();
  }

  Future<void> _pickProfession() async {
    if (widget.professionOptions.isEmpty) {
      _showMessage(
        context,
        'لا توجد مهن متاحة بعد. أضف المهن أولًا من لوحة التحكم.',
        isError: true,
      );
      return;
    }

    final selected = await showModalBottomSheet<String>(
      context: context,
      builder: (context) {
        return SafeArea(
          child: ListView(
            shrinkWrap: true,
            children: [
              for (final option in widget.professionOptions)
                ListTile(
                  title: Text(option),
                  trailing: _profession == option
                      ? const Icon(Icons.check, color: AppPalette.primary)
                      : null,
                  onTap: () => Navigator.of(context).pop(option),
                ),
            ],
          ),
        );
      },
    );

    if (selected != null && mounted) {
      setState(() => _profession = selected);
    }
  }

  Future<void> _save() async {
    final profession = _profession.trim();
    final phone = _phoneController.text.trim();
    final address = _addressController.text.trim();
    final experienceText = _experienceController.text.trim();
    final experienceYears = int.tryParse(experienceText);

    if (profession.isEmpty ||
        phone.isEmpty ||
        address.isEmpty ||
        experienceText.isEmpty ||
        experienceYears == null ||
        experienceYears < 0) {
      _showMessage(
        context,
        'أدخل المهنة والخبرة والجوال والعنوان بشكل صحيح.',
        isError: true,
      );
      return;
    }

    setState(() => _saving = true);
    try {
      await AppScope.of(context).updateProviderDetails(
        profession: profession,
        phone: phone,
        address: address,
        experienceYears: experienceYears,
      );
      if (!mounted) {
        return;
      }
      Navigator.of(context).pop(true);
    } catch (error) {
      if (mounted) {
        _showMessage(context, error.toString(), isError: true);
      }
    } finally {
      if (mounted) {
        setState(() => _saving = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('بيانات مزود الخدمة')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            OutlinedButton.icon(
              onPressed: _pickProfession,
              icon: const Icon(Icons.handyman_outlined),
              label: Text(
                _profession.isEmpty ? 'اختر المهنة' : _profession,
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _experienceController,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(
                labelText: 'سنوات الخبرة',
                prefixIcon: Icon(Icons.workspace_premium_outlined),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _phoneController,
              keyboardType: TextInputType.phone,
              decoration: const InputDecoration(
                labelText: 'رقم الجوال',
                prefixIcon: Icon(Icons.phone_outlined),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _addressController,
              maxLines: 2,
              decoration: const InputDecoration(
                labelText: 'العنوان',
                prefixIcon: Icon(Icons.location_on_outlined),
              ),
            ),
            const SizedBox(height: 24),
            ElevatedButton.icon(
              onPressed: _saving ? null : _save,
              icon: _saving
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: Colors.white,
                      ),
                    )
                  : const Icon(Icons.save_outlined),
              label: Text(_saving ? 'جاري الحفظ...' : 'حفظ البيانات'),
            ),
          ],
        ),
      ),
    );
  }
}

class AddServicePage extends StatefulWidget {
  const AddServicePage({super.key});

  @override
  State<AddServicePage> createState() => _AddServicePageState();
}

class _AddServicePageState extends State<AddServicePage> {
  final _titleController = TextEditingController();
  final _descriptionController = TextEditingController();
  final _priceController = TextEditingController();
  bool _saving = false;

  @override
  void dispose() {
    _titleController.dispose();
    _descriptionController.dispose();
    _priceController.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final auth = AppScope.of(context);
    final provider = auth.providerProfile;
    final title = _titleController.text.trim();
    final price = _priceController.text.trim();
    final category = provider?.profession.trim() ?? '';

    if (provider == null ||
        _isUnsetProfession(category) ||
        title.isEmpty ||
        price.isEmpty) {
      _showMessage(
        context,
        'يرجى تعبئة عنوان الخدمة والسعر والتأكد من حفظ مهنتك أولًا.',
        isError: true,
      );
      return;
    }

    setState(() => _saving = true);
    try {
      await auth.apiClient.createService(
        providerId: provider.id,
        title: title,
        price: price,
        category: category,
        description: _descriptionController.text.trim().isEmpty
            ? null
            : _descriptionController.text.trim(),
      );
      if (!mounted) {
        return;
      }
      Navigator.of(context).pop(true);
    } catch (error) {
      if (mounted) {
        _showMessage(context, error.toString(), isError: true);
      }
    } finally {
      if (mounted) {
        setState(() => _saving = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('إضافة خدمة')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              TextField(
                controller: _titleController,
                decoration: const InputDecoration(
                  labelText: 'عنوان الخدمة',
                  prefixIcon: Icon(Icons.title),
                ),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: _priceController,
                keyboardType: const TextInputType.numberWithOptions(
                  decimal: true,
                ),
                decoration: const InputDecoration(
                  labelText: 'السعر',
                  prefixIcon: Icon(Icons.payments_outlined),
                ),
              ),
              const SizedBox(height: 16),
              Builder(
                builder: (context) {
                  final provider = AppScope.of(context).providerProfile;
                  final profession = provider?.profession.trim() ?? '';
                  return Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: const Color(0xFFE8F4F1),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Text(
                      _isUnsetProfession(profession)
                          ? 'الفئة ستُحدد من مهنتك بعد حفظها في صفحة خدماتي.'
                          : 'سيتم تصنيف هذه الخدمة تحت مهنة: $profession',
                      style: const TextStyle(height: 1.6),
                    ),
                  );
                },
              ),
              const SizedBox(height: 16),
              TextField(
                controller: _descriptionController,
                minLines: 4,
                maxLines: 6,
                decoration: const InputDecoration(
                  labelText: 'الوصف',
                  alignLabelWithHint: true,
                  prefixIcon: Icon(Icons.description_outlined),
                ),
              ),
              const SizedBox(height: 24),
              ElevatedButton(
                onPressed: _saving ? null : _save,
                child: _saving
                    ? const SizedBox(
                        width: 22,
                        height: 22,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : const Text('حفظ الخدمة'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class IncomingOrdersPage extends StatefulWidget {
  const IncomingOrdersPage({super.key});

  @override
  State<IncomingOrdersPage> createState() => _IncomingOrdersPageState();
}

class _IncomingOrdersPageState extends State<IncomingOrdersPage> {
  bool _initialized = false;
  bool _loading = true;
  String? _busyOrderId;
  List<OrderItem> _orders = const [];
  RealtimeChannel? _ordersChannel;
  String? _subscribedProviderId;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_initialized) {
      return;
    }
    _initialized = true;
    _subscribeToOrders();
    _loadOrders();
  }

  @override
  void dispose() {
    final channel = _ordersChannel;
    _ordersChannel = null;
    _subscribedProviderId = null;
    if (channel != null) {
      unawaited(Supabase.instance.client.removeChannel(channel));
    }
    super.dispose();
  }

  void _subscribeToOrders() {
    final auth = AppScope.of(context);
    final providerId = auth.providerProfile?.id;

    if (providerId == null) {
      return;
    }

    if (_subscribedProviderId == providerId && _ordersChannel != null) {
      return;
    }

    final previousChannel = _ordersChannel;
    _ordersChannel = null;
    _subscribedProviderId = null;
    if (previousChannel != null) {
      unawaited(Supabase.instance.client.removeChannel(previousChannel));
    }

    _subscribedProviderId = providerId;
    _ordersChannel = Supabase.instance.client
        .channel('provider-orders:$providerId')
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'orders',
          filter: PostgresChangeFilter(
            type: PostgresChangeFilterType.eq,
            column: 'provider_id',
            value: providerId,
          ),
          callback: (_) {
            if (!mounted) {
              return;
            }
            unawaited(_loadOrders(showLoader: false));
          },
        )
        .subscribe();
  }

  Future<void> _loadOrders({bool showLoader = true}) async {
    final auth = AppScope.of(context);
    final provider = auth.providerProfile;

    if (provider == null) {
      setState(() => _loading = false);
      return;
    }

    if (showLoader) {
      setState(() => _loading = true);
    }

    try {
      final orders = await auth.apiClient.getOrders(providerId: provider.id);
      if (!mounted) {
        return;
      }
      setState(() => _orders = orders);
    } catch (error) {
      if (mounted) {
        _showMessage(context, error.toString(), isError: true);
      }
    } finally {
      if (mounted) {
        setState(() => _loading = false);
      }
    }
  }

  Future<void> _updateStatus(OrderItem order, String status) async {
    final auth = AppScope.of(context);
    setState(() => _busyOrderId = order.id);
    try {
      await auth.apiClient.updateOrderStatus(orderId: order.id, status: status);
      if (mounted) {
        _showMessage(context, 'تم تحديث حالة الطلب.');
        await _loadOrders(showLoader: false);
      }
    } catch (error) {
      if (mounted) {
        _showMessage(context, error.toString(), isError: true);
      }
    } finally {
      if (mounted) {
        setState(() => _busyOrderId = null);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      onRefresh: _loadOrders,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(20),
        children: [
          const _SectionTitle(title: 'الطلبات الواردة'),
          const SizedBox(height: 12),
          if (_loading)
            const _LoadingColumn(itemCount: 4)
          else if (_orders.isEmpty)
            const _EmptyStateCard(
              icon: Icons.move_to_inbox_outlined,
              title: 'لا توجد طلبات حالية',
              subtitle: 'عند وصول طلب جديد سيظهر هنا فورًا.',
            )
          else
            for (final order in _orders) ...[
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(18),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              order.service.title,
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                          _StatusPill(
                            label: _statusLabel(order.status),
                            color: _statusColor(order.status),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      if (order.customer != null)
                        Text(
                          'العميل: ${order.customer!.fullName}',
                          style: const TextStyle(color: AppPalette.mutedText),
                        ),
                      if (order.customer?.phone != null)
                        Padding(
                          padding: const EdgeInsets.only(top: 4),
                          child: Text(
                            'الهاتف: ${order.customer!.phone}',
                            style: const TextStyle(color: AppPalette.mutedText),
                          ),
                        ),
                      if ((order.address ?? '').isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 4),
                          child: Text(
                            'العنوان: ${order.address}',
                            style: const TextStyle(color: AppPalette.mutedText),
                          ),
                        ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Text(
                            order.totalPrice == null
                                ? '—'
                                : '${order.totalPrice} ر.س',
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              color: AppPalette.accent,
                            ),
                          ),
                          const Spacer(),
                          Text(
                            _formatDate(order.createdAt),
                            style: const TextStyle(color: AppPalette.mutedText),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      if (_busyOrderId == order.id)
                        const Center(child: CircularProgressIndicator())
                      else if (order.status == 'pending')
                        Row(
                          children: [
                            Expanded(
                              child: OutlinedButton(
                                onPressed: () =>
                                    _updateStatus(order, 'cancelled'),
                                style: OutlinedButton.styleFrom(
                                  foregroundColor: AppPalette.danger,
                                  side: const BorderSide(
                                    color: AppPalette.danger,
                                  ),
                                ),
                                child: const Text('رفض'),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: ElevatedButton(
                                onPressed: () =>
                                    _updateStatus(order, 'accepted'),
                                child: const Text('قبول'),
                              ),
                            ),
                          ],
                        )
                      else if (order.status == 'accepted')
                        ElevatedButton(
                          onPressed: () => _updateStatus(order, 'completed'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: AppPalette.success,
                          ),
                          child: const Text('تحديد كمكتمل'),
                        ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
            ],
        ],
      ),
    );
  }
}

class ProviderProfilePage extends StatelessWidget {
  const ProviderProfilePage({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = AppScope.of(context);
    final profile = auth.profile;
    final provider = auth.providerProfile;

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              children: [
                const CircleAvatar(
                  radius: 36,
                  backgroundColor: Color(0xFFE8F4F1),
                  child: Icon(
                    Icons.person_outline,
                    size: 36,
                    color: AppPalette.primary,
                  ),
                ),
                const SizedBox(height: 16),
                Text(
                  profile?.fullName ?? 'مزوّد خدمة',
                  style: Theme.of(context).textTheme.titleLarge,
                ),
                const SizedBox(height: 6),
                Text(
                  _isUnsetProfession(provider?.profession)
                      ? 'لم يتم تحديد المهنة بعد'
                      : provider!.profession,
                  style: const TextStyle(color: AppPalette.mutedText),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        _InfoRow(
          label: 'البريد الإلكتروني',
          value: profile?.email ?? 'غير محدد',
        ),
        const SizedBox(height: 12),
        _InfoRow(
          label: 'الهاتف',
          value: provider?.phone ?? profile?.phone ?? 'غير محدد',
        ),
        const SizedBox(height: 12),
        _InfoRow(
          label: 'العنوان',
          value: provider?.address ?? 'غير محدد',
        ),
        const SizedBox(height: 12),
        _InfoRow(
          label: 'الحالة',
          value: _statusLabel(provider?.verificationStatus ?? 'pending'),
        ),
        const SizedBox(height: 12),
        _InfoRow(
          label: 'سنوات الخبرة',
          value: provider?.experienceYears == null
              ? 'غير محدد'
              : '${provider!.experienceYears} سنوات',
        ),
        const SizedBox(height: 12),
        const Text(
          'يمكنك تعديل بياناتك الأساسية من صفحة خدماتي.',
          style: TextStyle(color: AppPalette.mutedText, height: 1.6),
        ),
        const SizedBox(height: 12),
        _InfoRow(
          label: 'التقييم',
          value: provider?.ratingAvg == null
              ? 'جديد'
              : provider!.ratingAvg!.toStringAsFixed(1),
        ),
        const SizedBox(height: 24),
        ElevatedButton(
          onPressed: () => auth.signOut(),
          style: ElevatedButton.styleFrom(backgroundColor: AppPalette.danger),
          child: const Text('تسجيل الخروج'),
        ),
      ],
    );
  }
}

class _RoleCard extends StatelessWidget {
  const _RoleCard({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Row(
            children: [
              CircleAvatar(
                radius: 26,
                backgroundColor: const Color(0xFFE8F4F1),
                child: Icon(icon, color: AppPalette.primary),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      subtitle,
                      style: const TextStyle(color: AppPalette.mutedText),
                    ),
                  ],
                ),
              ),
              const Icon(
                Icons.arrow_back_ios_new_rounded,
                size: 18,
                color: AppPalette.mutedText,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ServiceCard extends StatelessWidget {
  const _ServiceCard({required this.service, required this.onTap});

  final ServiceSummary service;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(20),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(18),
          child: Row(
            children: [
              const CircleAvatar(
                radius: 26,
                backgroundColor: Color(0xFFE8F4F1),
                child: Icon(
                  Icons.home_repair_service_outlined,
                  color: AppPalette.primary,
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      service.title,
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      service.providerName ?? 'مزوّد خدمة',
                      style: const TextStyle(color: AppPalette.mutedText),
                    ),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        _StatusPill(
                          label: service.category,
                          color: AppPalette.primary,
                        ),
                        const Spacer(),
                        if (service.providerRating != null)
                          Row(
                            children: [
                              const Icon(
                                Icons.star_rounded,
                                size: 16,
                                color: AppPalette.accent,
                              ),
                              const SizedBox(width: 4),
                              Text(
                                service.providerRating!.toStringAsFixed(1),
                                style: const TextStyle(
                                  color: AppPalette.mutedText,
                                ),
                              ),
                            ],
                          ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Text(
                '${service.price} ر.س',
                style: const TextStyle(
                  color: AppPalette.accent,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const _SectionTitle({required this.title});

  final String title;

  @override
  Widget build(BuildContext context) {
    return Text(title, style: Theme.of(context).textTheme.titleMedium);
  }
}

class _StatusPill extends StatelessWidget {
  const _StatusPill({required this.label, required this.color});

  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        label,
        style: TextStyle(
          color: color,
          fontWeight: FontWeight.w700,
          fontSize: 12,
        ),
      ),
    );
  }
}

class _EmptyStateCard extends StatelessWidget {
  const _EmptyStateCard({
    required this.icon,
    required this.title,
    required this.subtitle,
  });

  final IconData icon;
  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          children: [
            Icon(icon, size: 44, color: AppPalette.mutedText),
            const SizedBox(height: 12),
            Text(title, style: const TextStyle(fontWeight: FontWeight.w700)),
            const SizedBox(height: 6),
            Text(
              subtitle,
              textAlign: TextAlign.center,
              style: const TextStyle(color: AppPalette.mutedText),
            ),
          ],
        ),
      ),
    );
  }
}

class _LoadingColumn extends StatelessWidget {
  const _LoadingColumn({required this.itemCount});

  final int itemCount;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        for (var index = 0; index < itemCount; index++) ...[
          Card(
            child: Container(
              height: 96,
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(20),
              ),
            ),
          ),
          const SizedBox(height: 12),
        ],
      ],
    );
  }
}

class _MetricCard extends StatelessWidget {
  const _MetricCard({
    required this.label,
    required this.value,
    required this.icon,
  });

  final String label;
  final String value;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: MediaQuery.of(context).size.width / 2 - 28,
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(icon, color: AppPalette.primary),
              const SizedBox(height: 18),
              Text(
                value,
                style: const TextStyle(
                  fontSize: 28,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 8),
              Text(label, style: const TextStyle(color: AppPalette.mutedText)),
            ],
          ),
        ),
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    label,
                    style: const TextStyle(color: AppPalette.mutedText),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    value,
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
