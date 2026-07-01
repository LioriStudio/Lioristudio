import { AddressBookForm, ChangePasswordForm, ProfileForm } from "@/components/AccountForms";
import { requireCustomer } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireCustomer("/account");
  const addresses = await prisma.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }]
  });

  return (
    <div className="page-shell py-14">
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-8">
          <ProfileForm
            user={{
              email: user.email,
              nickname: user.nickname,
              country: user.country,
              phone: user.phone
            }}
          />
          <ChangePasswordForm />
        </div>
        <AddressBookForm
          addresses={addresses.map((address) => ({
            id: address.id,
            label: address.label,
            state: address.state,
            city: address.city,
            addressLine1: address.addressLine1,
            addressLine2: address.addressLine2 || "",
            postalCode: address.postalCode,
            isDefault: address.isDefault
          }))}
        />
      </div>
    </div>
  );
}
