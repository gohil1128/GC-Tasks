import type { Prisma } from "@prisma/client";
import { formatDay, parseDay, shortDay } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { visibleTaskWhere } from "@/modules/tasks/visibility";
import type { HubAccount } from "@/modules/hub/account";

// Where "today" is for due dates. The board itself uses the reader's device; the hub asks from a server.
const TIME_ZONE = process.env.BUSINESS_TIMEZONE || "America/Regina";

/** What the hub's home screen shows this person: their own tasks, never one the board would hide from them. */
export async function hubSummary(user: HubAccount, now = new Date()) {
  // Nothing on the board opens until they pick their own password, so nothing is shown here either.
  if (user.mustChangePassword) {
    return { stats: [], attention: [{ title: "Choose your own password to start using Tasks", path: "/" }] };
  }

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
  const todayDate = parseDay(today)!;
  const open: Prisma.TaskWhereInput = { AND: [visibleTaskWhere(user)], archivedAt: null, status: { not: "DONE" } };
  const mine: Prisma.TaskWhereInput = { ...open, assignees: { some: { userId: user.id } } };

  const [mineOpen, dueCount, unclaimed, due] = await Promise.all([
    prisma.task.count({ where: mine }),
    prisma.task.count({ where: { ...mine, dueDate: { lte: todayDate } } }),
    prisma.task.count({ where: { ...open, assignees: { none: {} } } }),
    prisma.task.findMany({
      where: { ...mine, dueDate: { lte: todayDate } },
      orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
      take: 4,
      select: { id: true, title: true, dueDate: true },
    }),
  ]);

  return {
    stats: [
      { label: "My open tasks", value: mineOpen, path: "/" },
      { label: "Due or late", value: dueCount, path: "/" },
      { label: "Unclaimed", value: unclaimed, path: "/" },
    ],
    attention: due.map((t) => {
      const day = formatDay(t.dueDate!);
      return {
        title: t.title,
        detail: day < today ? `Was due ${shortDay(day, today)}` : "Due today",
        urgent: day < today,
        path: `/?task=${t.id}`,
      };
    }),
  };
}
