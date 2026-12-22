// app shell: students get the top navigation from the figma wireframes,
// dept and company keep the sidebar
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { useAuth, User, roleHome } from "@/lib/auth";
import { get } from "@/lib/api";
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
import { PageSkeleton } from "./page-skeleton";

import {
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  CalendarCheck,
  CalendarDays,
  Check,
  ChevronsLeftRight,
  FileText,
  Gauge,
  Home,
  Layers,
  LayoutGrid,
  ListChecks,
  LogOut,
  Menu,
  MessagesSquare,
  Mic,
  MoreHorizontal,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Upload,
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

// admin hi-fi nav (figma 05 Hi-fi — Admin, dashboard 94:1901):
// Dashboard, Company drives, Companies, Imports, Masters, Prepare, Audit, Admin
const deptNav = [
  { href: "/dept", label: "Dashboard", icon: Home },
  { href: "/dept/drives", label: "Company drives", icon: Briefcase },
  { href: "/dept/companies", label: "Companies", icon: Building2 },
  { href: "/dept/imports", label: "Imports", icon: Upload },
  { href: "/dept/masters", label: "Masters", icon: Layers },
  { href: "/dept/prepare", label: "Prepare", icon: BookOpen },
  { href: "/dept/audit", label: "Audit", icon: ListChecks },
];

const companyNav = [
  { href: "/company", label: "Dashboard", icon: Home },
  { href: "/company/drives", label: "My drives", icon: Briefcase },
];

// admin can do everything dept and company can (single college, no picker)
const adminSections = [
  {
    title: "Placement cell",
    items: [
      ...deptNav,
      { href: "/admin", label: "Admin", icon: ShieldCheck },
    ],
  },
  {
    title: "Company view",
    items: companyNav.map((item) => ({
      ...item,
      label: item.href === "/company" ? "Company dashboard" : "Company drives",
    })),
  },
];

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

  // home hint pill can open the drawer too
  useEffect(() => {
    const open = () => setDrawerOpen(true);
    window.addEventListener("placepath:open-menu", open);
    return () => window.removeEventListener("placepath:open-menu", open);
  }, []);

  // drawer feels modal: escape closes it, page behind stays still
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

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

  function navRow(item: (typeof clayNav)[number]["items"][number], rail: boolean, inDrawer = false) {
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
          height: 48,
          margin: rail ? "0 auto" : "0 16px",
          width: rail ? 52 : undefined,
          paddingLeft: rail ? 8 : 8,
          borderRadius: 999,
          textDecoration: "none",
          background: active ? "#6A45E8" : "transparent",
          boxShadow: active ? clayDeepShadow : "none",
          color: active ? "#FFFFFF" : "#2B2145",
          fontFamily: active ? fredoka : undefined,
          fontWeight: active || inDrawer ? 600 : 400,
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

  function sidebarBody(rail: boolean, inDrawer: boolean) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          overflowY: "auto",
          paddingBottom: 20,
        }}
      >
        {/* brand + collapse chevron */}
        <div style={{ position: "relative", padding: "22px 24px 0" }}>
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
              <p style={{ fontSize: 13, color: "#655691", marginTop: 4 }}>
                Campus Placements
              </p>
            </>
          )}
          {inDrawer ? (
            <button
              type="button"
              aria-label="Close menu"
              autoFocus
              onClick={() => setDrawerOpen(false)}
              style={{
                position: "absolute",
                right: 16,
                top: 18,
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
              style={{
                position: rail ? "static" : "absolute",
                right: 24,
                top: 22,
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

        {/* nav sections */}
        {clayNav.map((section, si) => (
          <div key={section.title} style={{ marginTop: inDrawer ? [30, 20, 12][si] : si === 0 ? 40 : 32 }}>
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
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: inDrawer ? 4 : 10,
                marginTop: rail ? 0 : inDrawer ? (si === 0 ? 10 : 16) : 8,
              }}
            >
              {section.items.map((item) => navRow(item, rail, inDrawer))}
            </div>
          </div>
        ))}

        {/* profile strength card */}
        {strength && inDrawer ? (
          <div style={{ marginTop: "auto", marginLeft: 16, marginRight: 16, paddingTop: 24 }}>
            <Link
              href="/student/profile"
              onClick={() => setDrawerOpen(false)}
              style={{
                display: "block",
                background: "#F1EDFF",
                borderRadius: 32,
                boxShadow: clayShadow,
                padding: "20px 10px 20px 20px",
                minHeight: 164,
                color: "#2B2145",
                textDecoration: "none",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <span
                  aria-hidden
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 56,
                    height: 56,
                    flexShrink: 0,
                    borderRadius: "50%",
                    background: strengthFull
                      ? "radial-gradient(circle at 32% 26%, #C9F5E0, #5FD3A5 55%, #2FA97C)"
                      : "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 55%, #5F3FE0)",
                    boxShadow:
                      "inset 5px 5px 9px rgba(255,255,255,0.45), inset -5px -5px 9px rgba(0,0,0,0.16), 6px 8px 14px rgba(90,70,180,0.3)",
                    color: "#FFFFFF",
                  }}
                >
                  <Check size={24} strokeWidth={3} />
                </span>
                <span>
                  <span
                    style={{
                      display: "block",
                      fontFamily: fredoka,
                      fontWeight: 600,
                      fontSize: 17,
                      lineHeight: "22px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Profile strength
                  </span>
                  <span style={{ display: "block", fontSize: 13.5, color: "#655691", marginTop: 6 }}>
                    {strength.done} of {strength.total} ready
                  </span>
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={strength.done}
                aria-valuemin={0}
                aria-valuemax={strength.total}
                aria-label="Profile strength"
                style={{
                  marginTop: 22,
                  height: 12,
                  borderRadius: 999,
                  background: "#EAE4FF",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${strengthPct}%`,
                    height: "100%",
                    borderRadius: 999,
                    background: "#6A45E8",
                  }}
                />
              </div>
              <span
                style={{
                  display: "block",
                  marginTop: 12,
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#5F3FE0",
                }}
              >
                {strengthFull ? "Ready to apply" : "Complete your profile"}
              </span>
            </Link>
          </div>
        ) : strength &&
          (rail ? (
            <div style={{ marginTop: "auto", display: "flex", justifyContent: "center", paddingTop: 24 }}>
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
            <div
              style={{
                marginTop: "auto",
                marginLeft: 16,
                marginRight: 16,
                paddingTop: 24,
              }}
            >
              <div
                style={{
                  background: "#F1EDFF",
                  borderRadius: 32,
                  boxShadow: clayShadow,
                  padding: "24px 20px 28px",
                  minHeight: 196,
                }}
              >
                <span
                  aria-hidden
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 44,
                    height: 44,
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
                <p
                  style={{
                    fontFamily: fredoka,
                    fontWeight: 600,
                    fontSize: 17,
                    color: "#2B2145",
                    marginTop: 12,
                  }}
                >
                  Profile strength
                </p>
                <p style={{ fontSize: 13.5, color: "#655691", marginTop: 5 }}>
                  {strength.done} of {strength.total} ready
                </p>
                <div
                  role="progressbar"
                  aria-valuenow={strength.done}
                  aria-valuemin={0}
                  aria-valuemax={strength.total}
                  aria-label="Profile strength"
                  style={{
                    marginTop: 12,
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
        <Bell size={22} />
      </button>
      {unread > 0 && (
        <span
          aria-hidden
          style={{
            position: "absolute",
            right: -3,
            top: 0,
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
        .clay-nav-row { transition: background .15s ease; }
        .clay-nav-row:hover { background: #F1EDFF; }
        .clay-nav-row[aria-current="page"]:hover { background: #6A45E8; }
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
            role="dialog"
            aria-modal="true"
            aria-label="Student menu"
            style={{
              position: "absolute",
              left: 12,
              top: 12,
              bottom: 12,
              width: 272,
              background: "#FFFFFF",
              borderRadius: 36,
              boxShadow: clayShadow,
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
          height: 52,
          padding: "0 21px 0 8px",
        }}
      >
        <button
          type="button"
          aria-label="Open menu"
          aria-expanded={drawerOpen}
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
          <Menu size={22} />
        </button>
        <span
          style={{
            fontFamily: fredoka,
            fontWeight: 600,
            fontSize: 19,
            lineHeight: "25px",
            marginLeft: 12,
            flex: 1,
          }}
        >
          PlacePath
        </span>
        {bellButton}
        <span style={{ marginLeft: 11, display: "inline-flex" }}>{avatarCircle}</span>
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
          <LogOut size={22} />
        </button>
      </header>

      {/* main column */}
      <main
        className="clay-main"
        style={{
          transition: "margin-left .25s cubic-bezier(0.34,1.56,0.64,1)",
        }}
      >
        <style>{`
          .clay-main { padding: 24px 20px 124px; }
          @media (min-width: 1024px) {
            .clay-main { margin-left: ${collapsed ? 124 : 296}px; padding: 24px 24px 48px; }
          }
        `}</style>
        <div style={{ maxWidth: 1120, margin: "0 auto" }}>
          {/* top-right cluster: bell, avatar, logout (design has no topbar) */}
          <div
            className="hidden lg:flex"
            style={{ justifyContent: "flex-end", marginBottom: 16 }}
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

// clay admin shell: figma 05 Hi-fi — Admin (dashboard 94:1901 / 94:2109)
// desktop floating sidebar 252 wide at inset 20, content starts x304;
// mobile top bar + bottom nav, More opens the full drawer
function ClayAdminShell({
  user,
  role,
  pathname,
  logout,
  children,
}: {
  user: User;
  role: User["role"];
  pathname: string;
  logout: () => void;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setCollapsed(localStorage.getItem("pp-admin-rail") === "1");
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  function toggleRail() {
    setCollapsed((prev) => {
      localStorage.setItem("pp-admin-rail", prev ? "0" : "1");
      return !prev;
    });
  }

  const sections =
    user.role === "SUPER_ADMIN"
      ? adminSections
      : role === "COMPANY"
        ? [{ title: "Company", items: companyNav }]
        : [{ title: "Placement cell", items: deptNav }];

  const roleLabel =
    user.role === "SUPER_ADMIN"
      ? "Super Admin"
      : user.role === "COLLEGE_DEPARTMENT"
        ? "Placement cell"
        : "Company";

  // mobile bottom nav follows the figma dashboard frame
  const bottomNav =
    role === "COMPANY" && user.role !== "SUPER_ADMIN"
      ? [
          { href: "/company", label: "Home", icon: Home },
          { href: "/company/drives", label: "Drives", icon: Briefcase },
        ]
      : [
          { href: "/dept", label: "Home", icon: Home },
          { href: "/dept/drives", label: "Drives", icon: Briefcase },
          { href: "/dept/companies", label: "Companies", icon: Building2 },
        ];
  const newDriveHref = role === "COMPANY" ? "/company/drives/new" : "/dept/drives/new";

  function navRow(
    item: { href: string; label: string; icon: typeof Home },
    rail: boolean,
  ) {
    const active = isActive(pathname, item.href);
    const IconComp = item.icon;
    return (
      <Link
        key={item.href + item.label}
        href={item.href}
        title={rail ? item.label : undefined}
        aria-label={rail ? item.label : undefined}
        aria-current={active ? "page" : undefined}
        className="clay-nav-row"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          height: 48,
          margin: rail ? "0 auto" : "0 16px",
          width: rail ? 52 : undefined,
          paddingLeft: 8,
          borderRadius: 999,
          textDecoration: "none",
          background: active ? "#6A45E8" : "transparent",
          boxShadow: active ? clayDeepShadow : "none",
          color: active ? "#FFFFFF" : "#2B2145",
          fontFamily: active ? fredoka : undefined,
          fontWeight: active ? 600 : 500,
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

  function sidebarBody(rail: boolean, inDrawer: boolean) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          overflowY: "auto",
          paddingBottom: 20,
        }}
      >
        {/* brand orb + name, collapse chevron like the frame */}
        <div style={{ position: "relative", padding: "24px 24px 0" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span
              aria-hidden
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 44,
                height: 44,
                flexShrink: 0,
                borderRadius: "50%",
                background:
                  "radial-gradient(circle at 32% 26%, #C4B0FF, #7C5CFC 55%, #5F3FE0)",
                boxShadow:
                  "inset 5px 5px 9px rgba(255,255,255,0.45), inset -5px -5px 9px rgba(0,0,0,0.16), 6px 8px 14px rgba(90,70,180,0.3)",
                color: "#FFFFFF",
                fontFamily: fredoka,
                fontWeight: 600,
                fontSize: 19,
              }}
            >
              P
            </span>
            {!rail && (
              <span>
                <span
                  style={{
                    display: "block",
                    fontFamily: fredoka,
                    fontWeight: 600,
                    fontSize: 23,
                    lineHeight: 1.15,
                    color: "#2B2145",
                  }}
                >
                  PlacePath
                </span>
                <span style={{ display: "block", fontSize: 13, color: "#655691" }}>
                  {roleLabel} · Placements
                </span>
              </span>
            )}
          </div>
          {inDrawer ? (
            <button
              type="button"
              aria-label="Close menu"
              autoFocus
              onClick={() => setDrawerOpen(false)}
              style={{
                position: "absolute",
                right: 16,
                top: 24,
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
              style={{
                position: rail ? "static" : "absolute",
                right: 16,
                top: 28,
                margin: rail ? "14px auto 0" : undefined,
                width: 40,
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

        {sections.map((section, si) => (
          <div key={section.title} style={{ marginTop: si === 0 ? 34 : 26 }}>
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
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 10,
                marginTop: rail ? 0 : 10,
              }}
            >
              {section.items.map((item) => navRow(item, rail))}
            </div>
          </div>
        ))}

        {/* user card pinned at the bottom, like the frame */}
        <div style={{ marginTop: "auto", padding: "24px 16px 0" }}>
          {rail ? (
            <button
              type="button"
              aria-label="Log out"
              title="Log out"
              onClick={logout}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 52,
                height: 52,
                margin: "0 auto",
                borderRadius: "50%",
                border: "none",
                background: "#F1EDFF",
                boxShadow: claySmallShadow,
                color: "#5F3FE0",
                cursor: "pointer",
              }}
            >
              <LogOut size={19} />
            </button>
          ) : (
            <div
              style={{
                background: "#F1EDFF",
                borderRadius: 32,
                boxShadow: clayShadow,
                padding: 18,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span
                  aria-hidden
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 44,
                    height: 44,
                    flexShrink: 0,
                    borderRadius: 16,
                    background: "#EAE4FF",
                    boxShadow: claySmallShadow,
                    color: "#5F3FE0",
                    fontFamily: fredoka,
                    fontWeight: 600,
                    fontSize: 15,
                  }}
                >
                  {initialsOf(user.full_name)}
                </span>
                <span style={{ minWidth: 0 }}>
                  <span
                    style={{
                      display: "block",
                      fontWeight: 700,
                      fontSize: 15,
                      color: "#2B2145",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {user.full_name}
                  </span>
                  <span style={{ display: "block", fontSize: 12.5, color: "#655691" }}>
                    {roleLabel}
                  </span>
                </span>
              </div>
              <button
                type="button"
                onClick={logout}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  width: "100%",
                  height: 44,
                  marginTop: 14,
                  borderRadius: 999,
                  border: "none",
                  background: "#FFFFFF",
                  boxShadow: claySmallShadow,
                  color: "#2B2145",
                  fontSize: 14.5,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <LogOut size={16} /> Log out
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: "#F3F0FF", minHeight: "100vh", color: "#2B2145" }}>
      <style>{`
        .clay-nav-row { transition: background .15s ease; }
        .clay-nav-row:hover { background: #F1EDFF; }
        .clay-nav-row[aria-current="page"]:hover { background: #6A45E8; }
        .admin-main { padding: 20px 20px 132px; }
        @media (min-width: 1024px) {
          .admin-main { margin-left: ${collapsed ? 116 : 280}px; padding: 24px 24px 48px; }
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
          left: 20,
          top: 20,
          bottom: 20,
          width: collapsed ? 76 : 252,
          background: "#FFFFFF",
          borderRadius: 36,
          boxShadow: clayShadow,
          zIndex: 30,
          transition: "width .25s cubic-bezier(0.34,1.56,0.64,1)",
        }}
      >
        {sidebarBody(collapsed, false)}
      </aside>

      {/* mobile drawer, opened from top bar or bottom More */}
      {drawerOpen && (
        <div className="lg:hidden" style={{ position: "fixed", inset: 0, zIndex: 50 }}>
          <div
            aria-hidden
            onClick={() => setDrawerOpen(false)}
            style={{ position: "absolute", inset: 0, background: "rgba(43,33,69,0.35)" }}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={`${roleLabel} menu`}
            style={{
              position: "absolute",
              left: 12,
              top: 12,
              bottom: 12,
              width: 280,
              maxWidth: "calc(100vw - 24px)",
              background: "#FFFFFF",
              borderRadius: 36,
              boxShadow: clayShadow,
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
          height: 56,
          padding: "0 12px 0 8px",
        }}
      >
        <button
          type="button"
          aria-label="Open menu"
          aria-expanded={drawerOpen}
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
          <Menu size={22} />
        </button>
        <span style={{ flex: 1, marginLeft: 6, minWidth: 0 }}>
          <span
            style={{
              display: "block",
              fontFamily: fredoka,
              fontWeight: 600,
              fontSize: 19,
              lineHeight: 1.15,
            }}
          >
            PlacePath
          </span>
          <span style={{ display: "block", fontSize: 12, color: "#655691" }}>
            {roleLabel}
          </span>
        </span>
        <span
          aria-hidden
          title={user.full_name}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 40,
            height: 40,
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
          <LogOut size={21} />
        </button>
      </header>

      <main
        className="admin-main"
        style={{ transition: "margin-left .25s cubic-bezier(0.34,1.56,0.64,1)" }}
      >
        {children}
      </main>

      {/* mobile bottom nav from the figma dashboard frame */}
      <nav
        className="flex lg:hidden"
        aria-label={roleLabel}
        style={{
          position: "fixed",
          left: 12,
          right: 12,
          bottom: 12,
          zIndex: 40,
          height: 76,
          background: "#FFFFFF",
          borderRadius: 32,
          boxShadow: clayShadow,
          alignItems: "center",
          justifyContent: "space-around",
          padding: "0 8px",
        }}
      >
        {bottomNav.slice(0, 2).map((item) => {
          const IconComp = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 3,
                minWidth: 64,
                minHeight: 56,
                justifyContent: "center",
                borderRadius: 24,
                background: active ? "#F1EDFF" : "transparent",
                color: active ? "#5F3FE0" : "#655691",
                fontSize: 12,
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              <IconComp size={22} />
              {item.label}
            </Link>
          );
        })}
        <Link
          href={newDriveHref}
          aria-label="New drive"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 2,
            minWidth: 64,
            color: "#5F3FE0",
            fontSize: 12,
            fontWeight: 700,
            textDecoration: "none",
          }}
        >
          <span
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 48,
              height: 48,
              marginTop: -22,
              borderRadius: "50%",
              background: "#6A45E8",
              boxShadow: clayDeepShadow,
              color: "#FFFFFF",
            }}
          >
            <Plus size={24} strokeWidth={2.6} />
          </span>
          New
        </Link>
        {bottomNav.slice(2).map((item) => {
          const IconComp = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 3,
                minWidth: 64,
                minHeight: 56,
                justifyContent: "center",
                borderRadius: 24,
                background: active ? "#F1EDFF" : "transparent",
                color: active ? "#5F3FE0" : "#655691",
                fontSize: 12,
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              <IconComp size={22} />
              {item.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="More sections"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 3,
            minWidth: 64,
            minHeight: 56,
            justifyContent: "center",
            borderRadius: 24,
            border: "none",
            background: "transparent",
            color: "#655691",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          <MoreHorizontal size={22} />
          More
        </button>
      </nav>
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

  // wrong role or logged out: send to your own dashboard, nothing extra
  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.push("/login");
    } else if (user.role !== role) {
      // admin enters dept and company shells too, never the student shell
      const adminOk =
        user.role === "SUPER_ADMIN" && role !== "STUDENT";
      if (!adminOk) {
        router.push(roleHome(user.role));
      }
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
    // shell shape skeleton: nav ki jagah khaali nahi dikhti
    return (
      <div style={{ background: "#F3F0FF", minHeight: "100vh", padding: 20 }} role="status" aria-busy="true" aria-label="Loading">
        <span className="sr-only">Loading…</span>
        <div style={{ display: "flex", gap: 20 }}>
          <div className="hidden lg:block" style={{ width: 252, height: "calc(100vh - 40px)", background: "#FFFFFF", borderRadius: 36, boxShadow: clayShadow, padding: 24 }}>
            <div style={{ width: 150, height: 30, borderRadius: 999, background: "#EAE4FF" }} />
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} style={{ width: "85%", height: 44, borderRadius: 999, background: "#F1EDFF", marginTop: 18 }} />
            ))}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <PageSkeleton />
          </div>
        </div>
      </div>
    );
  }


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

  // dept, company and admin: clay shell from the figma admin hi-fi
  return (
    <ClayAdminShell user={user} role={role} pathname={pathname} logout={logout}>
      {children}
    </ClayAdminShell>
  );
}
