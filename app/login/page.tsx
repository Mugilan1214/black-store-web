"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [success, setSuccess] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 60);
    return () => clearTimeout(t);
  }, []);

  /* ── canvas background ── */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf: number;
    let tick = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // dot grid
      ctx.fillStyle = "rgba(255,255,255,0.032)";
      const gap = 38;
      for (let x = gap / 2; x < canvas.width; x += gap)
        for (let y = gap / 2; y < canvas.height; y += gap) {
          ctx.beginPath(); ctx.arc(x, y, 1, 0, Math.PI * 2); ctx.fill();
        }
      // top-left glow
      const cx = canvas.width * 0.14, cy = canvas.height * 0.1;
      const r = 210 + Math.sin(tick * 0.018) * 28;
      const g1 = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g1.addColorStop(0, "rgba(220,0,0,0.15)");
      g1.addColorStop(1, "rgba(220,0,0,0)");
      ctx.fillStyle = g1; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      // bottom-right glow
      const cx2 = canvas.width * 0.88, cy2 = canvas.height * 0.9;
      const r2 = 170 + Math.sin(tick * 0.022 + 2) * 22;
      const g2 = ctx.createRadialGradient(cx2, cy2, 0, cx2, cy2, r2);
      g2.addColorStop(0, "rgba(200,0,0,0.1)");
      g2.addColorStop(1, "rgba(200,0,0,0)");
      ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(cx2, cy2, r2, 0, Math.PI * 2); ctx.fill();
      tick++; raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      setShake(true); setTimeout(() => setShake(false), 600); return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: password.trim(),
    });
    setLoading(false);
    if (error) {
      setShake(true); setTimeout(() => setShake(false), 600); alert(error.message);
    } else {
      setSuccess(true);
      setTimeout(() => router.push("/dashboard"), 1000);
    }
  };

  const inputStyle = (field: string): React.CSSProperties => ({
    display: "block",
    width: "100%",
    padding: "14px 16px",
    background: "#222222",
    border: `1.5px solid ${focusedField === field ? "#dc0000" : "#444444"}`,
    borderRadius: 4,
    color: "#ffffff",
    fontSize: 15,
    fontFamily: "inherit",
    fontWeight: 400,
    outline: "none",
    boxSizing: "border-box",
    boxShadow: focusedField === field ? "0 0 0 3px rgba(220,0,0,0.12)" : "none",
    transition: "border-color 0.25s, box-shadow 0.25s",
    caretColor: "#dc0000",
  });

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@300;400;500;600&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #000 !important; }
        .bs-input::placeholder { color: rgba(255,255,255,0.32) !important; }
        .bs-input:-webkit-autofill,
        .bs-input:-webkit-autofill:hover,
        .bs-input:-webkit-autofill:focus {
          -webkit-box-shadow: 0 0 0 1000px #222222 inset !important;
          -webkit-text-fill-color: #ffffff !important;
          caret-color: #dc0000 !important;
        }
        @keyframes bs-shake {
          0%,100%{transform:translateX(0)}
          20%{transform:translateX(-8px)}
          40%{transform:translateX(8px)}
          60%{transform:translateX(-5px)}
          80%{transform:translateX(3px)}
        }
        @keyframes bs-spin { to { transform: rotate(360deg); } }
        @keyframes bs-fadeUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        @keyframes bs-scaleBar { from{transform:scaleX(0)} to{transform:scaleX(1)} }
        @keyframes bs-pulse { 0%,100%{box-shadow:0 0 0 0 rgba(220,0,0,0.45)} 50%{box-shadow:0 0 0 14px rgba(220,0,0,0)} }
        @keyframes bs-blink { 0%,100%{opacity:1} 50%{opacity:0} }
        .bs-btn:hover { background: #dc0000 !important; color: #ffffff !important; letter-spacing: 0.24em !important; }
        .bs-link:hover { color: #dc0000 !important; }
        .bs-forgot:hover { color: #dc0000 !important; }
      `}</style>

      <main style={{
        minHeight: "100vh", background: "#000",
        display: "flex", alignItems: "center", justifyContent: "center",
        position: "relative", overflow: "hidden",
        fontFamily: "'DM Sans', sans-serif",
      }}>
        <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />

        {/* Card */}
        <div style={{
          position: "relative", zIndex: 10, width: 420,
          padding: "48px 44px 52px",
          background: "#0d0d0d",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: 4,
          opacity: mounted ? 1 : 0,
          transform: mounted ? "translateY(0)" : "translateY(28px)",
          transition: "opacity 0.7s cubic-bezier(.22,1,.36,1), transform 0.7s cubic-bezier(.22,1,.36,1)",
          animation: shake ? "bs-shake 0.5s cubic-bezier(.36,.07,.19,.97)" : "none",
        }}>

          {/* Red top bar */}
          {mounted && (
            <div style={{
              position: "absolute", top: 0, left: 0, right: 0, height: 3,
              background: "#dc0000", borderRadius: "4px 4px 0 0",
              transformOrigin: "left",
              animation: "bs-scaleBar 0.6s cubic-bezier(.22,1,.36,1) 0.2s both",
            }} />
          )}

          {/* Corner accents */}
          <div style={{ position: "absolute", top: 18, left: 18, width: 20, height: 20, borderTop: "2px solid rgba(220,0,0,0.45)", borderLeft: "2px solid rgba(220,0,0,0.45)", opacity: mounted ? 1 : 0, transition: "opacity 0.5s ease 0.9s" }} />
          <div style={{ position: "absolute", bottom: 18, right: 18, width: 20, height: 20, borderBottom: "2px solid rgba(220,0,0,0.45)", borderRight: "2px solid rgba(220,0,0,0.45)", opacity: mounted ? 1 : 0, transition: "opacity 0.5s ease 0.9s" }} />

          {/* Success overlay */}
          {success && (
            <div style={{
              position: "absolute", inset: 0, background: "#0d0d0d", borderRadius: 4,
              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
              gap: 14, zIndex: 20, animation: "bs-fadeUp 0.45s ease both",
            }}>
              <div style={{ width: 68, height: 68, borderRadius: "50%", border: "2px solid #dc0000", display: "flex", alignItems: "center", justifyContent: "center", animation: "bs-pulse 2s infinite" }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#dc0000" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 42, color: "#fff", letterSpacing: "0.06em" }}>Welcome Back.</div>
              <div style={{ fontSize: 13, color: "rgba(255,255,255,0.35)", letterSpacing: "0.04em" }}>Redirecting to dashboard…</div>
            </div>
          )}

          {/* Brand */}
          <div style={{
            display: "flex", alignItems: "center", gap: 10, marginBottom: 32,
            opacity: mounted ? 1 : 0, transform: mounted ? "translateY(0)" : "translateY(-10px)",
            transition: "opacity 0.5s ease 0.15s, transform 0.5s ease 0.15s",
          }}>
            <div style={{ width: 34, height: 34, background: "#dc0000", borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <path d="M16 10a4 4 0 01-8 0"/>
              </svg>
            </div>
            <span style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 26, letterSpacing: "0.14em", color: "#fff", lineHeight: 1 }}>
              BLACK <span style={{ color: "#dc0000" }}>STORE</span>
            </span>
          </div>

          {/* Eyebrow */}
          <p style={{
            fontSize: 11, fontWeight: 500, letterSpacing: "0.22em", textTransform: "uppercase",
            color: "#dc0000", marginBottom: 8,
            opacity: mounted ? 1 : 0, transform: mounted ? "translateY(0)" : "translateY(8px)",
            transition: "opacity 0.5s ease 0.3s, transform 0.5s ease 0.3s",
          }}>
            Welcome back
          </p>

          {/* Heading */}
          <h1 style={{
            fontFamily: "'Bebas Neue', sans-serif", fontSize: 66, lineHeight: 0.92,
            color: "#fff", letterSpacing: "0.02em", marginBottom: 34,
            opacity: mounted ? 1 : 0, transform: mounted ? "translateY(0)" : "translateY(14px)",
            transition: "opacity 0.55s ease 0.4s, transform 0.55s ease 0.4s",
          }}>
            S<span style={{ color: "#dc0000" }}>I</span>GN IN
          </h1>

          {/* Email */}
          <div style={{
            marginBottom: 18,
            opacity: mounted ? 1 : 0, transform: mounted ? "translateY(0)" : "translateY(10px)",
            transition: "opacity 0.5s ease 0.52s, transform 0.5s ease 0.52s",
          }}>
            <label style={{
              display: "block", fontSize: 10, fontWeight: 600, letterSpacing: "0.2em",
              textTransform: "uppercase", marginBottom: 8,
              color: focusedField === "email" ? "#dc0000" : "rgba(255,255,255,0.45)",
              transition: "color 0.25s",
            }}>
              Email Address
            </label>
            <input
              className="bs-input"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onFocus={() => setFocusedField("email")}
              onBlur={() => setFocusedField(null)}
              style={inputStyle("email")}
            />
          </div>

          {/* Password */}
          <div style={{
            marginBottom: 10,
            opacity: mounted ? 1 : 0, transform: mounted ? "translateY(0)" : "translateY(10px)",
            transition: "opacity 0.5s ease 0.62s, transform 0.5s ease 0.62s",
          }}>
            <label style={{
              display: "block", fontSize: 10, fontWeight: 600, letterSpacing: "0.2em",
              textTransform: "uppercase", marginBottom: 8,
              color: focusedField === "password" ? "#dc0000" : "rgba(255,255,255,0.45)",
              transition: "color 0.25s",
            }}>
              Password
            </label>
            <input
              className="bs-input"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onFocus={() => setFocusedField("password")}
              onBlur={() => setFocusedField(null)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              style={inputStyle("password")}
            />
          </div>

          {/* Forgot password */}
          <div style={{
            textAlign: "right", marginBottom: 28,
            opacity: mounted ? 1 : 0, transition: "opacity 0.4s ease 0.68s",
          }}>
            <a className="bs-forgot" href="/forgot-password" style={{
              fontSize: 12, color: "rgba(255,255,255,0.35)", textDecoration: "none",
              fontWeight: 500, letterSpacing: "0.04em", transition: "color 0.2s",
            }}>
              Forgot password?
            </a>
          </div>

          {/* Divider */}
          <div style={{
            height: 1, background: "rgba(255,255,255,0.08)", marginBottom: 24,
            opacity: mounted ? 1 : 0, transition: "opacity 0.4s ease 0.72s",
          }} />

          {/* Button */}
          <div style={{
            opacity: mounted ? 1 : 0, transform: mounted ? "translateY(0)" : "translateY(8px)",
            transition: "opacity 0.5s ease 0.76s, transform 0.5s ease 0.76s",
          }}>
            <button
              className="bs-btn"
              onClick={handleLogin}
              disabled={loading}
              style={{
                width: "100%", padding: "16px",
                background: "#ffffff", color: "#000000",
                border: "none", borderRadius: 4,
                fontFamily: "'DM Sans', sans-serif", fontSize: 13, fontWeight: 600,
                letterSpacing: "0.18em", textTransform: "uppercase",
                cursor: loading ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
                transition: "background 0.3s, color 0.3s, letter-spacing 0.3s",
                opacity: loading ? 0.75 : 1,
              }}
            >
              {loading && (
                <span style={{
                  width: 14, height: 14,
                  border: "2px solid rgba(0,0,0,0.25)",
                  borderTopColor: "currentColor",
                  borderRadius: "50%", display: "inline-block",
                  animation: "bs-spin 0.7s linear infinite",
                }} />
              )}
              {loading ? "Signing in…" : "Sign In"}
            </button>
          </div>

          {/* Register link */}
          <p style={{
            textAlign: "center", marginTop: 22, fontSize: 13,
            color: "rgba(255,255,255,0.3)",
            opacity: mounted ? 1 : 0, transition: "opacity 0.4s ease 0.88s",
          }}>
            Don&apos;t have an account?{" "}
            <a className="bs-link" href="/register" style={{
              color: "#ffffff", textDecoration: "none", fontWeight: 600, transition: "color 0.2s",
            }}>
              Register
            </a>
          </p>
        </div>
      </main>
    </>
  );
}