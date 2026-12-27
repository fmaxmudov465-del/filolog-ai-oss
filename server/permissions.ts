/**
 * Rollar bo'yicha huquqlar. Server majburlaydi, interfeys faqat xabarni ko'rsatadi.
 * "To'liq huquq": admin yoki elektron pochtasi tasdiqlangan foydalanuvchi.
 */
export interface PermissionSubject {
  isAdmin: boolean;
  uid: string | null;
  emailVerified: boolean;
}

export function hasFullAccess(caller: PermissionSubject): boolean {
  return caller.isAdmin || (caller.uid !== null && caller.emailVerified);
}

export function upgradeMessage(caller: PermissionSubject, feature: string): string {
  return caller.uid === null
    ? `${feature} uchun ro‘yxatdan o‘ting yoki hisobingizga kiring.`
    : `${feature} uchun elektron pochtangizni tasdiqlang, so‘ng hisobdan chiqib qayta kiring.`;
}
