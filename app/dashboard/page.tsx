"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard, FilePlus, FileText, Search as SearchIcon,
  Package, Bell, Settings, LogOut, TrendingUp, TrendingDown,
  ChevronDown, X, Menu, ShoppingBag, Check,
  MessageSquare, Eye, Edit2, Trash2, Zap,
  AlertCircle, CheckCircle2, ArrowUpRight, Users
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Post {
  id: string;
  title: string;
  description: string;
  budget: number;
  status: "active" | "closed" | "open";
  created_at: string;
  user_id: string;
  offer_count?: number;
}

interface Offer {
  id: string;
  post_id: string;
  seller_id: string;
  price: number;
  message: string;
  status: "pending" | "accepted" | "rejected";
  created_at: string;
  posts?: { title: string };
}

interface Notification {
  id: string;
  user_id: string;
  text: string;
  type: "offer" | "accepted" | "closed" | "alert";
  read: boolean;
  created_at: string;
}

interface Activity {
  id: string;
  text: string;
  time: string;
  type: "post" | "offer" | "deal" | "alert";
}

interface Stats {
  totalPosts: number;
  activeDeals: number;
  closedDeals: number;
  totalOffers: number;
  unreadNotifs: number;
  acceptedOffers: number;
}

// ─── Nav ──────────────────────────────────────────────────────────────────────

const NAV_ITEMS = [
  { icon: <LayoutDashboard size={18} />, label: "Dashboard", key: "dashboard", route: "/dashboard" },
  { icon: <FilePlus size={18} />, label: "Create Post", key: "create", route: "/create-post" },
  { icon: <FileText size={18} />, label: "My Posts", key: "posts", route: "/my-posts" },
  { icon: <SearchIcon size={18} />, label: "Browse Posts", key: "browse", route: "/posts" },
  { icon: <Package size={18} />, label: "My Offers", key: "offers", route: "/my-offers" },
  { icon: <Bell size={18} />, label: "Notifications", key: "notifications", route: "/notifications" },
  { icon: <Settings size={18} />, label: "Settings", key: "settings", route: "/settings" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

function formatINR(n: number): string {
  return "₹" + n.toLocaleString("en-IN");
}

// ─── Status Badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; color: string; label: string }> = {
    active:   { bg: "rgba(0,200,100,0.12)", color: "#00c864", label: "Active" },
    open:     { bg: "rgba(0,200,100,0.12)", color: "#00c864", label: "Open" },
    closed:   { bg: "rgba(150,150,150,0.12)", color: "#888", label: "Closed" },
    pending:  { bg: "rgba(220,160,0,0.12)", color: "#dca000", label: "Pending" },
    accepted: { bg: "rgba(0,200,100,0.12)", color: "#00c864", label: "Accepted" },
    rejected: { bg: "rgba(220,0,0,0.12)", color: "#dc0000", label: "Rejected" },
  };
  const s = map[status] || map.pending;
  return (
    <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", padding: "3px 10px", borderRadius: 20, background: s.bg, color: s.color }}>
      {s.label}
    </span>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function Skeleton({ w = "100%", h = 16, radius = 6 }: { w?: string | number; h?: number; radius?: number }) {
  return (
    <div style={{
      width: w, height: h, borderRadius: radius,
      background: "linear-gradient(90deg, #141414 25%, #1e1e1e 50%, #141414 75%)",
      backgroundSize: "400px 100%",
      animation: "shimmer 1.4s ease-in-out infinite",
    }} />
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

function Sidebar({ active, setActive, collapsed, setCollapsed, onLogout }: {
  active: string; setActive: (k: string) => void;
  collapsed: boolean; setCollapsed: (v: boolean) => void;
  onLogout: () => void;
}) {
  const router = useRouter();
  const w = collapsed ? 64 : 240;

  const handleNav = (item: typeof NAV_ITEMS[0]) => {
    setActive(item.key);
    router.push(item.route);
  };

  return (
    <aside style={{
      width: w, minHeight: "100vh", background: "#0a0a0a",
      borderRight: "1px solid rgba(255,255,255,0.07)",
      display: "flex", flexDirection: "column",
      transition: "width 0.3s cubic-bezier(.22,1,.36,1)",
      flexShrink: 0, position: "relative", zIndex: 40,
    }}>
      {/* Logo */}
      <div style={{ padding: collapsed ? "22px 0" : "22px 20px", display: "flex", alignItems: "center", gap: 10, borderBottom: "1px solid rgba(255,255,255,0.06)", overflow: "hidden", justifyContent: collapsed ? "center" : "flex-start" }}>
        <div style={{ width: 32, height: 32, background: "#dc0000", borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <ShoppingBag size={16} color="#fff" />
        </div>
        {!collapsed && (
          <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 20, letterSpacing: "0.12em", color: "#fff", whiteSpace: "nowrap" }}>
            BLACK <span style={{ color: "#dc0000" }}>STORE</span>
          </span>
        )}
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: "16px 10px", display: "flex", flexDirection: "column", gap: 4 }}>
        {NAV_ITEMS.map((item) => {
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              onClick={() => handleNav(item)}
              title={collapsed ? item.label : undefined}
              style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: collapsed ? "10px 0" : "10px 14px",
                justifyContent: collapsed ? "center" : "flex-start",
                background: isActive ? "rgba(220,0,0,0.12)" : "transparent",
                border: isActive ? "1px solid rgba(220,0,0,0.2)" : "1px solid transparent",
                borderRadius: 8, cursor: "pointer", width: "100%",
                color: isActive ? "#dc0000" : "rgba(255,255,255,0.5)",
                fontFamily: "'DM Sans', sans-serif", fontSize: 14, fontWeight: isActive ? 600 : 400,
                transition: "all 0.2s ease", whiteSpace: "nowrap", overflow: "hidden",
              }}
              onMouseEnter={e => {
                if (!isActive) {
                  (e.currentTarget as HTMLButtonElement).style.color = "#fff";
                  (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.05)";
                }
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLButtonElement).style.color = isActive ? "#dc0000" : "rgba(255,255,255,0.5)";
                (e.currentTarget as HTMLButtonElement).style.background = isActive ? "rgba(220,0,0,0.12)" : "transparent";
              }}
            >
              <span style={{ flexShrink: 0 }}>{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
              {!collapsed && isActive && <div style={{ marginLeft: "auto", width: 6, height: 6, borderRadius: "50%", background: "#dc0000" }} />}
            </button>
          );
        })}
      </nav>

      {/* Bottom */}
      <div style={{ padding: "12px 10px", borderTop: "1px solid rgba(255,255,255,0.06)", display: "flex", flexDirection: "column", gap: 4 }}>
        <button
          onClick={onLogout}
          style={{
            display: "flex", alignItems: "center", gap: 12, padding: collapsed ? "10px 0" : "10px 14px",
            justifyContent: collapsed ? "center" : "flex-start",
            background: "transparent", border: "1px solid transparent", borderRadius: 8,
            cursor: "pointer", color: "rgba(255,255,255,0.4)", fontFamily: "'DM Sans', sans-serif",
            fontSize: 14, transition: "all 0.2s", width: "100%", whiteSpace: "nowrap",
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = "#dc0000"; (e.currentTarget as HTMLButtonElement).style.background = "rgba(220,0,0,0.08)"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.4)"; (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
        >
          <LogOut size={18} style={{ flexShrink: 0 }} />
          {!collapsed && <span>Logout</span>}
        </button>
        <button
          onClick={() => setCollapsed(!collapsed)}
          style={{
            display: "flex", alignItems: "center", justifyContent: "center",
            padding: "8px", background: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8,
            cursor: "pointer", color: "rgba(255,255,255,0.4)", transition: "all 0.2s", width: "100%",
          }}
          onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = "#fff"; }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.4)"; }}
        >
          <Menu size={16} />
        </button>
      </div>
    </aside>
  );
}

