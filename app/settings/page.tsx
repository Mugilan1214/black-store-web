"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { User, Lock, Bell, Shield, LogOut, Save, Eye, EyeOff, CheckCircle2 } from "lucide-react";

export default function SettingsPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [notifOffers, setNotifOffers] = useState(true);
  const [notifAccepted, setNotifAccepted] = useState(true);
  const [notifRejected, setNotifRejected] = useState(false);
  const [notifClosed, setNotifClosed] = useState(true);

  const [activeTab, setActiveTab] = useState<"profile" | "security" | "notifications">("profile");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ show: boolean; msg: string; ok: boolean }>({ show: false, msg: "", ok: true });

  useEffect(() => { fetchUser(); }, []);

  const fetchUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { router.push("/login"); return; }
    setEmail(user.email || "");
    setUserId(user.id);
    setDisplayName(user.user_metadata?.display_name || "");
    setBio(user.user_metadata?.bio || "");
  };

  const showToast = (msg: string, ok = true) => {
    setToast({ show: true, msg, ok });
    setTimeout(() => setToast(t => ({ ...t, show: false })), 3000);
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    const { error } = await supabase.auth.updateUser({
      data: { display_name: displayName.trim(), bio: bio.trim() },
    });
    setSaving(false);
    if (error) showToast(error.message, false);
    else showToast("Profile updated successfully");
  };

  const handleChangePassword = async () => {
    if (!newPassword || newPassword !== confirmPassword) {
      showToast("Passwords do not match", false); return;
    }
    if (newPassword.length < 6) {
      showToast("Password must be at least 6 characters", false); return;
    }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSaving(false);
    if (error) showToast(error.message, false);
    else {
      showToast("Password changed successfully");
      setNewPassword(""); setConfirmPassword("");
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const initials = (displayName || email).slice(0, 2).toUpperCase();

  const TABS = [
    { key: "profile" as const, label: "Profile", icon: <User size={15} /> },
    { key: "security" as const, label: "Security", icon: <Lock size={15} /> },
    { key: "notifications" as const, label: "Notifications", icon: <Bell size={15} /> },
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,700&display=swap');

        :root {
          --bg: #000000; --surface: #080808; --surface-2: #101010;
          --border: #1a1a1a; --border-2: #252525;
          --red: #e8192c; --red-dim: rgba(232,25,44,0.10); --red-glow: rgba(232,25,44,0.22);
          --white: #ffffff; --grey: #888; --grey-dim: #3e3e3e;
        }
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: var(--bg); font-family: 'DM Sans', sans-serif; }

        .page { min-height: 100vh; background: var(--bg); color: var(--white); position: relative; overflow-x: hidden; }
        .page::before {
          content: ''; position: fixed; bottom: -20%; right: -10%;
          width: 50%; height: 50%;
          background: radial-gradient(ellipse, rgba(232,25,44,0.05) 0%, transparent 70%);
          pointer-events: none; z-index: 0;
        }
        .page::after {
          content: ''; position: fixed; inset: 0;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
          pointer-events: none; z-index: 0; opacity: 0.5;
        }

        .inner { position: relative; z-index: 1; max-width: 860px; margin: 0 auto; padding: 56px 32px 100px; }

        .back-link {
          display: inline-flex; align-items: center; gap: 8px;
          font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase;
          color: var(--grey-dim); text-decoration: none; margin-bottom: 40px;
          transition: color 0.2s; opacity: 0; animation: fadeUp 0.4s ease forwards;
        }
        .back-link:hover { color: var(--white); }

        .header { margin-bottom: 44px; opacity: 0; animation: fadeUp 0.65s cubic-bezier(0.16,1,0.3,1) 0.08s forwards; }
        .eyebrow { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
        .eyebrow-line { width: 24px; height: 2px; background: var(--red); }
        .eyebrow-text { font-size: 10px; letter-spacing: 0.22em; text-transform: uppercase; color: var(--red); }
        .heading { font-family: 'Bebas Neue', sans-serif; font-size: clamp(44px, 6vw, 76px); line-height: 0.93; letter-spacing: 0.02em; color: var(--white); }
        .heading span { color: var(--red); }
        .subheading { margin-top: 12px; font-size: 13px; font-weight: 300; color: var(--grey); line-height: 1.65; }
        .header-rule { border: none; border-top: 1px solid var(--border); margin-top: 28px; }

        .avatar-strip {
          display: flex; align-items: center; gap: 20px;
          padding: 24px 28px; background: var(--surface); border: 1px solid var(--border);
          margin-bottom: 2px; position: relative; overflow: hidden;
          opacity: 0; animation: fadeUp 0.5s ease 0.18s forwards;
        }
        .avatar-strip::before {
          content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px;
          background: linear-gradient(90deg, var(--red) 0%, transparent 55%);
        }
        .avatar {
          width: 56px; height: 56px; background: var(--red); flex-shrink: 0;
          display: flex; align-items: center; justify-content: center;
          font-family: 'Bebas Neue', sans-serif; font-size: 22px; letter-spacing: 0.06em; color: var(--white);
        }
        .avatar-name { font-family: 'Bebas Neue', sans-serif; font-size: 22px; letter-spacing: 0.06em; color: var(--white); }
        .avatar-email { font-size: 12px; color: var(--grey); margin-top: 2px; font-weight: 300; }

        .tabs {
          display: flex; background: var(--border);
          border: 1px solid var(--border); border-bottom: none;
          opacity: 0; animation: fadeUp 0.5s ease 0.22s forwards;
        }
        .tab-btn {
          flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px;
          padding: 14px 20px; background: var(--surface); border: none; outline: none;
          cursor: pointer; color: var(--grey); font-family: 'DM Sans', sans-serif;
          font-size: 13px; font-weight: 500; transition: all 0.2s;
          border-right: 1px solid var(--border); position: relative;
        }
        .tab-btn:last-child { border-right: none; }
        .tab-btn.active { background: var(--bg); color: var(--white); }
        .tab-btn.active::after {
          content: ''; position: absolute; bottom: 0; left: 0; right: 0;
          height: 2px; background: var(--red);
        }
        .tab-btn:hover:not(.active) { color: var(--white); background: var(--surface-2); }

        .panel {
          background: var(--surface); border: 1px solid var(--border);
          padding: 36px 32px 32px;
          opacity: 0; animation: fadeUp 0.45s ease 0.28s forwards;
        }

        .section-title {
          font-family: 'Bebas Neue', sans-serif; font-size: 22px; letter-spacing: 0.06em;
          color: var(--white); margin-bottom: 24px;
          display: flex; align-items: center; gap: 10px;
        }
        .section-title-icon { color: var(--red); }

        .field { margin-bottom: 20px; }
        .field-label { display: block; font-size: 10px; letter-spacing: 0.18em; text-transform: uppercase; color: var(--grey-dim); margin-bottom: 8px; }
        .field-input, .field-textarea {
          width: 100%; background: var(--surface-2); border: 1px solid var(--border-2);
          color: var(--white); font-family: 'DM Sans', sans-serif; font-size: 14px; font-weight: 300;
          padding: 13px 15px; outline: none; transition: border-color 0.2s, box-shadow 0.2s;
          border-radius: 0; -webkit-appearance: none;
        }
        .field-textarea { height: 96px; resize: none; }
        .field-input:focus, .field-textarea:focus { border-color: var(--red); box-shadow: 0 0 0 1px var(--red-dim); }
        .field-input::placeholder, .field-textarea::placeholder { color: var(--grey-dim); }
        .field-input:disabled { opacity: 0.4; cursor: not-allowed; }

        .pw-wrap { position: relative; }
        .pw-toggle {
          position: absolute; right: 13px; top: 50%; transform: translateY(-50%);
          background: none; border: none; cursor: pointer; color: var(--grey-dim);
          padding: 0; display: flex; align-items: center; transition: color 0.2s;
        }
        .pw-toggle:hover { color: var(--white); }
        .pw-wrap .field-input { padding-right: 42px; }

        .field-divider { border: none; border-top: 1px solid var(--border); margin: 28px 0; }

        .btn-save {
          display: inline-flex; align-items: center; gap: 8px; padding: 14px 28px;
          font-family: 'Bebas Neue', sans-serif; font-size: 17px; letter-spacing: 0.12em;
          border: none; outline: none; cursor: pointer;
          position: relative; overflow: hidden; transition: all 0.25s ease;
          background: var(--white); color: #000;
        }
        .btn-save::after {
          content: ''; position: absolute; top: 0; left: -100%;
          width: 100%; height: 100%; background: var(--red);
          transition: left 0.32s cubic-bezier(0.16,1,0.3,1); z-index: 0;
        }
        .btn-save:hover { color: var(--white); box-shadow: 0 0 32px var(--red-glow); }
        .btn-save:hover::after { left: 0; }
        .btn-save span { position: relative; z-index: 1; display: flex; align-items: center; gap: 8px; }
        .btn-save:disabled { opacity: 0.4; cursor: wait; }

        .toggle-row {
          display: flex; align-items: center; justify-content: space-between;
          padding: 18px 0; border-bottom: 1px solid var(--border);
        }
        .toggle-row:last-of-type { border-bottom: none; }
        .toggle-label { font-size: 14px; font-weight: 500; color: var(--white); margin-bottom: 3px; }
        .toggle-sub { font-size: 12px; color: var(--grey); font-weight: 300; }
        .toggle {
          width: 44px; height: 24px; background: var(--border-2); border: 1px solid var(--border-2);
          border-radius: 12px; position: relative; cursor: pointer;
          transition: background 0.25s, border-color 0.25s; flex-shrink: 0; appearance: none; outline: none;
        }
        .toggle::after {
          content: ''; position: absolute; width: 16px; height: 16px; border-radius: 50%;
          background: var(--grey); top: 3px; left: 3px; transition: transform 0.25s, background 0.25s;
        }
        .toggle:checked { background: rgba(232,25,44,0.15); border-color: rgba(232,25,44,0.3); }
        .toggle:checked::after { transform: translateX(20px); background: var(--red); }

        .danger-zone {
          margin-top: 40px; padding: 24px 28px;
          border: 1px solid rgba(232,25,44,0.15); background: var(--red-dim);
          position: relative; overflow: hidden;
          opacity: 0; animation: fadeUp 0.5s ease 0.4s forwards;
        }
        .danger-zone::before {
          content: ''; position: absolute; top: 0; left: 0; right: 0;
          height: 1px; background: rgba(232,25,44,0.3);
        }
        .danger-title {
          font-family: 'Bebas Neue', sans-serif; font-size: 18px; letter-spacing: 0.08em;
          color: var(--red); margin-bottom: 6px; display: flex; align-items: center; gap: 8px;
        }
        .danger-sub { font-size: 12px; color: var(--grey); margin-bottom: 18px; font-weight: 300; }
        .btn-logout {
          display: inline-flex; align-items: center; gap: 8px; padding: 11px 22px;
          background: transparent; border: 1px solid rgba(232,25,44,0.3);
          color: var(--red); cursor: pointer; outline: none;
          font-family: 'Bebas Neue', sans-serif; font-size: 15px; letter-spacing: 0.1em; transition: all 0.25s;
        }
        .btn-logout:hover { background: var(--red); color: var(--white); box-shadow: 0 0 28px var(--red-glow); }

        .toast {
          position: fixed; bottom: 32px; left: 50%;
          transform: translateX(-50%) translateY(80px);
          font-family: 'Bebas Neue', sans-serif; font-size: 14px; letter-spacing: 0.12em;
          padding: 13px 24px; display: flex; align-items: center; gap: 10px;
          z-index: 100; transition: transform 0.4s cubic-bezier(0.16,1,0.3,1), opacity 0.4s ease;
          opacity: 0; pointer-events: none;
        }
        .toast.show { transform: translateX(-50%) translateY(0); opacity: 1; }
        .toast.ok { background: var(--white); color: #000; border-left: 4px solid var(--red); }
        .toast.err { background: var(--red); color: var(--white); border-left: 4px solid #800; }
        .toast-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--red); flex-shrink: 0; }
        .toast.err .toast-dot { background: #fff; }

        @keyframes fadeUp { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }

        @media (max-width: 600px) {
          .inner { padding: 40px 18px 80px; }
          .panel { padding: 24px 18px; }
          .avatar-strip { padding: 20px 18px; }
          .tab-btn { font-size: 11px; padding: 12px 8px; gap: 5px; }
        }
      `}</style>

      <div className={`toast ${toast.show ? "show" : ""} ${toast.ok ? "ok" : "err"}`}>
        <div className="toast-dot" />
        {toast.msg.toUpperCase()}
      </div>

      <main className="page">
        <div className="inner">

          <a href="/dashboard" className="back-link">← Dashboard</a>

          <header className="header">
            <div className="eyebrow">
              <div className="eyebrow-line" />
              <span className="eyebrow-text">Account</span>
            </div>
            <h1 className="heading">Set<span>tings</span></h1>
            <p className="subheading">Manage your profile, security, and notification preferences.</p>
            <hr className="header-rule" />
          </header>

          {/* Avatar strip */}
          <div className="avatar-strip">
            <div className="avatar">{initials}</div>
            <div>
              <div className="avatar-name">{displayName || email.split("@")[0]}</div>
              <div className="avatar-email">{email}</div>
            </div>
          </div>

          {/* Tabs */}
          <div className="tabs">
            {TABS.map(t => (
              <button key={t.key} onClick={() => setActiveTab(t.key)} className={`tab-btn ${activeTab === t.key ? "active" : ""}`}>
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          {/* Panel */}
          <div className="panel" key={activeTab}>

            {activeTab === "profile" && (
              <>
                <div className="section-title"><span className="section-title-icon"><User size={18} /></span>Profile Info</div>
                <div className="field">
                  <label className="field-label">Email Address</label>
                  <input className="field-input" value={email} disabled />
                </div>
                <div className="field">
                  <label className="field-label">Display Name</label>
                  <input className="field-input" placeholder="How you appear to other users" value={displayName} onChange={e => setDisplayName(e.target.value)} maxLength={40} />
                </div>
                <div className="field">
                  <label className="field-label">Bio</label>
                  <textarea className="field-textarea" placeholder="Tell sellers a bit about yourself or your business..." value={bio} onChange={e => setBio(e.target.value)} maxLength={200} />
                </div>
                <button onClick={handleSaveProfile} disabled={saving} className="btn-save">
                  <span><Save size={14} />{saving ? "Saving..." : "Save Profile"}</span>
                </button>
              </>
            )}

            {activeTab === "security" && (
              <>
                <div className="section-title"><span className="section-title-icon"><Lock size={18} /></span>Change Password</div>
                <div className="field">
                  <label className="field-label">New Password</label>
                  <div className="pw-wrap">
                    <input type={showNew ? "text" : "password"} className="field-input" placeholder="Min 6 characters" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
                    <button className="pw-toggle" onClick={() => setShowNew(v => !v)} type="button">{showNew ? <EyeOff size={15} /> : <Eye size={15} />}</button>
                  </div>
                </div>
                <div className="field">
                  <label className="field-label">Confirm New Password</label>
                  <div className="pw-wrap">
                    <input type={showConfirm ? "text" : "password"} className="field-input" placeholder="Repeat new password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
                    <button className="pw-toggle" onClick={() => setShowConfirm(v => !v)} type="button">{showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}</button>
                  </div>
                </div>
                {newPassword && confirmPassword && (
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, marginBottom: 20, fontWeight: 500, color: newPassword === confirmPassword ? "#00c864" : "#e8192c" }}>
                    {newPassword === confirmPassword ? <><CheckCircle2 size={13} /> Passwords match</> : <><Shield size={13} /> Passwords do not match</>}
                  </div>
                )}
                <button onClick={handleChangePassword} disabled={saving || !newPassword || !confirmPassword} className="btn-save">
                  <span><Lock size={14} />{saving ? "Updating..." : "Update Password"}</span>
                </button>
                <hr className="field-divider" />
                <div className="section-title" style={{ marginBottom: 12 }}><span className="section-title-icon"><Shield size={18} /></span>Account Info</div>
                <div style={{ fontSize: 12, color: "var(--grey)", lineHeight: 1.7, fontWeight: 300 }}>
                  <div>User ID: <span style={{ color: "var(--grey-dim)", fontVariantNumeric: "tabular-nums" }}>{userId.slice(0, 20)}…</span></div>
                  <div style={{ marginTop: 4 }}>Auth provider: <span style={{ color: "var(--grey-dim)" }}>Email / Password</span></div>
                </div>
              </>
            )}

            {activeTab === "notifications" && (
              <>
                <div className="section-title"><span className="section-title-icon"><Bell size={18} /></span>Notification Preferences</div>
                {[
                  { label: "New Offer Received", sub: "When a seller submits an offer on your post", value: notifOffers, set: setNotifOffers },
                  { label: "Offer Accepted", sub: "When your submitted offer gets accepted by the buyer", value: notifAccepted, set: setNotifAccepted },
                  { label: "Offer Rejected", sub: "When your submitted offer is rejected", value: notifRejected, set: setNotifRejected },
                  { label: "Deal Closed", sub: "When a post you've interacted with is closed", value: notifClosed, set: setNotifClosed },
                ].map(item => (
                  <div className="toggle-row" key={item.label}>
                    <div>
                      <div className="toggle-label">{item.label}</div>
                      <div className="toggle-sub">{item.sub}</div>
                    </div>
                    <input type="checkbox" className="toggle" checked={item.value} onChange={e => item.set(e.target.checked)} />
                  </div>
                ))}
                <div style={{ marginTop: 28 }}>
                  <button onClick={() => showToast("Preferences saved")} className="btn-save">
                    <span><Save size={14} />Save Preferences</span>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Danger Zone */}
          <div className="danger-zone">
            <div className="danger-title"><LogOut size={16} /> Session</div>
            <p className="danger-sub">Sign out of your Black Store account on this device.</p>
            <button onClick={handleLogout} className="btn-logout"><LogOut size={14} /> Sign Out</button>
          </div>

        </div>
      </main>
    </>
  );
}