"use server";

import { Country, Role } from "@prisma/client";
import { redirect } from "next/navigation";
import { createSession, destroySession, hashPassword, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { cleanEmail, cleanText, getSafeNext, isSupportedCountry } from "@/lib/format";
import { COOKIE_POLICY_VERSION, PRIVACY_POLICY_VERSION } from "@/lib/privacy";
import type { ActionState } from "@/lib/actions/types";

export async function registerAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const email = cleanEmail(formData.get("email"));
  const nickname = cleanText(formData.get("nickname"), 80);
  const country = cleanText(formData.get("country"), 40);
  const password = cleanText(formData.get("password"), 128);
  const confirmPassword = cleanText(formData.get("confirmPassword"), 128);
  const privacyAccepted = formData.get("privacyAccepted") === "on";
  const submittedPolicyVersion = cleanText(formData.get("privacyPolicyVersion"), 40);

  if (!email || !email.includes("@")) return { error: "Please enter a valid email address." };
  if (!nickname) return { error: "Please enter your nickname." };
  if (!isSupportedCountry(country)) return { error: "Please choose Philippines, Malaysia, or Other." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== confirmPassword) return { error: "Passwords do not match." };
  if (!privacyAccepted || submittedPolicyVersion !== PRIVACY_POLICY_VERSION) {
    return { error: "Please read and agree to the Privacy Policy before creating an account." };
  }

  const exists = await prisma.user.findFirst({ where: { email, archivedAt: null } });
  if (exists) return { error: "An account with this email already exists." };

  const user = await prisma.user.create({
    data: {
      email,
      passwordHash: await hashPassword(password),
      role: Role.CUSTOMER,
      nickname,
      country: country as Country,
      privacyAcceptedAt: new Date(),
      privacyPolicyVersion: PRIVACY_POLICY_VERSION,
      privacyConsents: {
        create: {
          privacyPolicyVersion: PRIVACY_POLICY_VERSION,
          cookiePolicyVersion: COOKIE_POLICY_VERSION,
          source: "REGISTER"
        }
      }
    }
  });

  await createSession(user.id);
  redirect("/");
}

export async function loginAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const email = cleanEmail(formData.get("email"));
  const password = cleanText(formData.get("password"), 128);
  const next = getSafeNext(formData.get("next"));

  if (!email || !password) return { error: "Please enter your email and password." };

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.archivedAt) return { error: "Email or password is incorrect." };

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return { error: "Email or password is incorrect." };

  await createSession(user.id);
  if (user.role === Role.ADMIN && (!next || next === "/")) redirect("/admin");
  redirect(next || "/orders");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
