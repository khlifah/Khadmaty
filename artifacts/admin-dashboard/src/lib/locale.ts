const statusLabels: Record<string, string> = {
  pending: "قيد المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
  open: "مفتوح",
  resolved: "تمت المعالجة",
  completed: "مكتمل",
  accepted: "مقبول",
  cancelled: "ملغي",
  active: "نشط",
  inactive: "غير نشط",
};

const actionLabels: Record<string, string> = {
  approve_provider: "الموافقة على مزود خدمة",
  reject_provider: "رفض مزود خدمة",
  activate_user: "تفعيل مستخدم",
  deactivate_user: "تعطيل مستخدم",
  create_profession: "إضافة مهنة",
  enable_profession: "تفعيل مهنة",
  disable_profession: "إيقاف مهنة",
  enable_service: "تفعيل خدمة",
  disable_service: "إيقاف خدمة",
  resolve_report: "معالجة بلاغ",
};

const tableLabels: Record<string, string> = {
  profiles: "الملفات الشخصية",
  providers: "مزودو الخدمة",
  customers: "العملاء",
  services: "الخدمات",
  professions: "المهن",
  orders: "الطلبات",
  reports: "البلاغات",
  audit_logs: "سجل العمليات",
};

export const NO_VALUE = "غير متاح";

function toValidDate(value: string): Date | null {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function getStatusLabel(status: string): string {
  return statusLabels[status] ?? status;
}

export function getActionLabel(actionType: string): string {
  return actionLabels[actionType] ?? actionType.replace(/_/g, " ");
}

export function getTableLabel(table: string): string {
  return tableLabels[table] ?? table;
}

export function formatDate(value: string): string {
  const date = toValidDate(value);
  return date ? date.toLocaleDateString("ar-SA") : NO_VALUE;
}

export function formatDateTime(value: string): string {
  const date = toValidDate(value);
  return date ? date.toLocaleString("ar-SA") : NO_VALUE;
}

export function formatCurrency(value: number | null): string {
  return value == null ? NO_VALUE : `${value} ر.س`;
}

export function formatExperienceYears(value: number | null): string {
  return value == null ? NO_VALUE : `${value} سنة`;
}

export function getPaginationLabel(page: number, totalPages: number): string {
  return `الصفحة ${page} من ${totalPages}`;
}

export function translateAuthError(message: string): string {
  const normalized = message.trim().toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return "البريد الإلكتروني أو كلمة المرور غير صحيحة";
  }

  if (normalized.includes("email not confirmed")) {
    return "يجب تأكيد البريد الإلكتروني قبل تسجيل الدخول";
  }

  return message;
}
