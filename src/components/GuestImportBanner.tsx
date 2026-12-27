interface GuestImportBannerProps {
  count: number;
  busy: boolean;
  onAccept: () => void;
  onDecline: () => void;
}

export function GuestImportBanner({ count, busy, onAccept, onDecline }: GuestImportBannerProps) {
  return (
    <div
      role="dialog"
      aria-label="Mehmon ma’lumotlarini ko‘chirish"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-xl border border-stone-300 bg-white p-4 shadow-xl print:hidden"
    >
      <p className="text-sm text-stone-800">
        Shu brauzerda kirmasdan saqlangan {count} ta yozuv bor. Ular sizniki bo‘lsa,
        hisobingizga ko‘chiring. Umumiy kompyuterda boshqa odamniki bo‘lishi mumkin.
      </p>
      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={onDecline}
          disabled={busy}
          className="rounded-lg px-3 py-2 text-sm text-stone-600 hover:bg-stone-100"
        >
          Meniki emas
        </button>
        <button
          type="button"
          onClick={onAccept}
          disabled={busy}
          className="rounded-lg bg-emerald-900 px-3 py-2 text-sm text-white disabled:opacity-60"
        >
          {busy ? "Ko‘chirilmoqda…" : "Hisobimga ko‘chirish"}
        </button>
      </div>
    </div>
  );
}
