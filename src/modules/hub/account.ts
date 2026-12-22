import { prisma } from "@/lib/prisma";

/** The active account for an address the hub vouched for, or null. The hub never creates one. */
export function hubAccount(email: string) {
  return prisma.user.findFirst({
    where: { email, active: true },
    select: { id: true, email: true, name: true, role: true, sessionVersion: true, mustChangePassword: true },
  });
}

export type HubAccount = NonNullable<Awaited<ReturnType<typeof hubAccount>>>;
