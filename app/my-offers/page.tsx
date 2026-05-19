"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

interface Offer {
  id: string;
  price: number;
  message: string;
  status: string;
  created_at: string;
  posts: {
    id: string;
    title: string;
    budget: number;
    status: string;
  };
}

export default function MyOffersPage() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "accepted" | "rejected">("all");

  useEffect(() => {
    fetchMyOffers();
  }, []);

  const fetchMyOffers = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setLoading(false); return; }

    const { data, error } = await supabase
      .from("offers")
      .select(`*, posts(id, title, budget, status)`)
      .eq("seller_id", user.id)
      .order("created_at", { ascending: false });

    if (error) { console.log(error.message); }
    else { setOffers(data || []); }
    setLoading(false);
  };

  const filtered = filter === "all" ? offers : offers.filter(o => o.status === filter);

  const counts = {
    all: offers.length,
    pending: offers.filter(o => o.status === "pending").length,
    accepted: offers.filter(o => o.status === "accepted").length,
    rejected: offers.filter(o => o.status === "rejected").length,
  };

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

        /* Ambient glow */
        .page::before {
          content: '';
          position: fixed;
          top: -20%; right: -10%;
          width: 55%; height: 55%;
          background: radial-gradient(ellipse, rgba(232,25,44,0.06) 0%, transparent 70%);
          pointer-events: none; z-index: 0;
        }

        /* Grain */
        .page::after {
          content: '';
          position: fixed; inset: 0;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
          pointer-events: none; z-index: 0; opacity: 0.5;
        }

        .inner {
          position: relative; z-index: 1;
          max-width: 1280px; margin: 0 auto;
          padding: 56px 32px 100px;
        }

        /* Back link */
        .back-link {
          display: inline-flex; align-items: center; gap: 8px;
          font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase;
          color: var(--grey-dim); text-decoration: none;
          margin-bottom: 40px;
          transition: color 0.2s;
          opacity: 0; animation: fadeUp 0.4s ease 0s forwards;
        }
        .back-link:hover { color: var(--white); }

        /* Header */
        .header {
          margin-bottom: 48px;
          opacity: 0; animation: fadeUp 0.65s cubic-bezier(0.16,1,0.3,1) 0.08s forwards;
        }

        .eyebrow {
          display: flex; align-items: center; gap: 10px;
          margin-bottom: 14px;
        }
        .eyebrow-line { width: 24px; height: 2px; background: var(--red); }
        .eyebrow-text { font-size: 10px; letter-spacing: 0.22em; text-transform: uppercase; color: var(--red); }

        .heading {
          font-family: 'Bebas Neue', sans-serif;
          font-size: clamp(48px, 7vw, 86px);
          line-height: 0.93; letter-spacing: 0.02em;
          color: var(--white);
        }
        .heading span { color: var(--red); }

        .subheading {
          margin-top: 14px;
          font-size: 14px; font-weight: 300;
          color: var(--grey); line-height: 1.65;
        }

        .header-rule { border: none; border-top: 1px solid var(--border); margin-top: 32px; }

        /* Filter tabs */
        .filters {
          display: flex; align-items: center; gap: 2px;
          margin-bottom: 36px;
          border: 1px solid var(--border);
          background: var(--surface);
          padding: 4px;
          width: fit-content;
          opacity: 0; animation: fadeUp 0.5s ease 0.2s forwards;
        }

        .filter-btn {
          display: flex; align-items: center; gap: 7px;
          padding: 8px 18px;
          background: transparent;
          border: none; outline: none;
          cursor: pointer;
          font-family: 'DM Sans', sans-serif;
          font-size: 12px; font-weight: 500;
          letter-spacing: 0.05em;
          color: var(--grey);
          transition: all 0.2s ease;
          position: relative;
        }
        .filter-btn.active {
          background: var(--surface-2);
          color: var(--white);
          border: 1px solid var(--border-2);
        }
        .filter-count {
          font-size: 10px; font-weight: 700;
          padding: 1px 6px;
          border-radius: 2px;
          background: rgba(255,255,255,0.06);
          color: var(--grey-dim);
        }
        .filter-btn.active .filter-count {
          background: var(--red-dim);
          color: var(--red);
        }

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
          border: 1px solid var(--border);
          background: var(--surface);
          padding: 80px 40px; text-align: center;
          position: relative; overflow: hidden;
        }
        .empty-wrap::before {
          content: '';
          position: absolute; top: 0; left: 0; right: 0; height: 2px;
          background: linear-gradient(90deg, var(--red) 0%, transparent 55%);
        }
        .empty-icon { font-size: 40px; opacity: 0.15; margin-bottom: 16px; }
        .empty-title { font-family: 'Bebas Neue', sans-serif; font-size: 32px; letter-spacing: 0.06em; color: var(--white); margin-bottom: 8px; }
        .empty-sub { font-size: 13px; color: var(--grey); margin-bottom: 28px; }
        .empty-cta {
          display: inline-flex; align-items: center; gap: 8px;
          padding: 13px 28px;
          background: var(--white); color: #000;
          font-family: 'Bebas Neue', sans-serif;
          font-size: 16px; letter-spacing: 0.12em;
          text-decoration: none;
          transition: background 0.2s, color 0.2s;
          position: relative; overflow: hidden;
        }
        .empty-cta::after {
          content: '';
          position: absolute; top: 0; left: -100%;
          width: 100%; height: 100%;
          background: var(--red);
          transition: left 0.3s cubic-bezier(0.16,1,0.3,1);
          z-index: 0;
        }
        .empty-cta:hover { color: var(--white); }
        .empty-cta:hover::after { left: 0; }
        .empty-cta span { position: relative; z-index: 1; }

        /* Grid */
        .grid {
          display: grid;
          gap: 1px;
          grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
          background: var(--border);
          border: 1px solid var(--border);
        }

        /* Card */
        .card {
          background: var(--bg);
          padding: 28px 26px 24px;
          display: flex; flex-direction: column;
          position: relative; overflow: hidden;
          transition: background 0.25s;
          opacity: 0; animation: fadeUp 0.5s ease forwards;
        }
        .card:hover { background: var(--surface-2); }

        /* Red sweep on hover */
        .card::before {
          content: '';
          position: absolute; top: 0; left: -100%;
          width: 100%; height: 2px;
          background: linear-gradient(90deg, transparent, var(--red), transparent);
          transition: left 0.4s ease;
        }
        .card:hover::before { left: 100%; }

        /* Left status stripe */
        .card-stripe {
          position: absolute; top: 0; left: 0;
          width: 2px; height: 100%;
        }
        .stripe-pending { background: #444; }
        .stripe-accepted { background: var(--white); }
        .stripe-rejected { background: var(--red); }

        .card:nth-child(1) { animation-delay: 0.05s; }
        .card:nth-child(2) { animation-delay: 0.12s; }
        .card:nth-child(3) { animation-delay: 0.19s; }
        .card:nth-child(4) { animation-delay: 0.26s; }
        .card:nth-child(5) { animation-delay: 0.33s; }
        .card:nth-child(6) { animation-delay: 0.40s; }
        .card:nth-child(n+7) { animation-delay: 0.44s; }

        /* Card meta */
        .card-meta {
          display: flex; align-items: center;
          justify-content: space-between;
          margin-bottom: 18px;
        }

        .status-badge {
          display: inline-flex; align-items: center; gap: 6px;
          font-size: 10px; font-weight: 600; letter-spacing: 0.14em;
          text-transform: uppercase; padding: 4px 10px; border-radius: 2px;
        }
        .status-badge::before {
          content: ''; width: 5px; height: 5px; border-radius: 50%; background: currentColor;
        }
        .badge-pending {
          background: rgba(255,255,255,0.04); color: #666;
          border: 1px solid #222;
        }
        .badge-accepted {
          background: rgba(255,255,255,0.08); color: var(--white);
          border: 1px solid rgba(255,255,255,0.14);
        }
        .badge-accepted::before { animation: pulse 1.5s ease-in-out infinite; }
        .badge-rejected {
          background: var(--red-dim); color: var(--red);
          border: 1px solid rgba(232,25,44,0.18);
        }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.25} }

        .card-date { font-size: 11px; color: var(--grey-dim); letter-spacing: 0.04em; font-variant-numeric: tabular-nums; }

        /* Post title */
        .card-post-title {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 22px; letter-spacing: 0.04em;
          line-height: 1.05; color: var(--white);
          margin-bottom: 10px;
        }

        .card-divider {
          width: 24px; height: 1px; background: var(--border-2);
          margin-bottom: 12px;
          transition: width 0.3s, background 0.3s;
        }
        .card:hover .card-divider { width: 40px; background: var(--red); }

        /* Message */
        .card-message {
          font-size: 13px; font-weight: 300; color: var(--grey);
          line-height: 1.65; flex: 1;
          display: -webkit-box;
          -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
          margin-bottom: 24px;
        }

        /* Price row */
        .price-row {
          display: grid; grid-template-columns: 1fr 1fr;
          gap: 12px; margin-bottom: 20px;
        }
        .price-block {
          padding: 14px 16px;
          background: var(--surface-2);
          border: 1px solid var(--border-2);
          position: relative;
        }
        .price-block::before {
          content: '';
          position: absolute; top: 0; left: 0;
          width: 2px; height: 100%;
        }
        .price-block.my-price::before { background: var(--white); }
        .price-block.budget::before { background: var(--grey-dim); }
        .price-label {
          font-size: 9px; letter-spacing: 0.18em; text-transform: uppercase;
          color: var(--grey-dim); margin-bottom: 4px;
        }
        .price-value {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 22px; letter-spacing: 0.04em; line-height: 1;
        }
        .price-value span {
          font-family: 'DM Sans', sans-serif;
          font-size: 11px; color: var(--grey); margin-right: 2px;
        }
        .my-price .price-value { color: var(--white); }
        .budget .price-value { color: var(--grey); }

        /* Deal/result alert */
        .result-alert {
          padding: 12px 14px;
          margin-bottom: 16px;
          border-radius: 0;
          font-size: 12px; font-weight: 500;
          letter-spacing: 0.04em;
          display: flex; align-items: center; gap: 8px;
        }
        .result-alert::before { content: ''; width: 4px; height: 4px; border-radius: 50%; background: currentColor; flex-shrink: 0; }
        .alert-accepted { background: rgba(255,255,255,0.05); color: var(--white); border: 1px solid rgba(255,255,255,0.1); }
        .alert-rejected { background: var(--red-dim); color: var(--red); border: 1px solid rgba(232,25,44,0.2); }
        .alert-closed { background: rgba(100,100,100,0.08); color: #666; border: 1px solid rgba(100,100,100,0.15); }

        /* View post CTA */
        .view-btn {
          display: block; width: 100%;
          padding: 13px;
          font-family: 'Bebas Neue', sans-serif;
          font-size: 15px; letter-spacing: 0.12em;
          text-align: center; text-decoration: none;
          background: transparent;
          border: 1px solid var(--border-2);
          color: var(--grey);
          position: relative; overflow: hidden;
          transition: color 0.25s, border-color 0.25s;
        }
        .view-btn::after {
          content: '';
          position: absolute; top: 0; left: -100%;
          width: 100%; height: 100%;
          background: var(--white);
          transition: left 0.3s cubic-bezier(0.16,1,0.3,1);
          z-index: 0;
        }
        .view-btn:hover { color: #000; border-color: var(--white); }
        .view-btn:hover::after { left: 0; }
        .view-btn span { position: relative; z-index: 1; }

        /* Summary bar */
        .summary-bar {
          display: flex; align-items: center; gap: 24px;
          margin-bottom: 28px;
          opacity: 0; animation: fadeUp 0.5s ease 0.18s forwards;
          flex-wrap: wrap;
        }
        .summary-item { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--grey-dim); }
        .summary-item strong { font-family: 'Bebas Neue', sans-serif; font-size: 20px; letter-spacing: 0.04em; color: var(--white); }
        .summary-sep { width: 1px; height: 16px; background: var(--border-2); }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        @media (max-width: 640px) {
          .inner { padding: 40px 18px 80px; }
          .grid { grid-template-columns: 1fr; }
          .filters { flex-wrap: wrap; }
        }
      `}</style>

      <main className="page">
        <div className="inner">

          {/* Back */}
          <a href="/posts" className="back-link">← Browse Posts</a>

          {/* Header */}
          <header className="header">
            <div className="eyebrow">
              <div className="eyebrow-line" />
              <span className="eyebrow-text">Seller View</span>
            </div>
            <h1 className="heading">My<br /><span>Offers</span></h1>
            <p className="subheading">Track all submitted offers and deal outcomes in real time.</p>
            <hr className="header-rule" />
          </header>

          {/* Loading */}
          {loading ? (
            <div className="loading-wrap">
              <div className="loader" />
              <span className="loading-text">Fetching your offers</span>
            </div>
          ) : offers.length === 0 ? (
            /* Empty */
            <div className="empty-wrap">
              <div className="empty-icon">◈</div>
              <h2 className="empty-title">No Offers Yet</h2>
              <p className="empty-sub">Start submitting offers to active marketplace posts.</p>
              <a href="/posts" className="empty-cta">
                <span>Browse Posts →</span>
              </a>
            </div>
          ) : (
            <>
              {/* Summary bar */}
              <div className="summary-bar">
                <div className="summary-item">
                  <strong>{offers.length}</strong>
                  <span>Total offers</span>
                </div>
                <div className="summary-sep" />
                <div className="summary-item">
                  <strong>{counts.accepted}</strong>
                  <span>Accepted</span>
                </div>
                <div className="summary-sep" />
                <div className="summary-item">
                  <strong>{counts.pending}</strong>
                  <span>Pending</span>
                </div>
                <div className="summary-sep" />
                <div className="summary-item">
                  <strong>{counts.rejected}</strong>
                  <span>Rejected</span>
                </div>
              </div>

              {/* Filter tabs */}
              <div className="filters">
                {(["all", "pending", "accepted", "rejected"] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`filter-btn ${filter === f ? "active" : ""}`}
                  >
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                    <span className="filter-count">{counts[f]}</span>
                  </button>
                ))}
              </div>

              {/* Grid */}
              {filtered.length === 0 ? (
                <div className="empty-wrap" style={{ marginTop: 0 }}>
                  <div className="empty-icon">◈</div>
                  <h2 className="empty-title">No {filter} offers</h2>
                  <p className="empty-sub">Nothing here yet in this category.</p>
                </div>
              ) : (
                <div className="grid">
                  {filtered.map(offer => (
                    <div
                      key={offer.id}
                      className={`card`}
                    >
                      {/* Left stripe */}
                      <div className={`card-stripe stripe-${offer.status}`} />

                      {/* Meta */}
                      <div className="card-meta">
                        <span className={`status-badge badge-${offer.status}`}>
                          {offer.status}
                        </span>
                        <span className="card-date">
                          {new Date(offer.created_at).toLocaleDateString("en-IN", {
                            day: "2-digit", month: "short", year: "numeric",
                          })}
                        </span>
                      </div>

                      {/* Post title */}
                      <h2 className="card-post-title">{offer.posts?.title}</h2>
                      <div className="card-divider" />

                      {/* Message */}
                      <p className="card-message">{offer.message}</p>

                      {/* Price comparison */}
                      <div className="price-row">
                        <div className="price-block my-price">
                          <p className="price-label">Your Offer</p>
                          <p className="price-value"><span>₹</span>{offer.price.toLocaleString("en-IN")}</p>
                        </div>
                        <div className="price-block budget">
                          <p className="price-label">Buyer Budget</p>
                          <p className="price-value"><span>₹</span>{offer.posts?.budget?.toLocaleString("en-IN")}</p>
                        </div>
                      </div>

                      {/* Result alerts */}
                      {offer.status === "accepted" && (
                        <div className="result-alert alert-accepted">
                          Your offer was accepted — deal confirmed 🎉
                        </div>
                      )}
                      {offer.status === "rejected" && (
                        <div className="result-alert alert-rejected">
                          This offer was not selected
                        </div>
                      )}
                      {offer.posts?.status === "closed" && offer.status === "pending" && (
                        <div className="result-alert alert-closed">
                          Deal closed — another offer was chosen
                        </div>
                      )}

                      {/* View post CTA */}
                      <Link href={`/posts/${offer.posts?.id}`} className="view-btn">
                        <span>VIEW POST →</span>
                      </Link>
                    </div>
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