"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function CreatePostPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleCreatePost = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { alert("Please login first"); return; }

    setSubmitting(true);
    const { error } = await supabase.from("posts").insert([{
      user_id: user.id,
      title: title.trim(),
      description: description.trim(),
      budget: Number(budget),
    }]);

    if (error) {
      alert(error.message);
    } else {
      setSuccess(true);
      setTitle("");
      setDescription("");
      setBudget("");
      setTimeout(() => setSuccess(false), 3000);
    }
    setSubmitting(false);
  };

  const isReady = title.trim() && description.trim() && budget;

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
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 40px 20px;
          position: relative;
          overflow: hidden;
        }

        /* Ambient glow — bottom left this time for variety */
        .page::before {
          content: '';
          position: fixed;
          bottom: -20%; left: -10%;
          width: 55%; height: 55%;
          background: radial-gradient(ellipse, rgba(232,25,44,0.07) 0%, transparent 68%);
          pointer-events: none; z-index: 0;
        }

        /* Grain */
        .page::after {
          content: '';
          position: fixed; inset: 0;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
          pointer-events: none; z-index: 0; opacity: 0.5;
        }

        /* Decorative vertical lines */
        .v-lines {
          position: fixed;
          inset: 0; z-index: 0; pointer-events: none;
          display: flex; justify-content: space-between;
          padding: 0 8vw;
        }
        .v-line {
          width: 1px; height: 100%;
          background: linear-gradient(to bottom, transparent 0%, var(--border) 20%, var(--border) 80%, transparent 100%);
          opacity: 0.5;
        }

        .card {
          position: relative; z-index: 1;
          width: 100%; max-width: 560px;
          background: var(--surface);
          border: 1px solid var(--border);
          padding: 0;
          overflow: hidden;
          opacity: 0;
          animation: fadeUp 0.7s cubic-bezier(0.16,1,0.3,1) 0.05s forwards;
        }

        /* Top accent line */
        .card::before {
          content: '';
          position: absolute; top: 0; left: 0; right: 0;
          height: 2px;
          background: linear-gradient(90deg, var(--red) 0%, transparent 55%);
        }

        /* Corner cut */
        .card::after {
          content: '';
          position: absolute; bottom: 0; right: 0;
          width: 0; height: 0;
          border-style: solid;
          border-width: 0 0 44px 44px;
          border-color: transparent transparent var(--border-2) transparent;
        }

        /* Card header band */
        .card-head {
          padding: 36px 40px 28px;
          border-bottom: 1px solid var(--border);
          position: relative;
        }

        .eyebrow {
          display: flex; align-items: center; gap: 10px;
          margin-bottom: 14px;
        }
        .eyebrow-line { width: 20px; height: 2px; background: var(--red); }
        .eyebrow-text {
          font-size: 10px; letter-spacing: 0.22em;
          text-transform: uppercase; color: var(--red);
        }

        .card-title {
          font-family: 'Bebas Neue', sans-serif;
          font-size: 42px; letter-spacing: 0.04em;
          line-height: 0.95; color: var(--white);
        }

        .card-subtitle {
          margin-top: 10px;
          font-size: 13px; font-weight: 300;
          color: var(--grey); line-height: 1.6;
        }

        /* Form body */
        .card-body {
          padding: 32px 40px 36px;
          display: flex; flex-direction: column; gap: 0;
        }

        .field {
          margin-bottom: 16px;
          opacity: 0;
          animation: fadeUp 0.5s ease forwards;
        }
        .field:nth-child(1) { animation-delay: 0.2s; }
        .field:nth-child(2) { animation-delay: 0.28s; }
        .field:nth-child(3) { animation-delay: 0.36s; }
        .field:nth-child(4) { animation-delay: 0.44s; }

        .field-label {
          display: block;
          font-size: 10px; letter-spacing: 0.18em;
          text-transform: uppercase; color: var(--grey-dim);
          margin-bottom: 8px;
        }

        .field-input, .field-textarea {
          width: 100%;
          background: var(--surface-2);
          border: 1px solid var(--border-2);
          color: var(--white);
          font-family: 'DM Sans', sans-serif;
          font-size: 14px; font-weight: 300;
          padding: 13px 15px;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
          border-radius: 0;
          -webkit-appearance: none;
        }
        .field-textarea {
          height: 130px;
          resize: none;
        }
        .field-input:focus, .field-textarea:focus {
          border-color: var(--red);
          box-shadow: 0 0 0 1px var(--red-dim);
          background: #0d0d0d;
        }
        .field-input::placeholder, .field-textarea::placeholder { color: var(--grey-dim); }

        /* Budget input wrapper with ₹ prefix */
        .budget-wrap {
          position: relative;
        }
        .budget-prefix {
          position: absolute; left: 15px; top: 50%; transform: translateY(-50%);
          font-family: 'DM Sans', sans-serif;
          font-size: 14px; color: var(--grey-dim);
          pointer-events: none; z-index: 1;
        }
        .budget-wrap .field-input {
          padding-left: 30px;
        }

        /* Character count */
        .char-count {
          display: flex; justify-content: flex-end;
          margin-top: 5px;
          font-size: 10px; color: var(--grey-dim); letter-spacing: 0.05em;
        }

        /* Divider */
        .form-divider {
          border: none; border-top: 1px solid var(--border);
          margin-bottom: 24px;
        }

        /* Submit button */
        .btn-submit {
          width: 100%;
          padding: 16px;
          font-family: 'Bebas Neue', sans-serif;
          font-size: 18px; letter-spacing: 0.14em;
          border: none; outline: none;
          cursor: pointer;
          position: relative; overflow: hidden;
          transition: all 0.3s ease;
          opacity: 0;
          animation: fadeUp 0.5s ease 0.5s forwards;
        }

        .btn-ready {
          background: var(--white);
          color: #000;
        }
        .btn-ready::after {
          content: '';
          position: absolute; top: 0; left: -100%;
          width: 100%; height: 100%;
          background: var(--red);
          transition: left 0.35s cubic-bezier(0.16,1,0.3,1);
          z-index: 0;
        }
        .btn-ready:hover { color: var(--white); box-shadow: 0 0 40px var(--red-glow); }
        .btn-ready:hover::after { left: 0; }
        .btn-ready span { position: relative; z-index: 1; }

        .btn-disabled {
          background: var(--surface-2);
          color: var(--grey-dim);
          border: 1px solid var(--border-2);
          cursor: not-allowed;
        }

        .btn-loading {
          background: var(--grey-dim);
          color: #000;
          cursor: wait;
        }

        /* Success toast */
        .toast {
          position: fixed; bottom: 32px; left: 50%;
          transform: translateX(-50%) translateY(80px);
          background: var(--white); color: #000;
          font-family: 'Bebas Neue', sans-serif;
          font-size: 15px; letter-spacing: 0.12em;
          padding: 14px 28px;
          display: flex; align-items: center; gap: 12px;
          z-index: 100;
          transition: transform 0.45s cubic-bezier(0.16,1,0.3,1), opacity 0.45s ease;
          opacity: 0;
          pointer-events: none;
          border-left: 4px solid var(--red);
        }
        .toast.show {
          transform: translateX(-50%) translateY(0);
          opacity: 1;
        }
        .toast-dot {
          width: 7px; height: 7px; border-radius: 50%;
          background: var(--red); flex-shrink: 0;
        }

        /* Back link */
        .back-link {
          display: inline-flex; align-items: center; gap: 8px;
          font-size: 11px; letter-spacing: 0.14em;
          text-transform: uppercase; color: var(--grey-dim);
          text-decoration: none;
          margin-bottom: 24px;
          transition: color 0.2s;
          opacity: 0;
          animation: fadeUp 0.4s ease 0s forwards;
          position: relative; z-index: 1;
        }
        .back-link:hover { color: var(--white); }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        @media (max-width: 520px) {
          .card-head, .card-body { padding-left: 24px; padding-right: 24px; }
          .card-title { font-size: 34px; }
        }
      `}</style>

      {/* Decorative lines */}
      <div className="v-lines">
        {[...Array(5)].map((_, i) => <div key={i} className="v-line" />)}
      </div>

      {/* Success toast */}
      <div className={`toast ${success ? "show" : ""}`}>
        <div className="toast-dot" />
        POST PUBLISHED SUCCESSFULLY
      </div>

      <main className="page">
        <div style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 560 }}>
          <a href="/posts" className="back-link">← All Posts</a>

          <div className="card">
            {/* Header */}
            <div className="card-head">
              <div className="eyebrow">
                <div className="eyebrow-line" />
                <span className="eyebrow-text">New Listing</span>
              </div>
              <h1 className="card-title">Post a<br />Requirement</h1>
              <p className="card-subtitle">
                Describe what you need — sellers will submit competitive offers directly.
              </p>
            </div>

            {/* Form */}
            <div className="card-body">
              <div className="field">
                <label className="field-label">Post Title</label>
                <input
                  type="text"
                  placeholder="e.g. Need 500 units of custom hoodies"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="field-input"
                  maxLength={100}
                />
                <div className="char-count">{title.length}/100</div>
              </div>

              <div className="field">
                <label className="field-label">Description</label>
                <textarea
                  placeholder="Describe your requirement in detail — specifications, quantity, quality, timeline..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="field-textarea"
                  maxLength={800}
                />
                <div className="char-count">{description.length}/800</div>
              </div>

              <div className="field">
                <label className="field-label">Your Budget</label>
                <div className="budget-wrap">
                  <span className="budget-prefix">₹</span>
                  <input
                    type="number"
                    placeholder="0"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="field-input"
                    min={0}
                  />
                </div>
              </div>

              <hr className="form-divider" />

              <button
                onClick={handleCreatePost}
                disabled={!isReady || submitting}
                className={`btn-submit ${
                  submitting
                    ? "btn-loading"
                    : !isReady
                    ? "btn-disabled"
                    : "btn-ready"
                }`}
              >
                <span>
                  {submitting ? "PUBLISHING..." : "PUBLISH POST →"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}