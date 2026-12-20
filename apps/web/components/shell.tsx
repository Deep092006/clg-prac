// app shell: students get the top navigation from the figma wireframes,
// dept and company keep the sidebar
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { useAuth, User } from "@/lib/auth";
import { get } from "@/lib/api";
import { Logo } from "./logo";

interface NavItem {
  href: string;
  label: string;
}

// student nav order follows the low-fi wireframe top navigation
const studentNav: NavItem[] = [
  { href: "/student", label: "Home" },
  { href: "/student/drives", label: "Company drives" },
  { href: "/student/applications", label: "Applications" },
  { href: "/student/offers", label: "Offers" },
  { href: "/student/prepare", label: "Prepare" },
  { href: "/student/study-plan", label: "Study Plan" },
  { href: "/student/resume-builder", label: "Resume Builder" },
  { href: "/student/ats-checker", label: "ATS Checker" },
  { href: "/student/mock-interview", label: "Mock Interview" },
  { href: "/student/profile", label: "Profile" },
];

const deptNav: NavItem[] = [
  { href: "/dept", label: "Dashboard" },
  { href: "/dept/drives", label: "Drives" },
  { href: "/dept/companies", label: "Companies" },
  { href: "/dept/masters", label: "Masters" },
  { href: "/dept/imports", label: "Imports" },
  { href: "/dept/prepare", label: "Prepare" },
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

function isActive(pathname: string, href: string) {
  if (href === pathname) return true;
  const roots = ["/student", "/dept", "/company"];
  return !roots.includes(href) && pathname.startsWith(href);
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

  // unread notification count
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

  // student layout: figma wireframe frame with top navigation bar
  if (role === "STUDENT") {
    return (
      <div className="min-h-screen bg-white">
        <div className="mx-auto max-w-[1440px] px-4 py-5 md:px-[38px] md:py-6">
          <header
            className="flex min-h-[76px] flex-wrap items-center gap-x-2 gap-y-3 rounded-[14px] border-[1.5px] px-3 py-3 md:gap-x-6 md:px-4"
            style={{ background: "#f0f2f5", borderColor: "#8c99a8" }}
          >
            <Link href="/student">
              <Logo />
            </Link>

            <nav className="order-3 flex w-full flex-wrap gap-x-7 gap-y-2 lg:order-2 lg:w-auto">
              {nav.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="text-[21px] font-bold"
                    style={{
                      color: "#212933",
                      textDecoration: active ? "underline" : "none",
                      textUnderlineOffset: 6,
                    }}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="order-2 ml-auto flex items-center gap-3 md:gap-5 lg:order-3">
              <Link
                href="/student/notifications"
                className="relative flex h-10 w-10 items-center justify-center rounded-full border-[1.5px] bg-white"
                style={{ borderColor: "#8c99a8" }}
                aria-label="Notifications"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#212933"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                </svg>
                {unread > 0 && (
                  <span
                    className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold text-white"
                    style={{ background: "#b3261e" }}
                  >
                    {unread}
                  </span>
                )}
              </Link>

              <span className="flex items-center gap-2.5">
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-full text-[15px] font-bold text-white"
                  style={{ background: "#123361" }}
                  aria-hidden
                >
                  {user.full_name
                    .split(" ")
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </span>
                <span
                  className="hidden text-[15px] font-bold 2xl:inline"
                  style={{ color: "#212933" }}
                >
                  {user.full_name}
                </span>
              </span>

              <button
                onClick={logout}
                className="text-[15px] font-bold"
                style={{ color: "#616e80" }}
              >
                Log out
              </button>
            </div>
          </header>

          <main className="pt-8">{children}</main>
        </div>
      </div>
    );
  }

  // dept and company layout: sidebar
  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col bg-sidebar text-sidebartext md:flex">
        <div className="px-6 py-6">
          <Logo />
          <p className="mt-1.5 text-xs opacity-70">Campus Placements</p>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {nav.map((item) => {
            const active = isActive(pathname, item.href);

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

      <main className="min-w-0 flex-1 md:ml-64">
        <header className="sticky top-0 z-10 border-b border-border bg-surface md:hidden">
          <div className="flex items-center justify-between px-5 py-3">
            <Logo />
            <button onClick={logout} className="text-sm font-medium text-muted">
              Log out
            </button>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2">
            {nav.map((item) => {
              const active = isActive(pathname, item.href);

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
