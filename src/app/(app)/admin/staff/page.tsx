import { notFound } from "next/navigation";
import { StaffManager } from "@/components/admin/staff-manager";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isSuperAdminEmail, SUPER_ADMIN_EMAIL } from "@/server/roles";

/** Our staff and each one's role; only the super admin opens it (owner, 2026-12-16). Customers are on /admin/customers. */
export default async function StaffPage() {
  const me = await requireUser();
  if (!isSuperAdminEmail(me.email)) notFound();
  const staff = await prisma.user.findMany({
    where: { OR: [{ role: { not: "USER" } }, { email: { equals: SUPER_ADMIN_EMAIL, mode: "insensitive" } }] },
    select: { id: true, name: true, email: true, image: true, role: true, createdAt: true },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  const rows = staff
    .map((user) => {
      const superAdmin = isSuperAdminEmail(user.email);
      // A stored SUPER_ADMIN on any other email counts only as ADMIN (roleOf).
      const role = user.role === "SUB_SUPER_ADMIN" ? "SUB_SUPER_ADMIN" as const : user.role === "DATA_ENTRY" ? "DATA_ENTRY" as const : "ADMIN" as const;
      return { id: user.id, name: user.name, email: user.email, image: user.image, superAdmin, me: user.id === me.id, role };
    })
    // The super admin first, then everyone else in the order they joined.
    .sort((a, b) => Number(b.superAdmin) - Number(a.superAdmin));
  return <StaffManager rows={rows} />;
}
