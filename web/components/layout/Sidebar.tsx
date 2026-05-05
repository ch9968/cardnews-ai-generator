"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  GridIcon,
  HistoryIcon,
  SettingsIcon,
  LogoutIcon,
} from "@/components/icons";
import { signOut } from "@/lib/actions/auth";
import type { UserProfile } from "@/types";

interface SidebarProps {
  user: UserProfile;
}

const navItems = [
  { id: "dashboard", href: "/dashboard", Icon: GridIcon, label: "대시보드" },
  { id: "history", href: "/history", Icon: HistoryIcon, label: "히스토리" },
];

const bottomItems = [
  { id: "settings", href: "/settings", Icon: SettingsIcon, label: "설정" },
];

export function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className="w-[240px] min-h-screen bg-white flex flex-col py-6 px-4"
      style={{ borderRight: "1px solid #E8E8ED" }}
    >
      {/* 로고 */}
      <div className="flex items-center gap-2.5 px-3 py-1.5 mb-7">
        <div
          className="w-8 h-8 rounded-[9px] flex items-center justify-center text-[15px] font-extrabold text-white shrink-0"
          style={{ background: "linear-gradient(135deg, #3182F6, #5B9BF8)" }}
        >
          C
        </div>
        <div>
          <div className="text-[15px] font-bold" style={{ color: "#191F28" }}>
            CardNews AI
          </div>
          <div className="text-[11px]" style={{ color: "#B0B8C1" }}>
            by Autofliq
          </div>
        </div>
      </div>

      {/* 상단 네비 */}
      <nav className="flex flex-col gap-0.5">
        {navItems.map(({ id, href, Icon, label }) => {
          const isActive = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={id}
              href={href}
              className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[10px] text-[14px] transition-colors"
              style={{
                background: isActive ? "#EBF4FF" : "transparent",
                color: isActive ? "#3182F6" : "#4E5968",
                fontWeight: isActive ? 600 : 500,
              }}
            >
              <Icon />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="flex-1" />

      {/* 하단 네비 */}
      <nav className="flex flex-col gap-0.5 mb-2">
        {bottomItems.map(({ id, href, Icon, label }) => {
          const isActive = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={id}
              href={href}
              className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[10px] text-[14px] transition-colors"
              style={{
                background: isActive ? "#EBF4FF" : "transparent",
                color: isActive ? "#3182F6" : "#4E5968",
                fontWeight: isActive ? 600 : 500,
              }}
            >
              <Icon />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* 유저 정보 */}
      <div
        className="flex items-center gap-2.5 px-3.5 py-3 mt-1"
        style={{ borderTop: "1px solid #F0F0F5" }}
      >
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-bold shrink-0"
          style={{ background: "#EBF4FF", color: "#3182F6" }}
        >
          {user.full_name?.[0]?.toUpperCase() ?? user.email[0]?.toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <div
            className="text-[13px] font-semibold truncate"
            style={{ color: "#191F28" }}
          >
            {user.full_name ?? "사용자"}
          </div>
          <div className="text-[11px] truncate" style={{ color: "#B0B8C1" }}>
            {user.email}
          </div>
        </div>
        <form action={signOut}>
          <button
            type="submit"
            className="flex items-center cursor-pointer transition-colors"
            style={{ color: "#B0B8C1" }}
          >
            <LogoutIcon />
          </button>
        </form>
      </div>
    </aside>
  );
}
