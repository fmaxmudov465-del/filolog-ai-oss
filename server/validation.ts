/** So'rov ma'lumotlarini tekshirishdagi xato: aiHandler uni JSON javobga aylantiradi. */
export class InputError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Faqat matn qabul qilinadi; boshqa turdagi qiymat bo'sh satr hisoblanadi. */
export function asText(value: unknown): string {
  return typeof value === "string" ? value : "";
}
