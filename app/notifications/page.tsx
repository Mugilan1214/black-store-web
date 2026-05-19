"use client";

import { useEffect, useState } from "react";
import { Bell, MessageSquare, CheckCircle2, X, AlertCircle, Check } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  created_at: string;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function typeIcon(type: string) {
  switch (type) {
    case "offer":    return <MessageSquare size={15} />;
    case "accepted": return <CheckCircle2 size={15} />;
    case "rejected": return <X size={15} />;
    case "closed":   return <Check size={15} />;
    default:         return <AlertCircle size={15} />;
  }
}

function typeColor(type: string): string {
  switch (type) {
    case "offer":    return "#e8192c";
    case "accepted": return "#ffffff";
    case "rejected": return "#e8192c";
    case "closed":   return "#666666";
    default:         return "#888888";
  }
}

function typeBg(type: string): string {
  switch (type) {
    case "offer":    return "rgba(232,25,44,0.10)";
    case "accepted": return "rgba(255,255,255,0.07)";
    case "rejected": return "rgba(232,25,44,0.08)";
    case "closed":   return "rgba(100,100,100,0.08)";
    default:         return "rgba(100,100,100,0.08)";
  }
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [markingAll, setMarkingAll] = useState(false);
  const [toast, setToast] = useState(false);

  useEffect(() => { fetchNotifications(); }, []);

  const fetchNotifications = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (!error) setNotifications(data || []);
    setLoading(false);
  };

  const markAsRead = async (id: string) => {
    await supabase.from("notifications").update({ read: true }).eq("id", id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllAsRead = async () => {
    setMarkingAll(true);
    const unread = notifications.filter(n => !n.read);
    for (const n of unread) {
      await supabase.from("notifications").update({ read: true }).eq("id", n.id);
    }
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setMarkingAll(false);
    setToast(true);
    setTimeout(() => setToast(false), 3000);
  };

  const filtered = filter === "all" ? notifications
    : filter === "unread" ? notifications.filter(n => !n.read)
    : notifications.filter(n => n.read);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,700&display=swap');

        :root {
          --bg: #000000;
          --surface: #080808;
          --surface-2: #101010;
          --border: #1a1a1a;
          --border-2: #252525;
          --red: #e8192c;
          --red-dim: rgba(232,25,44,0.10);
          --red-glow: rgba(232,25,44,0.22);
          --white: #ffffff;
          --grey: #888;
          --grey-dim: #3e3e3e;
        }

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: var(--bg); font-family: 'DM Sans', sans-serif; }

        .page {
          min-height: 100vh;
          background: var(--bg);
          color: var(--white);
          position: relative;
          overflow-x: hidden;
        }

        .page::before {
          content: '';
          position: fixed; top: -20%; left: -10%;
          width: 55%; height: 55%;
          background: radial-gradient(ellipse, rgba(232,25,44,0.05) 0%, transparent 70%);
          pointer-events: none; z-index: 0;
        }

        .page::after {
          content: '';
          position: fixed; inset: 0;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
          pointer-events: none; z-index: 0; opacity: 0.5;
        }

        .inner {
          position: relative; z-index: 1;
          max-width: 860px; margin: 0 auto;
          padding: 56px 32px 100px;
        }

        /* Back */
        .back-link {
          display: inline-flex; align-items: center; gap: 8px;
          font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase;
          color: var(--grey-dim); text-decoration: none;
          margin-bottom: 40px; transition: color 0.2s;
          opacity: 0; animation: fadeUp 0.4s ease 0s forwards;
        }
        .back-link:hover { color: var(--white); }

        /* Header */
        .header {
          display: flex; align-items: flex-start;
          justify-content: space-between; flex-wrap: wrap; gap: 20px;
          margin-bottom: 44px;
          opacity: 0; animation: fadeUp 0.65s cubic-bezier(0.16,1,0.3,1) 0.08s forwards;
        }

        .header-left {}

        .eyebrow {
          display: flex; align-items: center; gap: 10px;
          margin-bottom: 14px;
        }
        .eyebrow-line { width: 24px; height: 2px; background: var(--red); }
        .eyebrow-text { font-size: 10px; letter-spacing: 0.22em; text-transform: uppercase; color: var(--red); }

        .heading {
          font-family: 'Bebas Neue', sans-serif;
          font-size: clamp(44px, 6.5vw, 80px);
          line-height: 0.93; letter-spacing: 0.02em;
          color: var(--white);
        }
        .heading span { color: var(--red); }

        .subheading {
          margin-top: 12px;
          font-size: 13px; font-weight: 300;
          color: var(--grey); line-height: 1.65;
        }

        /* Mark all read button */
        .mark-all-btn {
          display: inline-flex; align-items: center; gap: 8px;
          padding: 12px 22px;
          background: transparent;
          border: 1px solid var(--border-2);
          color: var(--grey);
          font-family: 'Bebas Neue', sans-serif;
          font-size: 15px; letter-spacing: 0.12em;
          cursor: pointer; outline: none;
          position: relative; overflow: hidden;
          transition: color 0.25s, border-color 0.25s;
          align-self: center;
          flex-shrink: 0;
        }
        .mark-all-btn::after {
          content: '';
          position: absolute; top: 0; left: -100%;
          width: 100%; height: 100%;
          background: var(--white);
          transition: left 0.3s cubic-bezier(0.16,1,0.3,1);
          z-index: 0;
        }
        .mark-all-btn:hover { color: #000; border-color: var(--white); }
        .mark-all-btn:hover::after { left: 0; }
        .mark-all-btn span { position: relative; z-index: 1; display: flex; align-items: center; gap: 8px; }
        .mark-all-btn:disabled { opacity: 0.35; cursor: wait; }

        /* Rule */
        .header-rule { border: none; border-top: 1px solid var(--border); margin-bottom: 28px; }

        /* Summary + Filters row */
        .controls-row {
          display: flex; align-items: center;
          justify-content: space-between; flex-wrap: wrap; gap: 16px;
          margin-bottom: 28px;
          opacity: 0; animation: fadeUp 0.5s ease 0.2s forwards;
        }

        .summary {
          display: flex; align-items: center; gap: 16px; flex-wrap: wrap;
        }
        .summary-item { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--grey-dim); }
        .summary-item strong { font-family: 'Bebas Neue', sans-serif; font-size: 20px; letter-spacing: 0.04em; color: var(--white); }
        .summary-sep { width: 1px; height: 14px; background: var(--border-2); }

        /* Filter pills */
        .filters {
          display: flex; align-items: center; gap: 2px;
          border: 1px solid var(--border);
          background: var(--surface);
          padding: 4px;
        }
        .filter-btn {
          display: flex; align-items: center; gap: 6px;
          padding: 7px 16px;
          background: transparent; border: none; outline: none;
          cursor: pointer;
          font-family: 'DM Sans', sans-serif;
          font-size: 12px; font-weight: 500; letter-spacing: 0.04em;
          color: var(--grey);
          transition: all 0.2s;
        }
        .filter-btn.active { background: var(--surface-2); color: var(--white); border: 1px solid var(--border-2); }
        .filter-chip {
          font-size: 10px; font-weight: 700;
          padding: 1px 6px; border-radius: 2px;
          background: rgba(255,255,255,0.06); color: var(--grey-dim);
        }
        .filter-btn.active .filter-chip { background: var(--red-dim); color: var(--red); }

        /* Loading */
        .loading-wrap {
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          padding: 120px 0; gap: 20px;
        }
        .loader {
          width: 36px; height: 36px; position: relative;
        }
        .loader::before, .loader::after {
          content: ''; position: absolute; inset: 0;
          border-radius: 50%; border: 2px solid transparent;
        }
        .loader::before { border-top-color: var(--red); animation: spin 0.9s linear infinite; }
        .loader::after { border-bottom-color: rgba(232,25,44,0.2); animation: spin 1.4s linear infinite reverse; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .loading-text { font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--grey-dim); }

        /* Empty */
        .empty-wrap {
          border: 1px solid var(--border); background: var(--surface);
          padding: 80px 40px; text-align: center;
          position: relative; overflow: hidden;
        }
        .empty-wrap::before {
          content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px;
          background: linear-gradient(90deg, var(--red) 0%, transparent 55%);
        }
        .empty-icon-wrap {
          width: 60px; height: 60px; margin: 0 auto 20px;
          border: 1px solid var(--border-2);
          display: flex; align-items: center; justify-content: center;
          color: var(--grey-dim);
        }
        .empty-title { font-family: 'Bebas Neue', sans-serif; font-size: 30px; letter-spacing: 0.06em; color: var(--white); margin-bottom: 8px; }
        .empty-sub { font-size: 13px; color: var(--grey); }

        /* List */
        .notif-list {
          display: flex; flex-direction: column; gap: 2px;
          background: var(--border);
          border: 1px solid var(--border);
          opacity: 0; animation: fadeUp 0.5s ease 0.3s forwards;
        }

        /* Notification card */
        .notif-card {
          background: var(--bg);
          padding: 24px 24px 20px;
          display: flex; gap: 16px;
          position: relative; overflow: hidden;
          cursor: pointer;
          transition: background 0.2s;
          border: none; outline: none; width: 100%; text-align: left;
        }
        .notif-card:hover { background: var(--surface-2); }
        .notif-card.unread { background: var(--surface); }
        .notif-card.unread:hover { background: #0e0e0e; }

        /* Unread left stripe */
        .notif-card.unread::before {
          content: '';
          position: absolute; top: 0; left: 0;
          width: 2px; height: 100%;
          background: var(--red);
        }

        /* Hover sweep */
        .notif-card::after {
          content: '';
          position: absolute; top: 0; left: -100%;
          width: 100%; height: 1px;
          background: linear-gradient(90deg, transparent, rgba(232,25,44,0.4), transparent);
          transition: left 0.4s ease;
        }
        .notif-card:hover::after { left: 100%; }

        /* Icon col */
        .notif-icon {
          width: 38px; height: 38px; flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          border: 1px solid var(--border-2);
          margin-top: 2px;
        }

        /* Content col */
        .notif-content { flex: 1; min-width: 0; }

        .notif-top {
          display: flex; align-items: center;
          justify-content: space-between; gap: 12px;
          margin-bottom: 6px;
        }

        .type-badge {
          font-size: 9px; font-weight: 700; letter-spacing: 0.18em;
          text-transform: uppercase; padding: 3px 8px; border-radius: 2px;
          flex-shrink: 0;
        }

        .notif-time {
          font-size: 11px; color: var(--grey-dim);
          letter-spacing: 0.04em; white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }

        .notif-title {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 18px; letter-spacing: 0.04em;
          color: var(--white); margin-bottom: 6px;
          line-height: 1.1;
        }
        .notif-card.read .notif-title { color: var(--grey); }

        .notif-message {
          font-size: 13px; font-weight: 300;
          color: var(--grey); line-height: 1.6;
          display: -webkit-box;
          -webkit-line-clamp: 2; -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .notif-card.read .notif-message { color: var(--grey-dim); }

        /* Unread dot */
        .unread-dot {
          width: 7px; height: 7px; border-radius: 50%;
          background: var(--red); flex-shrink: 0;
          margin-top: 6px; align-self: flex-start;
          animation: pulse 1.6s ease-in-out infinite;
        }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }

        /* Toast */
        .toast {
          position: fixed; bottom: 32px; left: 50%;
          transform: translateX(-50%) translateY(80px);
          background: var(--white); color: #000;
          font-family: 'Bebas Neue', sans-serif;
          font-size: 14px; letter-spacing: 0.12em;
          padding: 13px 24px;
          display: flex; align-items: center; gap: 10px;
          z-index: 100;
          transition: transform 0.4s cubic-bezier(0.16,1,0.3,1), opacity 0.4s ease;
          opacity: 0; pointer-events: none;
          border-left: 4px solid var(--red);
        }
        .toast.show { transform: translateX(-50%) translateY(0); opacity: 1; }
        .toast-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--red); flex-shrink: 0; }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        @media (max-width: 640px) {
          .inner { padding: 40px 18px 80px; }
          .controls-row { flex-direction: column; align-items: flex-start; }
          .header { flex-direction: column; }
        }
      `}</style>

      {/* Toast */}
      <div className={`toast ${toast ? "show" : ""}`}>
        <div className="toast-dot" />
        ALL NOTIFICATIONS MARKED AS READ
      </div>

      <main className="page">
        <div className="inner">

          {/* Back */}
          <a href="/dashboard" className="back-link">← Dashboard</a>

          {/* Header */}
          <div className="header">
            <div className="header-left">
              <div className="eyebrow">
                <div className="eyebrow-line" />
                <span className="eyebrow-text">Activity Feed</span>
              </div>
              <h1 className="heading">
                Notifi<span>cations</span>
              </h1>
              <p className="subheading">
                Stay updated with marketplace activity and deal updates.
              </p>
            </div>

            {unreadCount > 0 && !loading && (
              <button
                onClick={markAllAsRead}
                disabled={markingAll}
                className="mark-all-btn"
              >
                <span>
                  <CheckCircle2 size={14} />
                  {markingAll ? "Marking..." : "Mark All Read"}
                </span>
              </button>
            )}
          </div>

          <hr className="header-rule" />

          {loading ? (
            <div className="loading-wrap">
              <div className="loader" />
              <span className="loading-text">Fetching notifications</span>
            </div>
          ) : notifications.length === 0 ? (
            <div className="empty-wrap">
              <div className="empty-icon-wrap">
                <Bell size={22} />
              </div>
              <h2 className="empty-title">All Clear</h2>
              <p className="empty-sub">Marketplace activity and deal updates will appear here.</p>
            </div>
          ) : (
            <>
              {/* Controls row */}
              <div className="controls-row">
                <div className="summary">
                  <div className="summary-item">
                    <strong>{notifications.length}</strong>
                    <span>Total</span>
                  </div>
                  {unreadCount > 0 && (
                    <>
                      <div className="summary-sep" />
                      <div className="summary-item">
                        <strong style={{ color: "var(--red)" }}>{unreadCount}</strong>
                        <span>Unread</span>
                      </div>
                    </>
                  )}
                  <div className="summary-sep" />
                  <div className="summary-item">
                    <strong>{notifications.length - unreadCount}</strong>
                    <span>Read</span>
                  </div>
                </div>

                <div className="filters">
                  {(["all", "unread", "read"] as const).map(f => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={`filter-btn ${filter === f ? "active" : ""}`}
                    >
                      {f.charAt(0).toUpperCase() + f.slice(1)}
                      <span className="filter-chip">
                        {f === "all" ? notifications.length : f === "unread" ? unreadCount : notifications.length - unreadCount}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Empty filtered state */}
              {filtered.length === 0 ? (
                <div className="empty-wrap">
                  <div className="empty-icon-wrap"><Bell size={22} /></div>
                  <h2 className="empty-title">No {filter} notifications</h2>
                  <p className="empty-sub">Nothing here in this category.</p>
                </div>
              ) : (
                <div className="notif-list">
                  {filtered.map((notif, i) => (
                    <button
                      key={notif.id}
                      onClick={() => !notif.read && markAsRead(notif.id)}
                      className={`notif-card ${notif.read ? "read" : "unread"}`}
                      style={{ animationDelay: `${0.3 + i * 0.05}s` }}
                    >
                      {/* Icon */}
                      <div
                        className="notif-icon"
                        style={{
                          background: typeBg(notif.type),
                          color: typeColor(notif.type),
                          borderColor: `${typeColor(notif.type)}22`,
                        }}
                      >
                        {typeIcon(notif.type)}
                      </div>

                      {/* Content */}
                      <div className="notif-content">
                        <div className="notif-top">
                          <span
                            className="type-badge"
                            style={{
                              background: typeBg(notif.type),
                              color: typeColor(notif.type),
                              border: `1px solid ${typeColor(notif.type)}22`,
                            }}
                          >
                            {notif.type}
                          </span>
                          <span className="notif-time">{timeAgo(notif.created_at)}</span>
                        </div>

                        {notif.title && (
                          <h3 className="notif-title">{notif.title}</h3>
                        )}

                        <p className="notif-message">{notif.message}</p>
                      </div>

                      {/* Unread dot */}
                      {!notif.read && <div className="unread-dot" />}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

        </div>
      </main>
    </>
  );
}