// ─── Navbar ───────────────────────────────────────────────────────────────────

function Navbar({ email, activeSection, unreadCount, onLogout }: {
  email: string; activeSection: string; unreadCount: number; onLogout: () => void;
}) {
  const router = useRouter();
  const [dropOpen, setDropOpen] = useState(false);
  const [search, setSearch] = useState("");
  const name = email.split("@")[0] || "User";
  const initials = name.slice(0, 2).toUpperCase();
  const label = activeSection.charAt(0).toUpperCase() + activeSection.slice(1);

  return (
    <header style={{
      height: 64, background: "rgba(10,10,10,0.95)",
      borderBottom: "1px solid rgba(255,255,255,0.07)",
      display: "flex", alignItems: "center", padding: "0 24px",
      gap: 16, backdropFilter: "blur(12px)",
      position: "sticky", top: 0, zIndex: 30,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
        <span style={{ fontSize: 12, color: "rgba(255,255,255,0.3)", letterSpacing: "0.06em" }}>BLACK STORE</span>
        <span style={{ color: "rgba(255,255,255,0.2)" }}>/</span>
        <span style={{ fontSize: 12, color: "#dc0000", fontWeight: 600, letterSpacing: "0.06em", textTransform: "capitalize" }}>{label}</span>
      </div>

      <div style={{ flex: 1, maxWidth: 360, position: "relative" }}>
        <SearchIcon size={15} style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "rgba(255,255,255,0.25)" }} />
        <input
          placeholder="Search posts, offers…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{
            width: "100%", padding: "9px 12px 9px 36px",
            background: "#161616", border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 8, color: "#fff", fontSize: 13, outline: "none",
            fontFamily: "'DM Sans', sans-serif",
          }}
        />
      </div>

      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ position: "relative" }}>
          <button
            onClick={() => router.push("/notifications")}
            style={{ width: 38, height: 38, borderRadius: 8, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "rgba(255,255,255,0.6)" }}>
            <Bell size={16} />
          </button>
          {unreadCount > 0 && (
            <span style={{ position: "absolute", top: -4, right: -4, width: 18, height: 18, background: "#dc0000", borderRadius: "50%", fontSize: 10, fontWeight: 700, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </div>

        <div style={{ position: "relative" }}>
          <button
            onClick={() => setDropOpen(!dropOpen)}
            style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 10px 6px 6px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10, cursor: "pointer" }}
          >
            <div style={{ width: 28, height: 28, borderRadius: 6, background: "#dc0000", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#fff", fontFamily: "'DM Sans', sans-serif" }}>
              {initials}
            </div>
            <span style={{ fontSize: 13, color: "rgba(255,255,255,0.7)", fontFamily: "'DM Sans', sans-serif", maxWidth: 100, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
            <ChevronDown size={13} color="rgba(255,255,255,0.4)" style={{ transform: dropOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} />
          </button>

          {dropOpen && (
            <div style={{ position: "absolute", right: 0, top: "calc(100% + 8px)", width: 200, background: "#111", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, overflow: "hidden", zIndex: 100, boxShadow: "0 20px 40px rgba(0,0,0,0.6)" }}>
              <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#fff", fontFamily: "'DM Sans', sans-serif" }}>{name}</div>
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", marginTop: 2 }}>{email}</div>
              </div>
              {[
                { icon: <Settings size={14} />, label: "Settings", route: "/settings" },
                { icon: <Users size={14} />, label: "Profile", route: "/profile" },
              ].map(item => (
                <button key={item.label}
                  onClick={() => { router.push(item.route); setDropOpen(false); }}
                  style={{ width: "100%", padding: "10px 14px", display: "flex", alignItems: "center", gap: 10, background: "transparent", border: "none", cursor: "pointer", color: "rgba(255,255,255,0.55)", fontSize: 13, fontFamily: "'DM Sans', sans-serif", textAlign: "left" }}
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.05)"; (e.currentTarget as HTMLButtonElement).style.color = "#fff"; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = "transparent"; (e.currentTarget as HTMLButtonElement).style.color = "rgba(255,255,255,0.55)"; }}>
                  {item.icon} {item.label}
                </button>
              ))}
              <div style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
                <button onClick={onLogout} style={{ width: "100%", padding: "10px 14px", display: "flex", alignItems: "center", gap: 10, background: "transparent", border: "none", cursor: "pointer", color: "#dc0000", fontSize: 13, fontFamily: "'DM Sans', sans-serif", textAlign: "left" }}>
                  <LogOut size={14} /> Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCardItem({ label, value, sub, icon, trend, trendUp, color, index, loading }: {
  label: string; value: string; sub: string; icon: React.ReactNode;
  trend: string; trendUp: boolean; color: string; index: number; loading: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? "#111" : "#0d0d0d",
        border: `1px solid ${hovered ? "rgba(220,0,0,0.3)" : "rgba(255,255,255,0.08)"}`,
        borderRadius: 12, padding: "22px 24px",
        transition: "all 0.25s ease",
        transform: hovered ? "translateY(-3px)" : "translateY(0)",
        boxShadow: hovered ? "0 12px 32px rgba(220,0,0,0.08)" : "none",
        animation: `fadeUp 0.5s ease ${index * 0.1}s both`,
        cursor: "default",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
        <div style={{ width: 40, height: 40, borderRadius: 10, background: color === "#dc0000" ? "rgba(220,0,0,0.12)" : "rgba(255,255,255,0.07)", display: "flex", alignItems: "center", justifyContent: "center", color }}>
          {icon}
        </div>
        <span style={{ fontSize: 11, fontWeight: 600, color: trendUp ? "#00c864" : "#dc0000", display: "flex", alignItems: "center", gap: 3 }}>
          {trendUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
          {trend}
        </span>
      </div>
      {loading
        ? <><Skeleton h={40} w={80} /><Skeleton h={14} w={120} radius={4} /><Skeleton h={12} w={80} radius={4} /></>
        : <>
          <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 40, color: "#fff", lineHeight: 1, letterSpacing: "0.02em" }}>{value}</div>
          <div style={{ fontSize: 13, fontWeight: 600, color: "rgba(255,255,255,0.7)", marginTop: 4, fontFamily: "'DM Sans', sans-serif" }}>{label}</div>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", marginTop: 3, fontFamily: "'DM Sans', sans-serif" }}>{sub}</div>
        </>
      }
    </div>
  );
}

// ─── Post Card ────────────────────────────────────────────────────────────────

function PostCard({ post, onDelete }: { post: Post; onDelete: (id: string) => void }) {
  const router = useRouter();
  const [hovered, setHovered] = useState(false);
  const offerCount = post.offer_count ?? 0;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: hovered ? "#111" : "#0d0d0d",
        border: `1px solid ${hovered ? "rgba(220,0,0,0.25)" : "rgba(255,255,255,0.07)"}`,
        borderRadius: 12, padding: "18px 20px",
        transition: "all 0.25s ease",
        transform: hovered ? "translateY(-2px)" : "translateY(0)",
        boxShadow: hovered ? "0 8px 24px rgba(0,0,0,0.4)" : "none",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
        <div style={{ flex: 1, paddingRight: 12 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: "#fff", lineHeight: 1.4, fontFamily: "'DM Sans', sans-serif", marginBottom: 6 }}>{post.title}</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <StatusBadge status={post.status} />
            <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", background: "rgba(255,255,255,0.06)", padding: "2px 8px", borderRadius: 20 }}>
              {timeAgo(post.created_at)}
            </span>
          </div>
        </div>
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: "#dc0000", fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.05em" }}>{formatINR(post.budget)}</div>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
          <MessageSquare size={13} />
          <span>{offerCount} offer{offerCount !== 1 ? "s" : ""}</span>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {[
            { icon: <Eye size={13} />, label: "View", action: () => router.push(`/posts/${post.id}`) },
            { icon: <Edit2 size={13} />, label: "Edit", action: () => router.push(`/posts/${post.id}/edit`) },
            { icon: <Trash2 size={13} />, label: "Del", action: () => onDelete(post.id), red: true },
          ].map((btn, i) => (
            <button key={i}
              onClick={btn.action}
              style={{ display: "flex", alignItems: "center", gap: 4, padding: "5px 10px", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 6, cursor: "pointer", color: btn.red ? "rgba(220,0,0,0.7)" : "rgba(255,255,255,0.5)", fontSize: 11, fontFamily: "'DM Sans', sans-serif", transition: "all 0.15s" }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = btn.red ? "#dc0000" : "#fff"; (e.currentTarget as HTMLButtonElement).style.borderColor = btn.red ? "rgba(220,0,0,0.4)" : "rgba(255,255,255,0.2)"; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = btn.red ? "rgba(220,0,0,0.7)" : "rgba(255,255,255,0.5)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(255,255,255,0.08)"; }}>
              {btn.icon}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Offer Card ───────────────────────────────────────────────────────────────

function OfferCard({ offer, onAccept, onReject, isOwner }: {
  offer: Offer; onAccept: (id: string) => void; onReject: (id: string) => void; isOwner: boolean;
}) {
  const initials = offer.seller_id.slice(0, 2).toUpperCase();
  return (
    <div style={{ background: "#0d0d0d", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: "16px 18px", transition: "all 0.2s" }}
      onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.borderColor = "rgba(220,0,0,0.2)"; (e.currentTarget as HTMLDivElement).style.background = "#111"; }}
      onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = "rgba(255,255,255,0.07)"; (e.currentTarget as HTMLDivElement).style.background = "#0d0d0d"; }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 8, background: "#dc0000", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#fff", fontFamily: "'DM Sans', sans-serif", flexShrink: 0 }}>
            {initials}
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#fff", fontFamily: "'DM Sans', sans-serif" }}>
              {offer.posts?.title ? offer.posts.title.slice(0, 28) + (offer.posts.title.length > 28 ? "…" : "") : "Offer"}
            </div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", marginTop: 2 }}>{timeAgo(offer.created_at)}</div>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: "#fff", fontFamily: "'Bebas Neue', sans-serif", letterSpacing: "0.05em" }}>{formatINR(offer.price)}</div>
          <StatusBadge status={offer.status} />
        </div>
      </div>
      <p style={{ fontSize: 12, color: "rgba(255,255,255,0.35)", lineHeight: 1.6, fontFamily: "'DM Sans', sans-serif", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
        {offer.message}
      </p>
      {offer.status === "pending" && isOwner && (
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button
            onClick={() => onAccept(offer.id)}
            style={{ flex: 1, padding: "8px", background: "rgba(0,200,100,0.1)", border: "1px solid rgba(0,200,100,0.2)", borderRadius: 8, color: "#00c864", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, transition: "all 0.2s" }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(0,200,100,0.2)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(0,200,100,0.1)"; }}>
            <Check size={12} /> Accept
          </button>
          <button
            onClick={() => onReject(offer.id)}
            style={{ flex: 1, padding: "8px", background: "rgba(220,0,0,0.08)", border: "1px solid rgba(220,0,0,0.2)", borderRadius: 8, color: "#dc0000", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, transition: "all 0.2s" }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(220,0,0,0.15)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(220,0,0,0.08)"; }}>
            <X size={12} /> Reject
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Notification Item ────────────────────────────────────────────────────────

function NotifItem({ notif }: { notif: Notification }) {
  const iconMap = { offer: <MessageSquare size={14} />, accepted: <CheckCircle2 size={14} />, closed: <Check size={14} />, alert: <AlertCircle size={14} /> };
  const colorMap = { offer: "#dc0000", accepted: "#00c864", closed: "#888", alert: "#dca000" };
  return (
    <div style={{ display: "flex", gap: 12, padding: "12px 0", borderBottom: "1px solid rgba(255,255,255,0.05)", opacity: notif.read ? 0.5 : 1 }}>
      <div style={{
        width: 30, height: 30, borderRadius: 8,
        background: `rgba(${notif.type === "offer" ? "220,0,0" : notif.type === "accepted" ? "0,200,100" : notif.type === "alert" ? "220,160,0" : "100,100,100"},0.12)`,
        display: "flex", alignItems: "center", justifyContent: "center",
        color: colorMap[notif.type], flexShrink: 0,
      }}>
        {iconMap[notif.type]}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 12, color: notif.read ? "rgba(255,255,255,0.45)" : "#fff", lineHeight: 1.5, fontFamily: "'DM Sans', sans-serif" }}>{notif.text}</div>
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.25)", marginTop: 3 }}>{timeAgo(notif.created_at)}</div>
      </div>
      {!notif.read && <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#dc0000", flexShrink: 0, marginTop: 4 }} />}
    </div>
  );
}

// ─── Activity Item ────────────────────────────────────────────────────────────

function ActivityItem({ activity, last }: { activity: Activity; last: boolean }) {
  const colorMap: Record<string, string> = { post: "#dc0000", offer: "#fff", deal: "#00c864", alert: "#dca000" };
  const iconMap: Record<string, React.ReactNode> = {
    post: <FilePlus size={12} />, offer: <Package size={12} />,
    deal: <CheckCircle2 size={12} />, alert: <AlertCircle size={12} />,
  };
  return (
    <div style={{ display: "flex", gap: 12, position: "relative" }}>
      {!last && <div style={{ position: "absolute", left: 13, top: 26, bottom: -12, width: 1, background: "rgba(255,255,255,0.07)" }} />}
      <div style={{
        width: 26, height: 26, borderRadius: "50%",
        background: `rgba(${activity.type === "deal" ? "0,200,100" : activity.type === "post" ? "220,0,0" : activity.type === "alert" ? "220,160,0" : "255,255,255"},0.1)`,
        display: "flex", alignItems: "center", justifyContent: "center",
        color: colorMap[activity.type], flexShrink: 0,
        border: `1px solid ${colorMap[activity.type]}30`,
      }}>
        {iconMap[activity.type]}
      </div>
      <div style={{ paddingBottom: last ? 0 : 16, flex: 1 }}>
        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.7)", fontFamily: "'DM Sans', sans-serif", lineHeight: 1.5 }}>{activity.text}</div>
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.25)", marginTop: 2 }}>{activity.time}</div>
      </div>
    </div>
  );
}

// ─── Main Dashboard ───────────────────────────────────────────────────────────

export default function DashboardPage() {
  const router = useRouter();

  // Auth
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");

  // Data
  const [posts, setPosts] = useState<Post[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [stats, setStats] = useState<Stats>({ totalPosts: 0, activeDeals: 0, closedDeals: 0, totalOffers: 0, unreadNotifs: 0, acceptedOffers: 0 });

  // UI state
  const [activeNav, setActiveNav] = useState("dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [loadingOffers, setLoadingOffers] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingNotifs, setLoadingNotifs] = useState(true);

  // ── Init ──────────────────────────────────────────────────────────────────

  useEffect(() => {
    checkUser();
  }, []);

  useEffect(() => {
    if (!userId) return;
    fetchAll();

    // Realtime subscriptions
    const postsSub = supabase
      .channel("posts-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "posts", filter: `user_id=eq.${userId}` }, () => fetchPosts())
      .subscribe();

    const offersSub = supabase
      .channel("offers-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "offers" }, () => fetchOffers())
      .subscribe();

    const notifsSub = supabase
      .channel("notifs-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, () => fetchNotifications())
      .subscribe();

    return () => {
      supabase.removeChannel(postsSub);
      supabase.removeChannel(offersSub);
      supabase.removeChannel(notifsSub);
    };
  }, [userId]);

  // ── Auth ──────────────────────────────────────────────────────────────────

  const checkUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/login"); return; }
    setUserId(user.id);
    setEmail(user.email || "");
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  // ── Fetch all ────────────────────────────────────────────────────────────

  const fetchAll = useCallback(() => {
    fetchPosts();
    fetchOffers();
    fetchNotifications();
  }, [userId]);

  // ── Posts ────────────────────────────────────────────────────────────────

  const fetchPosts = useCallback(async () => {
    if (!userId) return;
    setLoadingPosts(true);
    const { data, error } = await supabase
      .from("posts")
      .select("*, offers(count)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(6);

    if (!error && data) {
      const mapped = data.map((p: any) => ({
        ...p,
        offer_count: p.offers?.[0]?.count ?? 0,
      }));
      setPosts(mapped);

      // Build stats from posts
      const totalPosts = mapped.length;
      const activeDeals = mapped.filter((p: Post) => p.status === "active" || p.status === "open").length;
      const closedDeals = mapped.filter((p: Post) => p.status === "closed").length;
      setStats(prev => ({ ...prev, totalPosts, activeDeals, closedDeals }));

      // Build activity timeline from posts
      const postActivities: Activity[] = mapped.slice(0, 3).map((p: Post) => ({
        id: p.id,
        text: `Post created: ${p.title}`,
        time: timeAgo(p.created_at),
        type: "post" as const,
      }));
      setActivities(prev => {
        const offerActs = prev.filter(a => a.type !== "post");
        return [...postActivities, ...offerActs].sort(() => 0);
      });
    }
    setLoadingPosts(false);
    setLoadingStats(false);
  }, [userId]);

  // ── Offers ───────────────────────────────────────────────────────────────

  const fetchOffers = useCallback(async () => {
    if (!userId) return;
    setLoadingOffers(true);

    // Fetch offers on posts owned by this user (buyer view)
    const { data: myPostIds } = await supabase
      .from("posts")
      .select("id")
      .eq("user_id", userId);

    const postIdList = (myPostIds || []).map((p: any) => p.id);

    if (postIdList.length > 0) {
      const { data, error } = await supabase
        .from("offers")
        .select("*, posts(title)")
        .in("post_id", postIdList)
        .order("created_at", { ascending: false })
        .limit(5);

      if (!error && data) {
        setOffers(data);
        const totalOffers = data.length;
        const acceptedOffers = data.filter((o: Offer) => o.status === "accepted").length;
        setStats(prev => ({ ...prev, totalOffers, acceptedOffers }));

        // Offer activities
        const offerActs: Activity[] = data.slice(0, 2).map((o: Offer) => ({
          id: o.id,
          text: o.status === "accepted"
            ? `Offer accepted on "${o.posts?.title?.slice(0, 32)}"`
            : `New offer received on "${o.posts?.title?.slice(0, 32)}"`,
          time: timeAgo(o.created_at),
          type: o.status === "accepted" ? "deal" : "offer",
        }));
        setActivities(prev => {
          const postActs = prev.filter(a => a.type === "post");
          return [...offerActs, ...postActs];
        });
      }
    } else {
      setOffers([]);
    }
    setLoadingOffers(false);
  }, [userId]);

  // ── Notifications ────────────────────────────────────────────────────────

  const fetchNotifications = useCallback(async () => {
    if (!userId) return;
    setLoadingNotifs(true);
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(8);

    if (!error && data) {
      setNotifications(data);
      const unreadNotifs = data.filter((n: Notification) => !n.read).length;
      setStats(prev => ({ ...prev, unreadNotifs }));
    }
    setLoadingNotifs(false);
  }, [userId]);

  // ── Offer actions ────────────────────────────────────────────────────────

  const handleAcceptOffer = async (offerId: string) => {
    const offer = offers.find(o => o.id === offerId);
    if (!offer) return;

    // Accept this offer
    await supabase.from("offers").update({ status: "accepted" }).eq("id", offerId);
    // Reject others on same post
    await supabase.from("offers").update({ status: "rejected" }).eq("post_id", offer.post_id).neq("id", offerId);
    // Close post
    await supabase.from("posts").update({ status: "closed" }).eq("id", offer.post_id);

    // Insert notification
    await supabase.from("notifications").insert([{
      user_id: userId,
      text: `Offer accepted on "${offer.posts?.title}"`,
      type: "accepted",
      read: false,
    }]);

    fetchPosts();
    fetchOffers();
    fetchNotifications();
  };

  const handleRejectOffer = async (offerId: string) => {
    await supabase.from("offers").update({ status: "rejected" }).eq("id", offerId);
    fetchOffers();
  };

  // ── Delete post ───────────────────────────────────────────────────────────

  const handleDeletePost = async (postId: string) => {
    if (!confirm("Delete this post? This cannot be undone.")) return;
    await supabase.from("posts").delete().eq("id", postId);
    fetchPosts();
  };

  // ── Derived ───────────────────────────────────────────────────────────────

  const unreadCount = stats.unreadNotifs;
  const displayName = (() => {
    const n = email.split("@")[0] || "User";
    return n.charAt(0).toUpperCase() + n.slice(1);
  })();

  const statCards = [
    { label: "Total Posts", value: String(stats.totalPosts), sub: "Your listings", icon: <FileText size={20} />, trend: `${stats.totalPosts}`, trendUp: true, color: "#dc0000" },
    { label: "Active Deals", value: String(stats.activeDeals), sub: "Open for offers", icon: <Zap size={20} />, trend: stats.activeDeals > 0 ? "Live" : "None", trendUp: stats.activeDeals > 0, color: "#ffffff" },
    { label: "Closed Deals", value: String(stats.closedDeals), sub: "All time", icon: <CheckCircle2 size={20} />, trend: `+${stats.closedDeals}`, trendUp: true, color: "#dc0000" },
    { label: "Notifications", value: String(stats.unreadNotifs), sub: "Unread", icon: <Bell size={20} />, trend: stats.unreadNotifs > 0 ? "New" : "None", trendUp: false, color: "#ffffff" },
  ];

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@300;400;500;600;700&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #060606 !important; overflow-x: hidden; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(220,0,0,0.3); border-radius: 4px; }
        @keyframes fadeUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
        @keyframes fadeIn { from{opacity:0} to{opacity:1} }
        @keyframes shimmer {
          0%{background-position:-400px 0}
          100%{background-position:400px 0}
        }
        @keyframes pulse-dot { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.4;transform:scale(0.8)} }
      `}</style>

      <div style={{ display: "flex", minHeight: "100vh", background: "#060606", fontFamily: "'DM Sans', sans-serif" }}>
        <Sidebar
          active={activeNav} setActive={setActiveNav}
          collapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed}
          onLogout={handleLogout}
        />

        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, overflow: "hidden" }}>
          <Navbar email={email} activeSection={activeNav} unreadCount={unreadCount} onLogout={handleLogout} />

          <main style={{ flex: 1, overflowY: "auto", padding: "28px 28px 48px" }}>

            {/* ── Hero Banner ── */}
            <div style={{
              background: "linear-gradient(135deg, #0d0d0d 0%, #140000 50%, #0d0d0d 100%)",
              border: "1px solid rgba(220,0,0,0.15)", borderRadius: 16, padding: "32px 36px",
              marginBottom: 28, position: "relative", overflow: "hidden",
              animation: "fadeUp 0.6s ease both",
            }}>
              <div style={{ position: "absolute", top: -40, right: -40, width: 200, height: 200, background: "radial-gradient(circle, rgba(220,0,0,0.12) 0%, transparent 70%)", pointerEvents: "none" }} />
              <div style={{ position: "absolute", bottom: -20, left: 100, width: 150, height: 150, background: "radial-gradient(circle, rgba(220,0,0,0.06) 0%, transparent 70%)", pointerEvents: "none" }} />

              <div style={{ position: "relative", zIndex: 1 }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", color: "#dc0000", marginBottom: 8 }}>
                      AI Reverse Marketplace
                    </div>
                    <h1 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 48, color: "#fff", lineHeight: 1, letterSpacing: "0.02em" }}>
                      Welcome back, <span style={{ color: "#dc0000" }}>{displayName}</span> 👋
                    </h1>
                    <p style={{ fontSize: 14, color: "rgba(255,255,255,0.4)", marginTop: 10, maxWidth: 480, lineHeight: 1.6 }}>
                      {loadingStats
                        ? "Loading your marketplace activity..."
                        : <>You have <strong style={{ color: "#fff" }}>{unreadCount} unread notification{unreadCount !== 1 ? "s" : ""}</strong> and <strong style={{ color: "#fff" }}>{stats.activeDeals} active deal{stats.activeDeals !== 1 ? "s" : ""}</strong>. Sellers are competing for your requirements.</>
                      }
                    </p>
                  </div>
                  <button
                    onClick={() => router.push("/create-post")}
                    style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 22px", background: "#dc0000", border: "none", borderRadius: 10, color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif", letterSpacing: "0.06em", transition: "all 0.2s", flexShrink: 0 }}
                    onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = "#bb0000"; (e.currentTarget as HTMLButtonElement).style.transform = "translateY(-1px)"; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = "#dc0000"; (e.currentTarget as HTMLButtonElement).style.transform = "translateY(0)"; }}
                  >
                    <FilePlus size={15} /> New Post
                  </button>
                </div>

                {/* Platform stats strip */}
                <div style={{ display: "flex", gap: 24, marginTop: 24, flexWrap: "wrap" }}>
                  {[
                    { label: "Your Posts", value: String(stats.totalPosts), icon: <FileText size={13} /> },
                    { label: "Total Offers", value: String(stats.totalOffers), icon: <Zap size={13} /> },
                    { label: "Deals Closed", value: String(stats.closedDeals), icon: <CheckCircle2 size={13} /> },
                  ].map((s, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "rgba(255,255,255,0.4)" }}>
                      <span style={{ color: "#dc0000" }}>{s.icon}</span>
                      <strong style={{ color: "#fff", fontFamily: "'Bebas Neue', sans-serif", fontSize: 18, letterSpacing: "0.04em" }}>{s.value}</strong>
                      <span>{s.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ── Stats Grid ── */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 28 }}>
              {statCards.map((card, i) => (
                <StatCardItem key={i} {...card} index={i} loading={loadingStats} />
              ))}
            </div>

            {/* ── Middle Row: Posts + Offers ── */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 20, marginBottom: 20 }}>

              {/* Recent Posts */}
              <div style={{ animation: "fadeUp 0.6s ease 0.3s both" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: "#fff", letterSpacing: "0.05em" }}>Recent Posts</h2>
                  <button
                    onClick={() => router.push("/my-posts")}
                    style={{ fontSize: 12, color: "#dc0000", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 4, fontFamily: "'DM Sans', sans-serif", fontWeight: 600 }}>
                    View All <ArrowUpRight size={13} />
                  </button>
                </div>
                {loadingPosts ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {[...Array(3)].map((_, i) => (
                      <div key={i} style={{ background: "#0d0d0d", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: "18px 20px", display: "flex", flexDirection: "column", gap: 10 }}>
                        <Skeleton h={18} w="65%" />
                        <Skeleton h={12} w="40%" />
                        <Skeleton h={1} />
                        <Skeleton h={12} w="30%" />
                      </div>
                    ))}
                  </div>
                ) : posts.length === 0 ? (
                  <div style={{ background: "#0d0d0d", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: "40px 20px", textAlign: "center" }}>
                    <div style={{ fontSize: 28, opacity: 0.2, marginBottom: 8 }}>◈</div>
                    <p style={{ fontSize: 13, color: "rgba(255,255,255,0.3)", fontFamily: "'DM Sans', sans-serif" }}>No posts yet.</p>
                    <button onClick={() => router.push("/create-post")} style={{ marginTop: 12, padding: "8px 18px", background: "#dc0000", border: "none", borderRadius: 8, color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>
                      Create your first post
                    </button>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {posts.map(p => <PostCard key={p.id} post={p} onDelete={handleDeletePost} />)}
                  </div>
                )}
              </div>

              {/* Right column: Offers */}
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div style={{ animation: "fadeUp 0.6s ease 0.4s both" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                    <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: "#fff", letterSpacing: "0.05em" }}>Latest Offers</h2>
                    {offers.length > 0 && (
                      <span style={{ fontSize: 10, fontWeight: 700, color: "#dc0000", background: "rgba(220,0,0,0.1)", padding: "3px 10px", borderRadius: 20, letterSpacing: "0.1em" }}>
                        {offers.filter(o => o.status === "pending").length} PENDING
                      </span>
                    )}
                  </div>
                  {loadingOffers ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {[...Array(2)].map((_, i) => (
                        <div key={i} style={{ background: "#0d0d0d", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: "16px 18px", display: "flex", flexDirection: "column", gap: 10 }}>
                          <div style={{ display: "flex", gap: 10 }}>
                            <Skeleton w={36} h={36} radius={8} />
                            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                              <Skeleton h={14} w="60%" />
                              <Skeleton h={10} w="40%" />
                            </div>
                          </div>
                          <Skeleton h={12} />
                          <Skeleton h={12} w="80%" />
                        </div>
                      ))}
                    </div>
                  ) : offers.length === 0 ? (
                    <div style={{ background: "#0d0d0d", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: "40px 20px", textAlign: "center" }}>
                      <div style={{ fontSize: 28, opacity: 0.2, marginBottom: 8 }}>◈</div>
                      <p style={{ fontSize: 13, color: "rgba(255,255,255,0.3)", fontFamily: "'DM Sans', sans-serif" }}>No offers yet.</p>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {offers.map(o => (
                        <OfferCard
                          key={o.id} offer={o}
                          onAccept={handleAcceptOffer}
                          onReject={handleRejectOffer}
                          isOwner={true}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* ── Bottom Row: Notifications + Activity ── */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>

              {/* Notifications */}
              <div style={{ background: "#0d0d0d", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "22px 22px 10px", animation: "fadeUp 0.6s ease 0.5s both" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: "#fff", letterSpacing: "0.05em" }}>Notifications</h2>
                  {unreadCount > 0 && (
                    <span style={{ width: 22, height: 22, background: "#dc0000", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#fff" }}>
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </div>
                {loadingNotifs ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 12, paddingBottom: 12 }}>
                    {[...Array(3)].map((_, i) => (
                      <div key={i} style={{ display: "flex", gap: 12, paddingBottom: 12, borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                        <Skeleton w={30} h={30} radius={8} />
                        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                          <Skeleton h={13} />
                          <Skeleton h={11} w="50%" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : notifications.length === 0 ? (
                  <div style={{ padding: "28px 0", textAlign: "center" }}>
                    <p style={{ fontSize: 13, color: "rgba(255,255,255,0.25)", fontFamily: "'DM Sans', sans-serif" }}>All caught up!</p>
                  </div>
                ) : (
                  <div style={{ maxHeight: 320, overflowY: "auto", paddingRight: 4 }}>
                    {notifications.map(n => <NotifItem key={n.id} notif={n} />)}
                  </div>
                )}
              </div>

              {/* Activity Timeline */}
              <div style={{ background: "#0d0d0d", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 14, padding: "22px", animation: "fadeUp 0.6s ease 0.6s both" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                  <h2 style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 22, color: "#fff", letterSpacing: "0.05em" }}>Activity</h2>
                  <span style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", fontFamily: "'DM Sans', sans-serif" }}>Recent</span>
                </div>
                {activities.length === 0 ? (
                  <div style={{ padding: "28px 0", textAlign: "center" }}>
                    <p style={{ fontSize: 13, color: "rgba(255,255,255,0.25)", fontFamily: "'DM Sans', sans-serif" }}>No activity yet.</p>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    {activities.map((a, i) => (
                      <ActivityItem key={a.id} activity={a} last={i === activities.length - 1} />
                    ))}
                  </div>
                )}
              </div>

            </div>
          </main>
        </div>
      </div>
    </>
  );
}