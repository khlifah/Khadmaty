const _supabaseUrl = String.fromEnvironment('SUPABASE_URL');
const _supabaseAnonKey = String.fromEnvironment('SUPABASE_ANON_KEY');

String resolveSupabaseUrl() {
  if (_supabaseUrl.isEmpty || _supabaseUrl == 'YOUR_SUPABASE_URL') {
    throw StateError(
      'Missing required dart define: SUPABASE_URL. '
      'Run Flutter with --dart-define=SUPABASE_URL=...',
    );
  }
  return _supabaseUrl;
}

String resolveSupabaseAnonKey() {
  if (_supabaseAnonKey.isEmpty ||
      _supabaseAnonKey == 'YOUR_SUPABASE_ANON_KEY') {
    throw StateError(
      'Missing required dart define: SUPABASE_ANON_KEY. '
      'Run Flutter with --dart-define=SUPABASE_ANON_KEY=...',
    );
  }
  return _supabaseAnonKey;
}
