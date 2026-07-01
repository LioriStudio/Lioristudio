"use server";

import crypto from "node:crypto";
import { Role, SupportMessageAuthor, SupportTicketStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { cleanEmail, cleanText } from "@/lib/format";
import { createPasswordResetLink } from "@/lib/password-reset";
import {
  cleanupExpiredSupportTickets,
  nextSupportTicketNumber,
  normalizeTicketNumberInput,
  supportExpiryDate
} from "@/lib/support";
import type { ActionState } from "@/lib/actions/types";

type ResetLinkState = ActionState & {
  resetUrl?: string;
};

function ticketMessage(value: FormDataEntryValue | null) {
  return cleanText(value, 3000);
}

export async function createSupportTicketAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await cleanupExpiredSupportTickets();

  const email = cleanEmail(formData.get("email"));
  const nickname = cleanText(formData.get("nickname"), 80);
  const message = ticketMessage(formData.get("message"));

  if (!email || !email.includes("@")) return { error: "Please enter a valid email address." };
  if (!nickname) return { error: "Please enter your nickname." };
  if (!message) return { error: "Please describe how we can help." };

  const publicToken = crypto.randomBytes(24).toString("hex");
  const ticket = await prisma.supportTicket.create({
    data: {
      ticketNumber: await nextSupportTicketNumber(),
      publicToken,
      email,
      nickname,
      expiresAt: supportExpiryDate(),
      messages: {
        create: {
          author: SupportMessageAuthor.CUSTOMER,
          body: message
        }
      }
    }
  });

  redirect(`/support/${ticket.publicToken}?created=1`);
}

export async function lookupSupportTicketAction(formData: FormData) {
  await cleanupExpiredSupportTickets();

  const rawTicketNumber = cleanText(formData.get("ticketNumber"), 80).toUpperCase();
  const normalizedTicketNumber = normalizeTicketNumberInput(rawTicketNumber);
  if (!normalizedTicketNumber) redirect("/contact?ticketError=invalid");

  const ticket = await prisma.supportTicket.findFirst({
    where: {
      OR: [
        { ticketNumber: rawTicketNumber },
        { ticketNumber: normalizedTicketNumber }
      ]
    },
    select: { publicToken: true }
  });

  if (!ticket) redirect("/contact?ticketError=not-found");
  redirect(`/support/${ticket.publicToken}`);
}

export async function customerReplyTicketAction(
  publicToken: string,
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  await cleanupExpiredSupportTickets();

  const message = ticketMessage(formData.get("message"));
  if (!message) return { error: "Please enter a message." };

  const ticket = await prisma.supportTicket.findUnique({ where: { publicToken } });
  if (!ticket) return { error: "Ticket not found." };
  if (ticket.status !== SupportTicketStatus.OPEN) return { error: "This conversation is closed." };

  await prisma.supportTicket.update({
    where: { id: ticket.id },
    data: {
      messages: {
        create: {
          author: SupportMessageAuthor.CUSTOMER,
          body: message
        }
      }
    }
  });

  revalidatePath(`/support/${publicToken}`);
  revalidatePath("/admin/tickets");
  revalidatePath(`/admin/tickets/${ticket.id}`);
  return { success: "Message sent." };
}

export async function closeCustomerTicketAction(publicToken: string) {
  await cleanupExpiredSupportTickets();
  const ticket = await prisma.supportTicket.findUnique({ where: { publicToken } });
  if (!ticket) redirect("/support");

  await prisma.supportTicket.update({
    where: { id: ticket.id },
    data: {
      status: SupportTicketStatus.CLOSED,
      closedAt: new Date()
    }
  });

  revalidatePath(`/support/${publicToken}`);
  revalidatePath("/admin/tickets");
}

export async function adminReplyTicketAction(
  ticketId: string,
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();
  await cleanupExpiredSupportTickets();

  const message = ticketMessage(formData.get("message"));
  if (!message) return { error: "Please enter a reply." };

  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) return { error: "Ticket not found." };
  if (ticket.status !== SupportTicketStatus.OPEN) return { error: "This conversation is closed." };

  await prisma.supportTicket.update({
    where: { id: ticket.id },
    data: {
      messages: {
        create: {
          author: SupportMessageAuthor.ADMIN,
          body: message
        }
      }
    }
  });

  revalidatePath("/admin/tickets");
  revalidatePath(`/admin/tickets/${ticketId}`);
  revalidatePath(`/support/${ticket.publicToken}`);
  return { success: "Reply sent." };
}

export async function closeAdminTicketAction(ticketId: string) {
  await requireAdmin();
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) redirect("/admin/tickets");

  await prisma.supportTicket.update({
    where: { id: ticket.id },
    data: {
      status: SupportTicketStatus.CLOSED,
      closedAt: new Date()
    }
  });

  revalidatePath("/admin/tickets");
  revalidatePath(`/admin/tickets/${ticketId}`);
  revalidatePath(`/support/${ticket.publicToken}`);
}

export async function generateTicketPasswordResetLinkAction(
  ticketId: string,
  _previous: ResetLinkState
): Promise<ResetLinkState> {
  await requireAdmin();

  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) return { error: "Ticket not found." };

  const user = await prisma.user.findFirst({
    where: {
      email: ticket.email,
      role: Role.CUSTOMER,
      archivedAt: null
    },
    select: { id: true }
  });
  if (!user) return { error: "No active customer account matches this ticket email." };

  const resetUrl = await createPasswordResetLink(user.id);
  return {
    success: "Password reset link generated. Copy it and send it to the customer manually.",
    resetUrl
  };
}
