// app shell: sidebar navigation per role + topbar
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { useAuth, User } from "@/lib/auth";
import { get } from "@/lib/api";

interface NavItem {
  href: string;
  label: string;
}

const studentNav: NavItem[] = [
  { href: "/student", label: "Home" },
  { href: "/student/drives", label: "Drives" },
  { href: "/student/applications", label: "My Applications" },
  { href: "/student/offers", label: "Offers" },
  { href: "/student/profile", label: "Profile" },
  { href: "/student/resumes", label: "Resumes" },
  { href: "/student/notifications", label: "Notifications" },
];

const deptNav: NavItem[] = [
  { href: "/dept", label: "Dashboard" },
  { href: "/dept/drives", label: "Drives" },
  { href: "/dept/companies", label: "Companies" },
  { href: "/dept/masters", label: "Masters" },
  { href: "/dept/audit", label: "Audit Logs" },
];

const companyNav: NavItem[] = [
  { href: "/company", label: "Dashboard" },
  { href: "/company/drives", label: "My Drives" },
];

function navFor(role: User["role"]) {
  if (role === "STUDENT") return studentNav;
  if (role === "COLLEGE_DEPARTMENT") return deptNav;
  if (role === "COMPANY") return companyNav;
  return [{ href: "/admin", label: "Admin" }];
}

export function Shell({
  role,
  children,
}: {
  role: User["role"];
  children: ReactNode;
}) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [unread, setUnread] = useState(0);

  // wrong role or logged out: send away
  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push("/login");
    } else if (user.role !== role && user.role !== "SUPER_ADMIN") {
      router.push("/login");
    }
  }, [user, loading, role, router]);

  // unread notification count for the sidebar
  useEffect(() => {
    if (!user) return;
    get<{ unread_count: number }>("/notifications")
      .then((d) => setUnread(d.unread_count))
      .catch(() => {});
  }, [user, pathname]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-muted">Loading…</p>
      </div>
    );
  }

  const nav = navFor(role);

  return (
    <div className="flex min-h-screen">
      {/* sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-sidebar text-sidebartext md:flex">
        <div className="px-6 py-6">
          <p className="text-xl font-bold text-white">PlacePath</p>
          <p className="mt-0.5 text-xs opacity-70">Campus Placements</p>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {nav.map((item) => {
            const active =
              item.href === pathname ||
              (item.href !== "/student" &&
                item.href !== "/dept" &&
                item.href !== "/company" &&
                pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors"
                style={
                  active
                    ? { background: "var(--accent)", color: "#fff" }
                    : undefined
                }
              >
                {item.label}
                {item.label === "Notifications" && unread > 0 && (
                  <span className="badge bg-danger text-white">{unread}</span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 px-6 py-4">
          <p className="truncate text-sm font-semibold text-white">
            {user.full_name}
          </p>
          <p className="truncate text-xs opacity-70">{user.email}</p>
          <button
            onClick={logout}
            className="mt-3 text-sm font-medium text-white/80 hover:text-white"
          >
            Log out
          </button>
        </div>
      </aside>

      {/* main */}
      <main className="min-w-0 flex-1 md:ml-64">
        {/* mobile top bar: the sidebar is hidden on small screens,
            so navigation lives here instead */}
        <header className="sticky top-0 z-10 border-b border-border bg-surface md:hidden">
          <div className="flex items-center justify-between px-5 py-3">
            <p className="text-base font-bold">PlacePath</p>
            <button onClick={logout} className="text-sm font-medium text-muted">
              Log out
            </button>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2">
            {nav.map((item) => {
              const active =
                item.href === pathname ||
                (item.href !== "/student" &&
                  item.href !== "/dept" &&
                  item.href !== "/company" &&
                  pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium"
                  style={
                    active
                      ? { background: "var(--accent)", color: "#fff" }
                      : undefined
                  }
                >
                  {item.label}
                  {item.label === "Notifications" && unread > 0 && (
                    <span className="badge bg-danger text-white">{unread}</span>
                  )}
                </Link>
              );
            })}
          </nav>
        </header>

        <div className="mx-auto max-w-6xl px-5 py-8">{children}</div>
      </main>
    </div>
  );
}
