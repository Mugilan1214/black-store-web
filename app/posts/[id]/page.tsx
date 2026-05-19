"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

interface Post {
  id: string;
  user_id: string;
  title: string;
  description: string;
  budget: number;
  status: string;
}

interface Offer {
  id: string;
  price: number;
  message: string;
  status: string;
  created_at: string;
}

export default function PostDetailsPage() {
  const params = useParams();

  const [post, setPost] = useState<Post | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [price, setPrice] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [accepting, setAccepting] = useState<string | null>(null);

  useEffect(() => {
    if (params?.id) {
      fetchCurrentUser();
      fetchPost();
      fetchOffers();
    }
  }, [params]);

  const fetchCurrentUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) setCurrentUserId(user.id);
  };

  const fetchPost = async () => {
    const { data, error } = await supabase
      .from("posts").select("*").eq("id", params.id).single();
    if (!error) setPost(data);
  };

  const fetchOffers = async () => {
    const { data, error } = await supabase
      .from("offers").select("*").eq("post_id", params.id)
      .order("created_at", { ascending: false });
    if (!error) setOffers(data || []);
  };

  const handleSubmitOffer = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { alert("Please login"); return; }
    if (post?.user_id === user.id) { alert("You cannot submit an offer to your own post"); return; }
    if (post?.status === "closed") { alert("Deal already closed"); return; }
    setSubmitting(true);
    const { error } = await supabase.from("offers").insert([{
      post_id: params.id, seller_id: user.id, price: Number(price), message,
    }]);
    if (error) { alert(error.message); }
    else { setPrice(""); setMessage(""); fetchOffers(); }
    setSubmitting(false);
  };

  const handleAcceptOffer = async (offerId: string) => {
    if (post?.user_id !== currentUserId) { alert("Only post owner can accept offers"); return; }
    setAccepting(offerId);
    const { error: e1 } = await supabase.from("offers").update({ status: "accepted" }).eq("id", offerId);
    if (e1) { alert(e1.message); setAccepting(null); return; }
    await supabase.from("offers").update({ status: "rejected" }).eq("post_id", params.id).neq("id", offerId);
    await supabase.from("posts").update({ status: "closed" }).eq("id", params.id);
    fetchPost(); fetchOffers();
    setAccepting(null);
  };

  const isOwner = post?.user_id === currentUserId;
  const isClosed = post?.status === "closed";

  if (!post) {
    return (
      <>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@300;400;500&display=swap');
          body { background: #000; font-family: 'DM Sans', sans-serif; }
          .loading-screen {
            min-height: 100vh; display: flex; flex-direction: column;
            align-items: center; justify-content: center; gap: 20px; background: #000;
          }
          .loader {
            width: 40px; height: 40px; position: relative;
          }
          .loader::before, .loader::after {
            content: ''; position: absolute; inset: 0;
            border-radius: 50%; border: 2px solid transparent;
          }
          .loader::before { border-top-color: #e8192c; animation: spin 0.9s linear infinite; }
          .loader::after { border-bottom-color: rgba(232,25,44,0.2); animation: spin 1.4s linear infinite reverse; }
          @keyframes spin { to { transform: rotate(360deg); } }
          .loading-label { font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase; color: #444; }
        `}</style>
        <div className="loading-screen">
          <div className="loader" />
          <span className="loading-label">Loading post</span>
        </div>
      </>
    );
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,700;1,300&display=swap');

        :root {
          --bg: #000000;
          --surface: #080808;
          --surface-2: #101010;
          --border: #1a1a1a;
          --border-2: #242424;
          --red: #e8192c;
          --red-dim: rgba(232,25,44,0.1);
          --red-glow: rgba(232,25,44,0.22);
          --white: #ffffff;
          --grey: #888;
          --grey-dim: #444;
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

        /* ambient glow */
        .page::before {
          content: '';
          position: fixed;
          top: -20%; right: -10%;
          width: 55%; height: 55%;
          background: radial-gradient(ellipse, rgba(232,25,44,0.06) 0%, transparent 70%);
          pointer-events: none; z-index: 0;
        }

        /* grain */
        .page::after {
          content: '';
          position: fixed; inset: 0;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
          pointer-events: none; z-index: 0; opacity: 0.5;
        }

        .inner {
          position: relative; z-index: 1;
          max-width: 860px; margin: 0 auto;
          padding: 56px 28px 100px;
        }

        /* back link */
        .back-link {
          display: inline-flex; align-items: center; gap: 8px;
          font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase;
          color: var(--grey-dim); text-decoration: none;
          margin-bottom: 40px;
          transition: color 0.2s;
          opacity: 0;
          animation: fadeUp 0.5s ease 0.05s forwards;
        }
        .back-link:hover { color: var(--white); }
        .back-link-arrow { font-size: 14px; }

        /* ── Post card ── */
        .post-card {
          border: 1px solid var(--border);
          background: var(--surface);
          padding: 44px 40px 40px;
          position: relative;
          overflow: hidden;
          opacity: 0;
          animation: fadeUp 0.65s cubic-bezier(0.16,1,0.3,1) 0.1s forwards;
        }

        /* top red accent bar */
        .post-card::before {
          content: '';
          position: absolute; top: 0; left: 0; right: 0;
          height: 2px;
          background: linear-gradient(90deg, var(--red) 0%, transparent 60%);
        }

        /* corner cut */
        .post-card::after {
          content: '';
          position: absolute; bottom: 0; right: 0;
          width: 0; height: 0;
          border-style: solid;
          border-width: 0 0 52px 52px;
          border-color: transparent transparent var(--border-2) transparent;
        }

        .post-header {
          display: flex; align-items: center;
          justify-content: space-between;
          margin-bottom: 28px;
          flex-wrap: wrap; gap: 12px;
        }

        .status-badge {
          display: inline-flex; align-items: center; gap: 7px;
          font-size: 10px; font-weight: 600;
          letter-spacing: 0.16em; text-transform: uppercase;
          padding: 5px 12px;
          border-radius: 2px;
        }
        .status-badge::before {
          content: ''; width: 5px; height: 5px; border-radius: 50%; background: currentColor;
        }
        .badge-open {
          background: rgba(255,255,255,0.04);
          color: var(--white);
          border: 1px solid rgba(255,255,255,0.1);
        }
        .badge-open::before { animation: pulse 1.5s ease-in-out infinite; }
        .badge-closed {
          background: var(--red-dim);
          color: var(--red);
          border: 1px solid rgba(232,25,44,0.18);
        }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.25} }

        .post-id {
          font-size: 11px; color: var(--grey-dim);
          letter-spacing: 0.08em; font-variant-numeric: tabular-nums;
        }

        .post-title {
          font-family: 'Bebas Neue', sans-serif;
          font-size: clamp(36px, 6vw, 64px);
          line-height: 0.95; letter-spacing: 0.03em;
          color: var(--white); margin-bottom: 16px;
        }

        .divider-accent {
          width: 40px; height: 2px;
          background: var(--red);
          margin-bottom: 20px;
        }

        .post-description {
          font-size: 15px; font-weight: 300;
          color: var(--grey); line-height: 1.75;
          margin-bottom: 36px;
        }

        .budget-block {
          display: inline-flex; flex-direction: column;
          gap: 4px; margin-bottom: 36px;
          padding: 20px 28px;
          border: 1px solid var(--border-2);
          background: var(--surface-2);
          position: relative;
        }
        .budget-block::before {
          content: ''; position: absolute;
          top: 0; left: 0; width: 3px; height: 100%;
          background: var(--red);
        }
        .budget-label-text {
          font-size: 10px; letter-spacing: 0.18em;
          text-transform: uppercase; color: var(--grey-dim);
        }
        .budget-value {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 44px; letter-spacing: 0.04em;
          line-height: 1; color: var(--white);
        }
        .budget-value span {
          font-family: 'DM Sans', sans-serif;
          font-size: 16px; font-weight: 400;
          color: var(--grey); margin-right: 4px;
        }

        /* ── Offer Form ── */
        .form-section {
          border-top: 1px solid var(--border);
          padding-top: 36px;
          opacity: 0;
          animation: fadeUp 0.55s ease 0.25s forwards;
        }

        .section-eyebrow {
          display: flex; align-items: center; gap: 10px;
          margin-bottom: 24px;
        }
        .section-eyebrow-line { width: 20px; height: 2px; background: var(--red); }
        .section-eyebrow-text {
          font-size: 10px; letter-spacing: 0.2em;
          text-transform: uppercase; color: var(--red);
        }

        .section-title {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 28px; letter-spacing: 0.05em;
          color: var(--white); margin-bottom: 20px;
        }

        .form-input, .form-textarea {
          width: 100%; background: var(--surface-2);
          border: 1px solid var(--border-2);
          color: var(--white);
          font-family: 'DM Sans', sans-serif;
          font-size: 14px; font-weight: 300;
          padding: 14px 16px;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
          border-radius: 0;
          -webkit-appearance: none;
        }
        .form-input { margin-bottom: 12px; }
        .form-textarea { height: 120px; resize: none; margin-bottom: 16px; }
        .form-input:focus, .form-textarea:focus {
          border-color: var(--red);
          box-shadow: 0 0 0 1px var(--red-dim);
        }
        .form-input::placeholder, .form-textarea::placeholder { color: var(--grey-dim); }
        .form-input:disabled, .form-textarea:disabled { opacity: 0.35; cursor: not-allowed; }

        .btn-submit {
          width: 100%; padding: 16px;
          font-family: 'Bebas Neue', sans-serif;
          font-size: 18px; letter-spacing: 0.12em;
          cursor: pointer; border: none; outline: none;
          position: relative; overflow: hidden;
          transition: all 0.25s ease;
        }
        .btn-submit-active {
          background: var(--white); color: #000;
        }
        .btn-submit-active:hover {
          background: var(--red); color: var(--white);
          box-shadow: 0 0 32px var(--red-glow);
        }
        .btn-submit-disabled {
          background: var(--surface-2); color: var(--grey-dim);
          border: 1px solid var(--border-2); cursor: not-allowed;
        }
        .btn-submit-loading {
          opacity: 0.6; cursor: wait;
        }

        /* ── Offers section ── */
        .offers-section {
          margin-top: 56px;
          opacity: 0;
          animation: fadeUp 0.6s ease 0.35s forwards;
        }

        .offers-header {
          display: flex; align-items: baseline; gap: 14px;
          margin-bottom: 28px;
        }
        .offers-title {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 38px; letter-spacing: 0.04em; color: var(--white);
        }
        .offers-count {
          font-size: 12px; letter-spacing: 0.12em;
          text-transform: uppercase; color: var(--grey-dim);
        }

        .empty-offers {
          border: 1px solid var(--border);
          padding: 56px 24px;
          text-align: center;
        }
        .empty-offers-icon { font-size: 32px; opacity: 0.2; margin-bottom: 12px; }
        .empty-offers-text { font-size: 14px; color: var(--grey-dim); letter-spacing: 0.05em; }

        .offers-list { display: flex; flex-direction: column; gap: 2px; }

        /* Offer card */
        .offer-card {
          background: var(--surface);
          border: 1px solid var(--border);
          padding: 28px 28px 24px;
          position: relative;
          overflow: hidden;
          transition: background 0.25s, border-color 0.25s;
          opacity: 0;
          animation: fadeUp 0.5s ease forwards;
        }

        .offer-card:nth-child(1) { animation-delay: 0.4s; }
        .offer-card:nth-child(2) { animation-delay: 0.48s; }
        .offer-card:nth-child(3) { animation-delay: 0.56s; }
        .offer-card:nth-child(4) { animation-delay: 0.64s; }
        .offer-card:nth-child(n+5) { animation-delay: 0.7s; }

        .offer-card:hover { background: var(--surface-2); border-color: var(--border-2); }

        /* left status stripe */
        .offer-card::before {
          content: '';
          position: absolute; top: 0; left: 0;
          width: 2px; height: 100%;
        }
        .offer-card.status-pending::before { background: #555; }
        .offer-card.status-accepted::before { background: var(--white); }
        .offer-card.status-rejected::before { background: var(--red); }

        .offer-top {
          display: flex; align-items: flex-start;
          justify-content: space-between;
          margin-bottom: 16px; gap: 12px; flex-wrap: wrap;
        }

        .offer-price-label {
          font-size: 10px; letter-spacing: 0.16em;
          text-transform: uppercase; color: var(--grey-dim);
          margin-bottom: 5px;
        }
        .offer-price {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 36px; letter-spacing: 0.04em;
          line-height: 1; color: var(--white);
        }
        .offer-price span {
          font-family: 'DM Sans', sans-serif;
          font-size: 14px; color: var(--grey);
          margin-right: 3px; font-weight: 400;
        }

        .offer-status-badge {
          font-size: 10px; font-weight: 600;
          letter-spacing: 0.14em; text-transform: uppercase;
          padding: 4px 10px; border-radius: 2px;
          white-space: nowrap; flex-shrink: 0;
        }
        .offer-badge-pending { background: rgba(255,255,255,0.04); color: #666; border: 1px solid #222; }
        .offer-badge-accepted { background: rgba(255,255,255,0.08); color: var(--white); border: 1px solid rgba(255,255,255,0.15); }
        .offer-badge-rejected { background: var(--red-dim); color: var(--red); border: 1px solid rgba(232,25,44,0.18); }

        .offer-message {
          font-size: 14px; font-weight: 300;
          color: var(--grey); line-height: 1.7;
          margin-bottom: 16px;
        }

        .offer-date {
          font-size: 11px; color: var(--grey-dim);
          letter-spacing: 0.05em; margin-bottom: 20px;
          font-variant-numeric: tabular-nums;
        }

        .btn-accept {
          width: 100%; padding: 14px;
          font-family: 'Bebas Neue', sans-serif;
          font-size: 16px; letter-spacing: 0.14em;
          background: transparent;
          border: 1px solid var(--border-2);
          color: var(--grey);
          cursor: pointer; outline: none;
          transition: all 0.25s ease;
          position: relative; overflow: hidden;
        }
        .btn-accept::after {
          content: '';
          position: absolute; top: 0; left: -100%;
          width: 100%; height: 100%;
          background: var(--white);
          transition: left 0.3s cubic-bezier(0.16,1,0.3,1);
          z-index: 0;
        }
        .btn-accept:hover { color: #000; border-color: var(--white); }
        .btn-accept:hover::after { left: 0; }
        .btn-accept span { position: relative; z-index: 1; }
        .btn-accept:disabled { opacity: 0.4; cursor: wait; }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        @media (max-width: 600px) {
          .inner { padding: 36px 18px 80px; }
          .post-card { padding: 28px 22px 28px; }
          .offer-card { padding: 22px 18px 18px; }
          .budget-block { padding: 16px 20px; }
        }
      `}</style>

      <main className="page">
        <div className="inner">

          {/* Back */}
          <a href="/posts" className="back-link">
            <span className="back-link-arrow">←</span>
            <span>All Posts</span>
          </a>

          {/* Post Card */}
          <div className="post-card">
            <div className="post-header">
              <span className={`status-badge ${isClosed ? "badge-closed" : "badge-open"}`}>
                {post.status}
              </span>
              <span className="post-id">#{post.id.slice(0, 8).toUpperCase()}</span>
            </div>

            <h1 className="post-title">{post.title}</h1>
            <div className="divider-accent" />
            <p className="post-description">{post.description}</p>

            <div className="budget-block">
              <span className="budget-label-text">Buyer Budget</span>
              <span className="budget-value">
                <span>₹</span>
                {post.budget.toLocaleString("en-IN")}
              </span>
            </div>

            {/* Submit Offer Form */}
            {!isOwner && (
              <div className="form-section">
                <div className="section-eyebrow">
                  <div className="section-eyebrow-line" />
                  <span className="section-eyebrow-text">Place a Bid</span>
                </div>
                <h2 className="section-title">Submit Your Offer</h2>

                <input
                  type="number"
                  placeholder="Your offer price (₹)"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  disabled={isClosed}
                  className="form-input"
                />
                <textarea
                  placeholder="Describe your offer, timeline, or pitch..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  disabled={isClosed}
                  className="form-textarea"
                />
                <button
                  onClick={handleSubmitOffer}
                  disabled={isClosed || submitting}
                  className={`btn-submit ${
                    isClosed
                      ? "btn-submit-disabled"
                      : submitting
                      ? "btn-submit-disabled btn-submit-loading"
                      : "btn-submit-active"
                  }`}
                >
                  {isClosed ? "DEAL CLOSED" : submitting ? "SUBMITTING..." : "SUBMIT OFFER →"}
                </button>
              </div>
            )}
          </div>

          {/* Offers Section */}
          <div className="offers-section">
            <div className="offers-header">
              <h2 className="offers-title">Offers</h2>
              <span className="offers-count">{offers.length} submitted</span>
            </div>

            {offers.length === 0 ? (
              <div className="empty-offers">
                <div className="empty-offers-icon">◈</div>
                <p className="empty-offers-text">No offers submitted yet</p>
              </div>
            ) : (
              <div className="offers-list">
                {offers.map((offer) => (
                  <div
                    key={offer.id}
                    className={`offer-card status-${offer.status}`}
                  >
                    <div className="offer-top">
                      <div>
                        <p className="offer-price-label">Offer Price</p>
                        <p className="offer-price">
                          <span>₹</span>
                          {offer.price.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <span className={`offer-status-badge ${
                        offer.status === "accepted"
                          ? "offer-badge-accepted"
                          : offer.status === "rejected"
                          ? "offer-badge-rejected"
                          : "offer-badge-pending"
                      }`}>
                        {offer.status}
                      </span>
                    </div>

                    <p className="offer-message">{offer.message}</p>
                    <p className="offer-date">
                      {new Date(offer.created_at).toLocaleString("en-IN", {
                        day: "2-digit", month: "short", year: "numeric",
                        hour: "2-digit", minute: "2-digit",
                      })}
                    </p>

                    {!isClosed && isOwner && offer.status === "pending" && (
                      <button
                        onClick={() => handleAcceptOffer(offer.id)}
                        disabled={accepting === offer.id}
                        className="btn-accept"
                      >
                        <span>{accepting === offer.id ? "ACCEPTING..." : "ACCEPT THIS OFFER →"}</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </main>
    </>
  );
}