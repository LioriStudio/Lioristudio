import { AdminPasswordForm } from "@/components/AdminPasswordForm";
import { CurrencySettingsForm } from "@/components/CurrencySettingsForm";
import { QrSettingsForm } from "@/components/QrSettingsForm";
import { CURRENCY_SETTING_OPTIONS } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { resolveQrImage } from "@/lib/qr";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const settings = await prisma.currencySetting.findMany({
    where: {
      currency: {
        in: CURRENCY_SETTING_OPTIONS.map((option) => option.currency)
      }
    },
    orderBy: { currency: "asc" }
  });
  const [alipayQr, wechatQr, whatsappQr] = await Promise.all([
    resolveQrImage("alipay"),
    resolveQrImage("wechat"),
    resolveQrImage("whatsapp")
  ]);

  return (
    <div className="space-y-8">
      <div className="mb-6">
        <p className="section-kicker">store settings</p>
        <h2 className="font-serif text-5xl font-semibold">Store Settings</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
          Manage checkout rates, QR images, and admin account security from one place.
        </p>
      </div>
      <CurrencySettingsForm settings={settings} />
      <QrSettingsForm
        qrStatus={{
          alipay: alipayQr.uploaded,
          wechat: wechatQr.uploaded,
          whatsapp: whatsappQr.uploaded
        }}
      />
      <AdminPasswordForm />
    </div>
  );
}
