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
  CalendarDays,
  Check,
  ChevronsLeftRight,
  FileText,
  Gauge,
  Home,
  LayoutGrid,
  LogOut,
  Menu,
  MessagesSquare,
  Mic,
  Send,
  Sparkles,
  Target,
  Trophy,
  User as UserIcon,
  UserRound,
  X,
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

// clay student shell: floating sidebar from the figma home frame (66:2)
// white puffy panel inset 24px, collapses to an icon rail
const clayShadow =
  "inset 6px 6px 12px rgba(255,255,255,0.7), inset -6px -6px 12px rgba(43,33,69,0.08), 12px 16px 24px rgba(90,70,180,0.18)";
const clayDeepShadow =
  "inset 6px 6px 12px rgba(255,255,255,0.35), inset -6px -6px 12px rgba(0,0,0,0.18), 12px 16px 24px rgba(90,70,180,0.28)";
const claySmallShadow =
  "inset 3px 3px 6px rgba(255,255,255,0.7), inset -3px -3px 6px rgba(43,33,69,0.08), 4px 6px 10px rgba(90,70,180,0.16)";
const fredoka = "var(--font-fredoka), sans-serif";

const clayNav = [
  {
    title: "Journey",
    items: [
      { href: "/student", label: "Home", icon: Home },
      { href: "/student/drives", label: "Company drives", icon: LayoutGrid },
      { href: "/student/applications", label: "Applications", icon: Send },
      { href: "/student/offers", label: "Offers", icon: Trophy },
    ],
  },
  {
    title: "Grow",
    items: [
      { href: "/student/prepare", label: "Prepare", icon: Sparkles },
      { href: "/student/study-plan", label: "Study Plan", icon: CalendarDays },
      { href: "/student/resume-builder", label: "Resume Builder", icon: FileText },
      { href: "/student/ats-checker", label: "ATS Checker", icon: Target },
      { href: "/student/mock-interview", label: "Mock Interview", icon: Mic },
    ],
  },
  {
    title: "Account",
    items: [{ href: "/student/profile", label: "Profile", icon: UserIcon }],
  },
];

// profile completeness counts the same fields as the home orb
const strengthNeeded = [
  "roll_number",
  "department",
  "batch",
  "cgpa",
  "tenth_percent",
  "twelfth_percent",
  "resume",
];
const strengthOptional = ["phone", "skills"];

