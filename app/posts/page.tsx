"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface Post {
  id: string;
  title: string;
  description: string;
  budget: number;
  created_at: string;
  status: string;
}

export default function PostsPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      console.log("Error fetching posts:", error.message);
    } else {
      setPosts(data || []);
    }
    setLoading(false);
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,700;1,300&display=swap');

        :root {
          --bg: #000000;
          --surface: #0a0a0a;
          --surface-2: #111111;
          --border: #1c1c1c;
          --border-hover: #2e2e2e;
          --red: #e8192c;
          --red-dim: rgba(232, 25, 44, 0.12);
          --red-glow: rgba(232, 25, 44, 0.25);
          --white: #ffffff;
          --grey: #888888;
          --grey-dim: #444444;
        }

        * { box-sizing: border-box; margin: 0; padding: 0; }

        body {
          background: var(--bg);
          font-family: 'DM Sans', sans-serif;
        }

        .page {
          min-height: 100vh;
          background: var(--bg);
          color: var(--white);
          overflow-x: hidden;
        }

        /* Ambient background effect */
        .page::before {
          content: '';
          position: fixed;
          top: -30%;
          left: -10%;
          width: 60%;
          height: 60%;
          background: radial-gradient(ellipse, rgba(232,25,44,0.07) 0%, transparent 70%);
          pointer-events: none;
          z-index: 0;
        }

        /* Noise grain overlay */
        .page::after {
          content: '';
          position: fixed;
          inset: 0;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.035'/%3E%3C/svg%3E");
          pointer-events: none;
          z-index: 0;
          opacity: 0.6;
        }

        .inner {
          position: relative;
          z-index: 1;
          max-width: 1280px;
          margin: 0 auto;
          padding: 56px 32px 80px;
        }

        /* ── Header ── */
        .header {
          margin-bottom: 64px;
          opacity: 0;
          transform: translateY(28px);
          animation: fadeUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.1s forwards;
        }

        .eyebrow {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 18px;
        }

        .eyebrow-line {
          width: 32px;
          height: 2px;
          background: var(--red);
        }

        .eyebrow-text {
          font-size: 11px;
          font-weight: 500;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: var(--red);
        }

        .heading {
          font-family: 'Bebas Neue', sans-serif;
          font-size: clamp(52px, 8vw, 96px);
          line-height: 0.92;
          letter-spacing: 0.02em;
          color: var(--white);
          text-transform: uppercase;
        }

        .heading span {
          color: var(--red);
        }

        .subheading {
          margin-top: 20px;
          font-size: 15px;
          color: var(--grey);
          font-weight: 300;
          max-width: 460px;
          line-height: 1.6;
        }

        .header-rule {
          margin-top: 40px;
          border: none;
          border-top: 1px solid var(--border);
        }

        /* ── Loading ── */
        .loading-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 120px 0;
          gap: 20px;
        }

        .loader {
          width: 36px;
          height: 36px;
          position: relative;
        }

        .loader::before,
        .loader::after {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: 2px solid transparent;
        }

        .loader::before {
          border-top-color: var(--red);
          animation: spin 0.9s linear infinite;
        }

        .loader::after {
          border-bottom-color: rgba(232,25,44,0.25);
          animation: spin 1.4s linear infinite reverse;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .loading-text {
          font-size: 13px;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          color: var(--grey-dim);
        }

        /* ── Empty ── */
        .empty-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 120px 0;
          text-align: center;
          gap: 12px;
        }

        .empty-icon {
          font-size: 48px;
          margin-bottom: 8px;
          opacity: 0.3;
        }

        .empty-title {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 32px;
          letter-spacing: 0.05em;
          color: var(--white);
        }

        .empty-sub {
          font-size: 14px;
          color: var(--grey);
        }

        /* ── Grid ── */
        .grid {
          display: grid;
          gap: 1px;
          grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
          background: var(--border);
          border: 1px solid var(--border);
        }

        /* ── Card ── */
        .card {
          position: relative;
          background: var(--bg);
          padding: 32px 28px 28px;
          text-decoration: none;
          color: inherit;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          transition: background 0.3s ease;
          opacity: 0;
          transform: translateY(16px);
          animation: fadeUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .card:nth-child(1) { animation-delay: 0.05s; }
        .card:nth-child(2) { animation-delay: 0.12s; }
        .card:nth-child(3) { animation-delay: 0.19s; }
        .card:nth-child(4) { animation-delay: 0.26s; }
        .card:nth-child(5) { animation-delay: 0.33s; }
        .card:nth-child(6) { animation-delay: 0.40s; }
        .card:nth-child(n+7) { animation-delay: 0.45s; }

        /* Red sweep on hover */
        .card::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 2px;
          background: linear-gradient(90deg, transparent, var(--red), transparent);
          transition: left 0.4s ease;
        }

        .card:hover::before {
          left: 100%;
        }

        /* Corner accent */
        .card::after {
          content: '';
          position: absolute;
          bottom: 0;
          right: 0;
          width: 0;
          height: 0;
          border-style: solid;
          border-width: 0 0 40px 40px;
          border-color: transparent transparent var(--border) transparent;
          transition: border-color 0.3s ease;
        }

        .card:hover {
          background: var(--surface-2);
        }

        .card:hover::after {
          border-color: transparent transparent var(--red-dim) transparent;
        }

        /* Status row */
        .card-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 20px;
        }

        .status-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 10px;
          font-weight: 600;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          padding: 4px 10px;
          border-radius: 2px;
        }

        .status-badge::before {
          content: '';
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: currentColor;
        }

        .status-open {
          background: rgba(255,255,255,0.05);
          color: var(--white);
          border: 1px solid rgba(255,255,255,0.12);
        }

        .status-open::before {
          animation: pulse 1.6s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }

        .status-closed {
          background: var(--red-dim);
          color: var(--red);
          border: 1px solid rgba(232,25,44,0.2);
        }

        .card-date {
          font-size: 11px;
          color: var(--grey-dim);
          letter-spacing: 0.05em;
          font-variant-numeric: tabular-nums;
        }

        /* Title */
        .card-title {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 26px;
          line-height: 1.05;
          letter-spacing: 0.04em;
          color: var(--white);
          margin-bottom: 12px;
          transition: color 0.2s ease;
        }

        .card:hover .card-title {
          color: var(--white);
        }

        /* Divider */
        .card-divider {
          width: 24px;
          height: 1px;
          background: var(--border-hover);
          margin-bottom: 14px;
          transition: width 0.3s ease, background 0.3s ease;
        }

        .card:hover .card-divider {
          width: 48px;
          background: var(--red);
        }

        /* Description */
        .card-desc {
          font-size: 13.5px;
          color: var(--grey);
          line-height: 1.65;
          flex: 1;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
          font-weight: 300;
        }

        /* Footer */
        .card-footer {
          margin-top: 28px;
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
        }

        .budget-label {
          font-size: 10px;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--grey-dim);
          margin-bottom: 4px;
        }

        .budget-amount {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 30px;
          letter-spacing: 0.04em;
          color: var(--white);
          line-height: 1;
          transition: color 0.2s ease;
        }

        .budget-amount span {
          font-family: 'DM Sans', sans-serif;
          font-size: 13px;
          font-weight: 500;
          color: var(--grey);
          margin-right: 3px;
        }

        .card:hover .budget-amount {
          color: var(--white);
        }

        /* Arrow CTA */
        .card-arrow {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          border: 1px solid var(--border);
          color: var(--grey-dim);
          font-size: 16px;
          transition: all 0.25s ease;
          flex-shrink: 0;
        }

        .card:hover .card-arrow {
          background: var(--red);
          border-color: var(--red);
          color: var(--white);
          transform: translate(2px, -2px);
          box-shadow: -4px 4px 0 var(--red-dim);
        }

        /* Post count chip */
        .count-chip {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 11px;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--grey-dim);
          margin-bottom: 32px;
          opacity: 0;
          animation: fadeUp 0.5s ease 0.35s forwards;
        }

        .count-chip strong {
          color: var(--white);
          font-weight: 600;
        }

        .count-chip-sep {
          width: 1px;
          height: 12px;
          background: var(--border-hover);
        }

        @keyframes fadeUp {
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (max-width: 640px) {
          .inner { padding: 40px 20px 60px; }
          .grid { grid-template-columns: 1fr; }
        }
      `}</style>

      <main className="page">
        <div className="inner">

          {/* Header */}
          <header className="header">
            <div className="eyebrow">
              <div className="eyebrow-line" />
              <span className="eyebrow-text">Live Marketplace</span>
            </div>
            <h1 className="heading">
              Buyer<br /><span>Posts</span>
            </h1>
            <p className="subheading">
              Browse active buyer requirements, review budgets, and submit competitive offers in real time.
            </p>
            <hr className="header-rule" />
          </header>

          {/* Loading */}
          {loading ? (
            <div className="loading-wrap">
              <div className="loader" />
              <span className="loading-text">Fetching posts</span>
            </div>
          ) : posts.length === 0 ? (
            /* Empty */
            <div className="empty-wrap">
              <div className="empty-icon">◈</div>
              <h2 className="empty-title">No Posts Yet</h2>
              <p className="empty-sub">New marketplace listings will appear here.</p>
            </div>
          ) : (
            <>
              {/* Count */}
              <div className="count-chip">
                <strong>{posts.length}</strong>
                <div className="count-chip-sep" />
                <span>Active listings</span>
              </div>

              {/* Grid */}
              <div className="grid">
                {posts.map((post) => (
                  <Link key={post.id} href={`/posts/${post.id}`} className="card">

                    {/* Meta row */}
                    <div className="card-meta">
                      <span className={`status-badge ${post.status === "closed" ? "status-closed" : "status-open"}`}>
                        {post.status}
                      </span>
                      <span className="card-date">
                        {new Date(post.created_at).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>

                    {/* Title */}
                    <h2 className="card-title">{post.title}</h2>
                    <div className="card-divider" />

                    {/* Description */}
                    <p className="card-desc">{post.description}</p>

                    {/* Footer */}
                    <div className="card-footer">
                      <div>
                        <p className="budget-label">Budget</p>
                        <p className="budget-amount">
                          <span>₹</span>
                          {post.budget.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <div className="card-arrow">→</div>
                    </div>

                  </Link>
                ))}
              </div>
            </>
          )}

        </div>
      </main>
    </>
  );
}