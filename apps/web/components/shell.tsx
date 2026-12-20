// app shell: students get the top navigation from the figma wireframes,
// dept and company keep the sidebar
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { useAuth, User } from "@/lib/auth";
import { get } from "@/lib/api";
import { Logo } from "./logo";
import { AppShell } from "@astryxdesign/core/AppShell";
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from "@astryxdesign/core/SideNav";
import { TopNav } from "@astryxdesign/core/TopNav";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Theme } from "@astryxdesign/core/theme";
import { freshSidebarTheme } from "../themes/fresh-sidebar.js";
import "../themes/fresh-sidebar.css";
import { consoleSidebarTheme } from "../themes/console-sidebar.js";
import { luxeTheme } from "../themes/luxe.js";
import { auroraTheme } from "../themes/aurora.js";
import { precisionTheme } from "../themes/precision.js";
import "../themes/console-sidebar.css";
import { useDesignStyle } from "./style-context";

import {
  Bell,
  BookOpen,
  Briefcase,
  CalendarCheck,
  FileText,
  Gauge,
  Home,
  MessagesSquare,
  Send,
  Sparkles,
  Trophy,
  UserRound,
} from "lucide-react";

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
  const designStyle = useDesignStyle();

  // student layout: astryx app shell with grouped side navigation
  if (role === "STUDENT") {
    const journey = [
      { href: "/student", label: "Home", icon: Home },
      { href: "/student/drives", label: "Company drives", icon: Briefcase },
      { href: "/student/applications", label: "Applications", icon: Send },
      { href: "/student/offers", label: "Offers", icon: Trophy },
    ];
    const grow = [
      { href: "/student/prepare", label: "Prepare", icon: BookOpen },
      { href: "/student/study-plan", label: "Study Plan", icon: CalendarCheck },
      { href: "/student/resume-builder", label: "Resume Builder", icon: FileText },
      { href: "/student/ats-checker", label: "ATS Checker", icon: Gauge },
      { href: "/student/mock-interview", label: "Mock Interview", icon: MessagesSquare },
    ];

    const sideNav = (
      <SideNav
        header={
          <SideNavHeading
            heading="PlacePath"
            subheading="Campus Placements"
            headingHref="/student"
            as={Link}
          />
        }
      >
        <SideNavSection title="Journey">
          {journey.map((item) => (
            <SideNavItem
              key={item.href}
              label={item.label}
              href={item.href}
              as={Link}
              icon={<Icon icon={item.icon} />}
              isSelected={isActive(pathname, item.href)}
            />
          ))}
        </SideNavSection>
        <SideNavSection title="Grow">
          {grow.map((item) => (
            <SideNavItem
              key={item.href}
              label={item.label}
              href={item.href}
              as={Link}
              icon={<Icon icon={item.icon} />}
              isSelected={isActive(pathname, item.href)}
            />
          ))}
        </SideNavSection>
        <SideNavSection title="Account">
          <SideNavItem
            label="Profile"
            href="/student/profile"
            as={Link}
            icon={<Icon icon={UserRound} />}
            isSelected={isActive(pathname, "/student/profile")}
          />
        </SideNavSection>
      </SideNav>
    );

    const topNav = (
      <TopNav
        endContent={
          <div className="flex items-center gap-2">
            <span className="relative inline-flex">
              <IconButton
                label="Notifications"
                variant="ghost"
                icon={<Icon icon={Bell} />}
                onClick={() => router.push("/student/notifications")}
              />
              {unread > 0 && (
                <span className="absolute -right-1 -top-1">
                  <Badge variant="error" label={unread} />
                </span>
              )}
            </span>
            <Avatar name={user.full_name} size="sm" />
            <Button label="Log out" variant="ghost" size="sm" onClick={logout} />
          </div>
        }
      />
    );

    // dark sidebar region for fresh (midnight) and console (near-black)
    const themedSideNav =
      designStyle === "fresh" ? (
        <Theme theme={freshSidebarTheme} mode="dark">
          <div className="h-full" style={{ background: "#141B34" }}>
            {sideNav}
          </div>
        </Theme>
      ) : designStyle === "luxe" ? (
        <Theme theme={luxeTheme} mode="dark">
          <div className="h-full" style={{ background: "#141110" }}>
            {sideNav}
          </div>
        </Theme>
      ) : designStyle === "aurora" ? (
        <Theme theme={auroraTheme} mode="dark">
          <div className="h-full" style={{ background: "#070B14" }}>
            {sideNav}
          </div>
        </Theme>
      ) : designStyle === "precision" ? (
        <Theme theme={precisionTheme} mode="dark">
          <div className="h-full" style={{ background: "#050506" }}>
            {sideNav}
          </div>
        </Theme>
      ) : designStyle === "console" ? (
        <Theme theme={consoleSidebarTheme} mode="dark">
          <div className="h-full" style={{ background: "#0F0F0F" }}>
            {sideNav}
          </div>
        </Theme>
      ) : (
        sideNav
      );

    return (
      <AppShell sideNav={themedSideNav} topNav={topNav} contentPadding={0}>
        <div className="mx-auto w-full max-w-[1200px] px-4 py-6 md:px-6">
          {children}
        </div>
      </AppShell>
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