function initialsOf(name: string) {
  const parts = name.split(" ").filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function ClayStudentShell({
  user,
  pathname,
  unread,
  logout,
  children,
}: {
  user: User;
  pathname: string;
  unread: number;
  logout: () => void;
  children: ReactNode;
}) {
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [strength, setStrength] = useState<{ done: number; total: number } | null>(null);

  // remember the rail choice in this browser
  useEffect(() => {
    setCollapsed(localStorage.getItem("pp-rail") === "1");
  }, []);

  function toggleRail() {
    setCollapsed((prev) => {
      localStorage.setItem("pp-rail", prev ? "0" : "1");
      return !prev;
    });
  }

  // close the mobile drawer when the page changes
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // profile strength for the sidebar card (silent fail hides it)
  useEffect(() => {
    let alive = true;
    Promise.allSettled([
      get<{ missing_fields: string[] }>("/student/home"),
      get<{ skills: { id: string }[] }>("/student/profile"),
    ]).then(([homeRes, profileRes]) => {
      if (!alive || homeRes.status !== "fulfilled") return;
      const missing = new Set(homeRes.value.missing_fields);
      const skillCount =
        profileRes.status === "fulfilled" ? profileRes.value.skills.length : 0;
      if (skillCount === 0) missing.add("skills");
      const done =
        strengthNeeded.filter((k) => !missing.has(k)).length +
        strengthOptional.filter((k) => !missing.has(k)).length;
      setStrength({ done, total: strengthNeeded.length + strengthOptional.length });
    });
    return () => {
      alive = false;
    };
  }, [pathname]);

  const strengthPct =
    strength && strength.total > 0 ? Math.round((strength.done / strength.total) * 100) : 0;
  const strengthFull = strength !== null && strength.done === strength.total;

  function navRow(item: (typeof clayNav)[number]["items"][number], rail: boolean) {
    const active = isActive(pathname, item.href);
    const IconComp = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        title={rail ? item.label : undefined}
        aria-label={rail ? item.label : undefined}
        aria-current={active ? "page" : undefined}
        className="clay-nav-row"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          margin: rail ? "0 auto" : "0 16px",
          width: rail ? 52 : undefined,
          paddingLeft: rail ? 8 : 8,
          borderRadius: 999,
          textDecoration: "none",
          background: active ? "#6A45E8" : "transparent",
          boxShadow: active ? clayDeepShadow : "none",
          color: active ? "#FFFFFF" : "#2B2145",
          fontFamily: active ? fredoka : undefined,
          fontWeight: active ? 600 : 400,
          fontSize: active ? 16 : 15,
        }}
      >
        <span
          aria-hidden
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 36,
            height: 36,
            flexShrink: 0,
            borderRadius: "50%",
            background: active ? "#FFFFFF" : "#F1EDFF",
            boxShadow: active ? "none" : claySmallShadow,
            color: "#6A45E8",
          }}
        >
          <IconComp size={17} strokeWidth={2.2} />
        </span>
        {!rail && <span>{item.label}</span>}
      </Link>
    );
  }

  // sidebar column: brand stays put, nav scrolls in the middle, card pinned below
  function sidebarBody(rail: boolean, inDrawer: boolean) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
        }}
      >
        {/* brand + collapse chevron */}
        <div className="clay-sb-brand" style={{ position: "relative", flexShrink: 0 }}>
          {!rail && (
            <>
              <p
                style={{
                  fontFamily: fredoka,
                  fontWeight: 600,
                  fontSize: 25,
                  lineHeight: 1.15,
                  color: "#2B2145",
                }}
              >
                PlacePath
              </p>
              <p className="clay-sb-caption" style={{ fontSize: 13, color: "#655691", marginTop: 4 }}>
                Campus Placements
              </p>
            </>
          )}
          {inDrawer ? (
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setDrawerOpen(false)}
              className="clay-sb-chev"
              style={{
                position: "absolute",
                right: 16,
                width: 44,
                height: 44,
                borderRadius: 999,
                border: "none",
                background: "#F1EDFF",
                boxShadow: claySmallShadow,
                color: "#5F3FE0",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={18} />
            </button>
          ) : (
            <button
              type="button"
              aria-label={rail ? "Expand sidebar" : "Collapse sidebar"}
              onClick={toggleRail}
              className={rail ? undefined : "clay-sb-chev"}
              style={{
                position: rail ? "static" : "absolute",
                right: 24,
                margin: rail ? "0 auto" : undefined,
                width: 46,
                height: 34,
                borderRadius: 999,
                border: "none",
                background: "#F1EDFF",
                boxShadow: claySmallShadow,
                color: "#5F3FE0",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ChevronsLeftRight size={16} strokeWidth={2.4} />
            </button>
          )}
        </div>

        {/* nav sections: this middle region scrolls on short screens */}
        <nav className="clay-sb-nav" aria-label="Student">
          {clayNav.map((section, si) => (
            <div
              key={section.title}
              className={si === 0 ? "clay-sb-section clay-sb-section-first" : "clay-sb-section"}
            >
              {!rail && (
                <p
                  style={{
                    padding: "0 24px",
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: "0.06em",
                    color: "#655691",
                    textTransform: "uppercase",
                  }}
                >
                  {section.title}
                </p>
              )}
              <div className={rail ? "clay-sb-items clay-sb-items-rail" : "clay-sb-items"}>
                {section.items.map((item) => navRow(item, rail))}
              </div>
            </div>
          ))}
        </nav>

        {/* profile strength card: always pinned to the bottom */}
        {strength &&
          (rail ? (
            <div className="clay-sb-railcheck">
              <span
                title={`Profile strength: ${strength.done} of ${strength.total} ready`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  background: strengthFull
                    ? "radial-gradient(circle at 32% 26%, #C9F5E0, #5FD3A5 55%, #2FA97C)"
                    : "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 55%, #5F3FE0)",
                  boxShadow:
                    "inset 5px 5px 9px rgba(255,255,255,0.45), inset -5px -5px 9px rgba(0,0,0,0.16), 6px 8px 14px rgba(90,70,180,0.3)",
                  color: "#FFFFFF",
                }}
              >
                <Check size={20} strokeWidth={3} />
              </span>
            </div>
          ) : (
            <div className="clay-sb-cardwrap">
              <div
                className="clay-sb-card"
                style={{
                  background: "#F1EDFF",
                  borderRadius: 32,
                  boxShadow: clayShadow,
                }}
              >
                <div className="clay-sb-cardhead">
                  <span
                    aria-hidden
                    className="clay-sb-check"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      borderRadius: "50%",
                      background: strengthFull
                        ? "radial-gradient(circle at 32% 26%, #E4FAF0, #9BE8C8 55%, #5FD3A5)"
                        : "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 55%, #5F3FE0)",
                      boxShadow:
                        "inset 5px 5px 9px rgba(255,255,255,0.45), inset -5px -5px 9px rgba(0,0,0,0.16), 6px 8px 14px rgba(90,70,180,0.3)",
                      color: strengthFull ? "#14532D" : "#FFFFFF",
                    }}
                  >
                    <Check size={20} strokeWidth={3} />
                  </span>
                  <div>
                    <p
                      className="clay-sb-cardtitle"
                      style={{
                        fontFamily: fredoka,
                        fontWeight: 600,
                        color: "#2B2145",
                      }}
                    >
                      Profile strength
                    </p>
                    <p style={{ fontSize: 13.5, color: "#655691", marginTop: 5 }}>
                      {strength.done} of {strength.total} ready
                    </p>
                  </div>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={strength.done}
                  aria-valuemin={0}
                  aria-valuemax={strength.total}
                  aria-label="Profile strength"
                  className="clay-sb-bar"
                  style={{
                    height: 14,
                    borderRadius: 999,
                    background: "#EAE4FF",
                    boxShadow: "inset 3px 3px 6px rgba(43,33,69,0.08)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${strengthPct}%`,
                      height: "100%",
                      borderRadius: 999,
                      background: "#6A45E8",
                      transition: "width .6s cubic-bezier(0.34,1.56,0.64,1)",
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
      </div>
    );
  }

  const bellButton = (
    <span style={{ position: "relative", display: "inline-flex" }}>
      <button
        type="button"
        aria-label="Notifications"
        onClick={() => router.push("/student/notifications")}
        style={{
          width: 44,
          height: 44,
          borderRadius: "50%",
          border: "none",
          background: "transparent",
          color: "#2B2145",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Bell size={20} />
      </button>
      {unread > 0 && (
        <span
          aria-hidden
          style={{
            position: "absolute",
            right: 2,
            top: 2,
            minWidth: 18,
            height: 18,
            padding: "0 5px",
            borderRadius: 999,
            background: "#DC2626",
            color: "#FFFFFF",
            fontSize: 11,
            fontWeight: 700,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {unread}
        </span>
      )}
    </span>
  );

  const avatarCircle = (
    <span
      aria-hidden
      title={user.full_name}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: 36,
        height: 36,
        borderRadius: "50%",
        background: "#EAE4FF",
        boxShadow: claySmallShadow,
        color: "#5F3FE0",
        fontFamily: fredoka,
        fontWeight: 600,
        fontSize: 13,
      }}
    >
      {initialsOf(user.full_name)}
    </span>
  );

  return (
    <div style={{ background: "#F3F0FF", minHeight: "100vh", color: "#2B2145" }}>
      <style>{`
        .clay-nav-row { height: 48px; transition: background .15s ease; }
        .clay-nav-row:hover { background: #F1EDFF; }
        .clay-nav-row[aria-current="page"]:hover { background: #6A45E8; }

        /* sidebar regions: brand fixed, nav scrolls, card pinned */
        .clay-sb-brand { padding: 22px 24px 0; }
        .clay-sb-chev { top: 22px; }
        .clay-sb-nav {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          overscroll-behavior: contain;
          padding-bottom: 8px;
          scrollbar-width: thin;
          scrollbar-color: #C9B8FF transparent;
        }
        .clay-sb-nav::-webkit-scrollbar { width: 6px; }
        .clay-sb-nav::-webkit-scrollbar-thumb { background: #C9B8FF; border-radius: 999px; }
        .clay-sb-nav::-webkit-scrollbar-thumb:hover { background: #A78BFA; }
        .clay-sb-nav::-webkit-scrollbar-track { background: transparent; }
        .clay-sb-section { margin-top: 32px; }
        .clay-sb-section-first { margin-top: 40px; }
        .clay-sb-items { display: flex; flex-direction: column; gap: 10px; margin-top: 8px; }
        .clay-sb-items-rail { margin-top: 0; }
        .clay-sb-cardwrap { flex-shrink: 0; margin: 0 16px; padding: 24px 0 20px; }
        .clay-sb-card { padding: 24px 20px 28px; min-height: 196px; }
        .clay-sb-cardhead { display: flex; flex-direction: column; }
        .clay-sb-check { width: 44px; height: 44px; }
        .clay-sb-cardtitle { font-size: 17px; margin-top: 12px; }
        .clay-sb-bar { margin-top: 12px; }
        .clay-sb-railcheck { flex-shrink: 0; display: flex; justify-content: center; padding: 24px 0 20px; }
        .clay-topcluster { margin-bottom: 16px; }

        /* shorter screens: gentle squeeze so everything still fits */
        @media (max-height: 1080px) {
          .clay-sb-brand { padding-top: 14px; }
          .clay-sb-chev { top: 14px; }
          .clay-sb-nav { padding-bottom: 4px; }
          .clay-sb-section { margin-top: 14px; }
          .clay-sb-section-first { margin-top: 16px; }
          .clay-sb-items { gap: 5px; margin-top: 6px; }
          .clay-nav-row { height: 44px; }
          .clay-sb-cardwrap { padding: 14px 0 14px; }
          .clay-sb-card { padding: 18px 20px 20px; min-height: 0; }
          .clay-sb-cardtitle { margin-top: 10px; }
          .clay-sb-railcheck { padding: 14px 0 14px; }
        }

        /* short laptop screens: card goes compact so nothing scrolls */
        @media (max-height: 880px) {
          .clay-sb-brand { padding-top: 10px; }
          .clay-sb-chev { top: 10px; }
          .clay-sb-caption { display: none; }
          .clay-sb-section { margin-top: 10px; }
          .clay-sb-section-first { margin-top: 12px; }
          .clay-sb-items { gap: 3px; margin-top: 4px; }
          .clay-sb-cardwrap { padding: 8px 0 10px; }
          .clay-sb-card { padding: 14px 16px 16px; }
          .clay-sb-cardhead { flex-direction: row; align-items: center; gap: 12px; }
          .clay-sb-check { width: 36px; height: 36px; }
          .clay-sb-cardtitle { font-size: 15px; margin-top: 0; }
          .clay-sb-bar { margin-top: 10px; }
          .clay-sb-railcheck { padding: 10px 0 12px; }
          .clay-topcluster { margin-bottom: 10px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .clay-nav-row { transition: none !important; }
        }
      `}</style>

      {/* desktop floating sidebar */}
      <aside
        className="hidden lg:block"
        style={{
          position: "fixed",
          left: 24,
          top: 24,
          bottom: 24,
          width: collapsed ? 76 : 248,
          background: "#FFFFFF",
          borderRadius: 36,
          boxShadow: clayShadow,
          overflow: "hidden",
          zIndex: 30,
          transition: "width .25s cubic-bezier(0.34,1.56,0.64,1)",
        }}
      >
        {sidebarBody(collapsed, false)}
      </aside>

      {/* mobile drawer */}
      {drawerOpen && (
        <div className="lg:hidden" style={{ position: "fixed", inset: 0, zIndex: 50 }}>
          <div
            aria-hidden
            onClick={() => setDrawerOpen(false)}
            style={{ position: "absolute", inset: 0, background: "rgba(43,33,69,0.35)" }}
          />
          <aside
            style={{
              position: "absolute",
              left: 12,
              top: 12,
              bottom: 12,
              width: 272,
              background: "#FFFFFF",
              borderRadius: 36,
              boxShadow: clayShadow,
              overflow: "hidden",
            }}
          >
            {sidebarBody(false, true)}
          </aside>
        </div>
      )}

      {/* mobile top bar */}
      <header
        className="flex lg:hidden"
        style={{
          position: "sticky",
          top: 12,
          zIndex: 40,
          margin: "12px 12px 0",
          background: "#FFFFFF",
          borderRadius: 999,
          boxShadow: clayShadow,
          alignItems: "center",
          gap: 4,
          padding: "4px 8px",
        }}
      >
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setDrawerOpen(true)}
          style={{
            width: 44,
            height: 44,
            borderRadius: "50%",
            border: "none",
            background: "transparent",
            color: "#2B2145",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Menu size={20} />
        </button>
        <span style={{ fontFamily: fredoka, fontWeight: 600, fontSize: 19, flex: 1 }}>
          PlacePath
        </span>
        {bellButton}
        {avatarCircle}
        <button
          type="button"
          aria-label="Log out"
          onClick={logout}
          style={{
            width: 44,
            height: 44,
            borderRadius: "50%",
            border: "none",
            background: "transparent",
            color: "#2B2145",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <LogOut size={19} />
        </button>
      </header>

      {/* main column */}
      <main
        className="clay-main"
        style={{
          padding: "24px 24px 48px",
          transition: "margin-left .25s cubic-bezier(0.34,1.56,0.64,1)",
        }}
      >
        <style>{`
          @media (min-width: 1024px) {
            .clay-main { margin-left: ${collapsed ? 124 : 296}px; }
          }
        `}</style>
        <div style={{ maxWidth: 1120, margin: "0 auto" }}>
          {/* top-right cluster: bell, avatar, logout (design has no topbar) */}
          <div
            className="clay-topcluster hidden lg:flex"
            style={{ justifyContent: "flex-end" }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                background: "#FFFFFF",
                borderRadius: 999,
                boxShadow: clayShadow,
                padding: "4px 6px",
              }}
            >
              {bellButton}
              {avatarCircle}
              <button
                type="button"
                onClick={logout}
                style={{
                  minHeight: 44,
                  padding: "0 14px",
                  borderRadius: 999,
                  border: "none",
                  background: "transparent",
                  color: "#2B2145",
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Log out
              </button>
            </div>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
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
  const designStyle = useDesignStyle();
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

  // clay (the live design): floating sidebar from the figma home frame
  if (role === "STUDENT" && designStyle === "clay") {
    return (
      <ClayStudentShell user={user} pathname={pathname} unread={unread} logout={logout}>
        {children}
      </ClayStudentShell>
    );
  }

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

    // nav row height comes from the theme size token (44px in clay)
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
                className="min-h-11 min-w-11"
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
            <Button
              label="Log out"
              variant="ghost"
              size="sm"
              className="min-h-11 min-w-11"
              onClick={logout}
            />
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
            className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-white/80 hover:text-white"
          >
            Log out
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 md:ml-64">
        <header className="sticky top-0 z-10 border-b border-border bg-surface md:hidden">
          <div className="flex items-center justify-between px-5 py-3">
            <Logo />
            <button
              onClick={logout}
              className="inline-flex min-h-11 items-center text-sm font-medium text-muted"
            >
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
