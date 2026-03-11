import { useState, useEffect, useRef, useCallback } from "react";
import { Truck, Package, CheckCircle2, Clock, Search, MapPin, Radio, Navigation, Zap, Database, Wifi, ChevronRight, Plus, X, ArrowRight, AlertTriangle, RefreshCw, User, Settings, Bell } from "lucide-react";

// ─── FONTS ────────────────────────────────────────────────────────────────────
const FontLoader = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=JetBrains+Mono:wght@300;400;500;600&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #060a12; }
    ::-webkit-scrollbar { width: 4px; }
    ::-webkit-scrollbar-track { background: #0d1420; }
    ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 2px; }
    @keyframes ping { 0%,100%{transform:scale(1);opacity:1} 50%{transform:scale(2.2);opacity:0} }
    @keyframes slide-in { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
    @keyframes flash { 0%,100%{background:transparent} 50%{background:rgba(56,189,248,0.08)} }
    @keyframes truck-move { 0%{left:0%} 100%{left:calc(100% - 24px)} }
    @keyframes scanline { 0%{top:-2px} 100%{top:100%} }
    @keyframes pulse-glow { 0%,100%{box-shadow:0 0 0 0 rgba(251,191,36,0.4)} 50%{box-shadow:0 0 0 8px rgba(251,191,36,0)} }
    .slide-in { animation: slide-in 0.25s ease forwards; }
    .flash { animation: flash 0.6s ease; }
  `}</style>
);

// ─── DATA ─────────────────────────────────────────────────────────────────────
const INITIAL_SHIPMENTS = [
  { id: "SHP-001", trackingId: "TRK-9821", status: "In Transit", origin: "Chicago, IL", destination: "Detroit, MI", customer: "Nexus Corp", driver: "Marcus Webb", vehicle: "Kenworth T680", weight: "2,400 kg", eta: "14:32", progress: 68, x: 54, y: 38, dx: 0.15, dy: 0.05, lastPing: "2s ago" },
  { id: "SHP-002", trackingId: "TRK-9822", status: "Pending",    origin: "Columbus, OH", destination: "Pittsburgh, PA", customer: "Apex Industries", driver: "Sarah Chen", vehicle: "Volvo VNL 760", weight: "840 kg", eta: "17:15", progress: 0, x: 72, y: 44, dx: 0, dy: 0, lastPing: "Awaiting" },
  { id: "SHP-003", trackingId: "TRK-9819", status: "Delivered",  origin: "Indianapolis, IN", destination: "Louisville, KY", customer: "Meridian LLC", driver: "Ray Torres", vehicle: "Freightliner", weight: "1,200 kg", eta: "Delivered 11:47", progress: 100, x: 62, y: 72, dx: 0, dy: 0, lastPing: "Done" },
  { id: "SHP-004", trackingId: "TRK-9824", status: "In Transit", origin: "Memphis, TN", destination: "Nashville, TN", customer: "Delta Freight", driver: "Kim Nakamura", vehicle: "Peterbilt 579", weight: "3,100 kg", eta: "15:50", progress: 41, x: 42, y: 68, dx: 0.12, dy: -0.08, lastPing: "8s ago" },
  { id: "SHP-005", trackingId: "TRK-9825", status: "In Transit", origin: "St. Louis, MO", destination: "Kansas City, MO", customer: "Vortex Supply", driver: "Dave Okafor", vehicle: "Kenworth W900", weight: "975 kg", eta: "13:10", progress: 82, x: 28, y: 48, dx: -0.18, dy: 0.03, lastPing: "1s ago" },
];

const STATUS_CFG = {
  "In Transit": { color: "#fbbf24", bg: "rgba(251,191,36,0.1)",  border: "rgba(251,191,36,0.3)", label: "IN TRANSIT" },
  "Pending":    { color: "#38bdf8", bg: "rgba(56,189,248,0.1)",  border: "rgba(56,189,248,0.3)", label: "PENDING" },
  "Delivered":  { color: "#34d399", bg: "rgba(52,211,153,0.1)",  border: "rgba(52,211,153,0.3)", label: "DELIVERED" },
  "Exception":  { color: "#f87171", bg: "rgba(248,113,113,0.1)", border: "rgba(248,113,113,0.3)", label: "EXCEPTION" },
};

// ─── MOCK MAP ─────────────────────────────────────────────────────────────────
function MapView({ shipments, activeId, onSelect }) {
  const cities = [
    { name: "Chicago", x: 55, y: 28 }, { name: "Detroit", x: 72, y: 22 },
    { name: "Columbus", x: 74, y: 38 }, { name: "Pittsburgh", x: 82, y: 30 },
    { name: "Indianapolis", x: 63, y: 44 }, { name: "Louisville", x: 65, y: 54 },
    { name: "Memphis", x: 52, y: 68 }, { name: "Nashville", x: 62, y: 60 },
    { name: "St. Louis", x: 44, y: 46 }, { name: "Kansas City", x: 28, y: 40 },
    { name: "Cincinnati", x: 72, y: 46 }, { name: "Cleveland", x: 78, y: 24 },
  ];

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", background: "#07101e", overflow: "hidden", borderRadius: 12 }}>
      {/* Grid */}
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.07 }}>
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#38bdf8" strokeWidth="0.5"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
      </svg>

      {/* Scanline */}
      <div style={{ position: "absolute", left: 0, right: 0, height: 1, background: "linear-gradient(90deg,transparent,rgba(56,189,248,0.15),transparent)", animation: "scanline 6s linear infinite", pointerEvents: "none" }} />

      {/* Glow center */}
      <div style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", width: 300, height: 200, background: "radial-gradient(ellipse,rgba(56,189,248,0.04) 0%,transparent 70%)", pointerEvents: "none" }} />

      {/* Route lines between active shipments */}
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
        {shipments.filter(s => s.status === "In Transit").map(s => (
          <line key={s.id + "-route"}
            x1={`${s.x}%`} y1={`${s.y}%`}
            x2={`${s.x + (s.dx * 20)}%`} y2={`${s.y + (s.dy * 20)}%`}
            stroke={activeId === s.id ? "#fbbf24" : "rgba(56,189,248,0.2)"}
            strokeWidth={activeId === s.id ? 1.5 : 1}
            strokeDasharray="4 4"
          />
        ))}
      </svg>

      {/* City dots */}
      {cities.map(c => (
        <div key={c.name} style={{ position: "absolute", left: `${c.x}%`, top: `${c.y}%`, transform: "translate(-50%,-50%)" }}>
          <div style={{ width: 4, height: 4, borderRadius: "50%", background: "rgba(56,189,248,0.3)" }} />
          <div style={{ position: "absolute", left: 8, top: "50%", transform: "translateY(-50%)", fontSize: 9, color: "rgba(148,163,184,0.4)", whiteSpace: "nowrap", fontFamily: "JetBrains Mono" }}>{c.name}</div>
        </div>
      ))}

      {/* Driver markers */}
      {shipments.map(s => {
        const cfg = STATUS_CFG[s.status];
        const isActive = s.id === activeId;
        return (
          <div key={s.id} onClick={() => onSelect(s.id)}
            style={{ position: "absolute", left: `${s.x}%`, top: `${s.y}%`, transform: "translate(-50%,-50%)", cursor: "pointer", zIndex: isActive ? 10 : 5 }}>
            {/* Pulse ring */}
            {s.status === "In Transit" && (
              <div style={{ position: "absolute", inset: -8, borderRadius: "50%", border: `1px solid ${cfg.color}`, opacity: 0.4, animation: "ping 2s ease infinite" }} />
            )}
            {/* Marker */}
            <div style={{ width: isActive ? 18 : 12, height: isActive ? 18 : 12, borderRadius: "50%", background: cfg.color, border: `2px solid ${isActive ? "#fff" : cfg.color}`, boxShadow: isActive ? `0 0 16px ${cfg.color}` : `0 0 6px ${cfg.color}66`, transition: "all 0.3s ease" }} />
            {/* Label on active */}
            {isActive && (
              <div style={{ position: "absolute", left: 22, top: "50%", transform: "translateY(-50%)", background: "#0d1420", border: `1px solid ${cfg.color}44`, borderRadius: 6, padding: "3px 8px", whiteSpace: "nowrap", fontSize: 11, color: cfg.color, fontFamily: "JetBrains Mono" }}>
                {s.driver.split(" ")[0]} · {s.trackingId}
              </div>
            )}
          </div>
        );
      })}

      {/* Live badge */}
      <div style={{ position: "absolute", top: 12, right: 12, display: "flex", alignItems: "center", gap: 6, background: "rgba(13,20,32,0.9)", border: "1px solid rgba(52,211,153,0.3)", borderRadius: 6, padding: "5px 10px" }}>
        <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#34d399", animation: "ping 1.5s ease infinite" }} />
        <span style={{ fontSize: 11, color: "#34d399", fontFamily: "JetBrains Mono", fontWeight: 600, letterSpacing: 2 }}>LIVE</span>
      </div>

      {/* Active coords */}
      {activeId && (() => { const s = shipments.find(x => x.id === activeId); return s ? (
        <div style={{ position: "absolute", bottom: 12, right: 12, background: "rgba(13,20,32,0.9)", border: "1px solid rgba(30,41,59,0.8)", borderRadius: 6, padding: "4px 10px", fontFamily: "JetBrains Mono", fontSize: 10, color: "#475569" }}>
          {(38 + s.y * 0.04).toFixed(4)}°N &nbsp; {(87 - s.x * 0.06).toFixed(4)}°W
        </div>
      ) : null; })()}

      {/* Map label */}
      <div style={{ position: "absolute", bottom: 12, left: 12, fontFamily: "JetBrains Mono", fontSize: 10, color: "#1e3a5f", display: "flex", alignItems: "center", gap: 4 }}>
        <MapPin size={10} /> Midwest Region · Interactive Map Placeholder
      </div>
    </div>
  );
}

// ─── SHIPMENT CARD ─────────────────────────────────────────────────────────────
function ShipmentCard({ s, isActive, isFlashing, onClick }) {
  const cfg = STATUS_CFG[s.status];
  return (
    <div onClick={onClick} className={isFlashing ? "flash" : ""}
      style={{ cursor: "pointer", borderRadius: 10, border: `1px solid ${isActive ? cfg.color + "55" : "rgba(30,41,59,0.7)"}`, background: isActive ? cfg.bg : "rgba(13,20,32,0.6)", padding: "14px 16px", transition: "all 0.2s", marginBottom: 8, position: "relative", overflow: "hidden" }}>
      {isActive && <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 3, background: cfg.color, borderRadius: "10px 0 0 10px" }} />}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <span style={{ fontFamily: "JetBrains Mono", fontSize: 13, fontWeight: 600, color: "#e2e8f0", letterSpacing: 1 }}>{s.trackingId}</span>
            <span style={{ fontSize: 10, padding: "2px 8px", borderRadius: 20, border: `1px solid ${cfg.border}`, background: cfg.bg, color: cfg.color, fontFamily: "JetBrains Mono", fontWeight: 500, letterSpacing: 1 }}>
              {s.status === "In Transit" && <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: cfg.color, marginRight: 5, animation: "ping 1.5s ease infinite" }} />}
              {cfg.label}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#64748b", fontFamily: "JetBrains Mono", marginBottom: 10 }}>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.origin}</span>
            <ArrowRight size={10} style={{ flexShrink: 0, color: "#334155" }} />
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.destination}</span>
          </div>

          {/* Progress bar */}
          <div style={{ height: 3, background: "rgba(30,41,59,0.8)", borderRadius: 2, overflow: "hidden", marginBottom: 4 }}>
            <div style={{ height: "100%", width: `${s.progress}%`, background: cfg.color, borderRadius: 2, transition: "width 1s ease", boxShadow: `0 0 8px ${cfg.color}66` }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#334155", fontFamily: "JetBrains Mono" }}>
            <span>{s.progress}% complete</span>
            <span style={{ color: "#475569" }}>ETA {s.eta}</span>
          </div>
        </div>

        {/* Driver info */}
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <div style={{ fontSize: 11, color: "#94a3b8", fontFamily: "JetBrains Mono", marginBottom: 2 }}>{s.driver}</div>
          <div style={{ fontSize: 10, color: "#334155", fontFamily: "JetBrains Mono", marginBottom: 6 }}>{s.vehicle}</div>
          {s.status === "In Transit" && (
            <div style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, padding: "2px 6px", borderRadius: 4, background: isFlashing ? "rgba(56,189,248,0.15)" : "rgba(15,23,42,0.8)", color: isFlashing ? "#38bdf8" : "#334155", fontFamily: "JetBrains Mono", transition: "all 0.3s" }}>
              <Radio size={9} style={{ color: isFlashing ? "#38bdf8" : "#334155" }} />
              {isFlashing ? "ping" : s.lastPing}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── CREATE SHIPMENT MODAL ─────────────────────────────────────────────────────
function CreateModal({ onClose, onCreate }) {
  const [form, setForm] = useState({ trackingId: `TRK-${9830 + Math.floor(Math.random() * 10)}`, origin: "", destination: "", customer: "", driver: "", weight: "", cargo: "" });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const inputStyle = { width: "100%", background: "rgba(7,16,30,0.8)", border: "1px solid rgba(30,41,59,0.8)", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontFamily: "JetBrains Mono", fontSize: 12, outline: "none" };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)" }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="slide-in" style={{ background: "#0a1422", border: "1px solid rgba(30,41,59,0.9)", borderRadius: 16, padding: 28, width: 480, maxWidth: "90vw" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h2 style={{ fontFamily: "Syne", fontSize: 18, color: "#e2e8f0", fontWeight: 800 }}>NEW SHIPMENT</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#475569", cursor: "pointer" }}><X size={18} /></button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {[["Tracking ID", "trackingId"], ["Customer", "customer"], ["Origin City", "origin"], ["Destination City", "destination"], ["Driver Name", "driver"], ["Cargo Weight", "weight"]].map(([label, key]) => (
            <div key={key}>
              <div style={{ fontSize: 10, color: "#475569", fontFamily: "JetBrains Mono", letterSpacing: 2, marginBottom: 5, textTransform: "uppercase" }}>{label}</div>
              <input value={form[key]} onChange={e => set(key, e.target.value)} style={inputStyle} placeholder={label} />
            </div>
          ))}
        </div>

        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 10, color: "#475569", fontFamily: "JetBrains Mono", letterSpacing: 2, marginBottom: 5, textTransform: "uppercase" }}>Cargo Description</div>
          <input value={form.cargo} onChange={e => set("cargo", e.target.value)} style={inputStyle} placeholder="e.g. Electronics, Machinery..." />
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
          <button onClick={onClose} style={{ flex: 1, padding: "10px", background: "transparent", border: "1px solid rgba(30,41,59,0.8)", borderRadius: 8, color: "#475569", fontFamily: "JetBrains Mono", fontSize: 12, cursor: "pointer" }}>Cancel</button>
          <button onClick={() => { if (form.origin && form.destination && form.customer) { onCreate(form); onClose(); } }}
            style={{ flex: 2, padding: "10px", background: "#fbbf24", border: "none", borderRadius: 8, color: "#0a0f1a", fontFamily: "JetBrains Mono", fontSize: 12, fontWeight: 600, cursor: "pointer", letterSpacing: 1 }}>
            CREATE SHIPMENT
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── DETAIL PANEL ─────────────────────────────────────────────────────────────
function DetailPanel({ shipment, onStatusChange, onClose }) {
  if (!shipment) return null;
  const cfg = STATUS_CFG[shipment.status];
  const statuses = ["Pending", "In Transit", "Delivered", "Exception"];

  return (
    <div className="slide-in" style={{ background: "#0a1422", border: "1px solid rgba(30,41,59,0.8)", borderRadius: 12, padding: 20, marginTop: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <span style={{ fontFamily: "Syne", fontSize: 15, color: "#e2e8f0", fontWeight: 800 }}>{shipment.trackingId} — DETAILS</span>
        <button onClick={onClose} style={{ background: "none", border: "none", color: "#475569", cursor: "pointer" }}><X size={16} /></button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
        {[["Customer", shipment.customer], ["Driver", shipment.driver], ["Vehicle", shipment.vehicle], ["Weight", shipment.weight], ["Origin", shipment.origin], ["Destination", shipment.destination]].map(([k, v]) => (
          <div key={k} style={{ background: "rgba(7,16,30,0.6)", borderRadius: 8, padding: "10px 12px" }}>
            <div style={{ fontSize: 9, color: "#334155", fontFamily: "JetBrains Mono", letterSpacing: 2, marginBottom: 4, textTransform: "uppercase" }}>{k}</div>
            <div style={{ fontSize: 12, color: "#94a3b8", fontFamily: "JetBrains Mono" }}>{v}</div>
          </div>
        ))}
      </div>

      <div>
        <div style={{ fontSize: 10, color: "#475569", fontFamily: "JetBrains Mono", letterSpacing: 2, marginBottom: 8, textTransform: "uppercase" }}>Update Status</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {statuses.map(st => {
            const c = STATUS_CFG[st];
            return (
              <button key={st} onClick={() => onStatusChange(shipment.id, st)}
                style={{ padding: "6px 12px", borderRadius: 6, border: `1px solid ${shipment.status === st ? c.color : "rgba(30,41,59,0.8)"}`, background: shipment.status === st ? c.bg : "transparent", color: shipment.status === st ? c.color : "#475569", fontFamily: "JetBrains Mono", fontSize: 11, cursor: "pointer", transition: "all 0.2s", fontWeight: shipment.status === st ? 600 : 400 }}>
                {st}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── TOAST ────────────────────────────────────────────────────────────────────
function Toast({ toasts }) {
  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 200, display: "flex", flexDirection: "column", gap: 8 }}>
      {toasts.map(t => (
        <div key={t.id} className="slide-in" style={{ background: "#0d1420", border: `1px solid ${t.color || "rgba(30,41,59,0.8)"}`, borderRadius: 8, padding: "10px 16px", display: "flex", alignItems: "center", gap: 10, minWidth: 260, boxShadow: `0 4px 24px rgba(0,0,0,0.4)` }}>
          <Zap size={13} style={{ color: t.color || "#fbbf24", flexShrink: 0 }} />
          <span style={{ fontFamily: "JetBrains Mono", fontSize: 12, color: "#94a3b8" }}>{t.message}</span>
        </div>
      ))}
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [shipments, setShipments] = useState(INITIAL_SHIPMENTS);
  const [activeId, setActiveId] = useState("SHP-001");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [flashIds, setFlashIds] = useState(new Set());
  const [pingCount, setPingCount] = useState(0);
  const [connected, setConnected] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [activeTab, setActiveTab] = useState("dashboard"); // dashboard | admin
  const [cacheHits, setCacheHits] = useState(0);
  const toastId = useRef(0);

  const addToast = useCallback((message, color) => {
    const id = ++toastId.current;
    setToasts(t => [...t, { id, message, color }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3000);
  }, []);

  // Simulate Socket.io connection
  useEffect(() => {
    const t = setTimeout(() => { setConnected(true); addToast("Socket.io connected", "#34d399"); }, 1200);
    return () => clearTimeout(t);
  }, []);

  // Simulate driver pings
  useEffect(() => {
    if (!connected) return;
    const interval = setInterval(() => {
      setShipments(prev => {
        const active = prev.filter(s => s.status === "In Transit");
        if (!active.length) return prev;
        const target = active[Math.floor(Math.random() * active.length)];
        const noise = () => (Math.random() - 0.5) * 0.4;
        return prev.map(s => s.id === target.id
          ? { ...s, x: Math.max(10, Math.min(90, s.x + s.dx + noise())), y: Math.max(10, Math.min(90, s.y + s.dy + noise())), lastPing: "just now", progress: Math.min(s.progress + (Math.random() * 0.3), s.status === "In Transit" ? 99 : 100) }
          : s);
      });
      setFlashIds(prev => {
        const next = new Set(prev);
        // flash random active shipment
        setShipments(s => {
          const active = s.filter(x => x.status === "In Transit");
          if (active.length) next.add(active[Math.floor(Math.random() * active.length)].id);
          return s;
        });
        return next;
      });
      setPingCount(c => c + 1);
      setTimeout(() => setFlashIds(new Set()), 700);
      // Simulate Redis cache hit occasionally
      if (Math.random() > 0.6) setCacheHits(c => c + 1);
    }, 2800);
    return () => clearInterval(interval);
  }, [connected]);

  const handleStatusChange = (id, newStatus) => {
    setShipments(prev => prev.map(s => s.id === id
      ? { ...s, status: newStatus, progress: newStatus === "Delivered" ? 100 : newStatus === "Pending" ? 0 : s.progress }
      : s));
    addToast(`${id}: status → ${newStatus}`, STATUS_CFG[newStatus]?.color);
  };

  const handleCreate = (form) => {
    const newShipment = {
      id: `SHP-00${shipments.length + 1}`,
      trackingId: form.trackingId,
      status: "Pending",
      origin: form.origin,
      destination: form.destination,
      customer: form.customer,
      driver: form.driver || "Unassigned",
      vehicle: "TBD",
      weight: form.weight,
      eta: "TBD",
      progress: 0,
      x: 20 + Math.random() * 60,
      y: 20 + Math.random() * 60,
      dx: 0, dy: 0,
      lastPing: "Awaiting",
    };
    setShipments(prev => [newShipment, ...prev]);
    setActiveId(newShipment.id);
    addToast(`Shipment ${form.trackingId} created`, "#fbbf24");
  };

  const filtered = shipments.filter(s => {
    const q = search.toLowerCase();
    const matchSearch = !q || s.trackingId.toLowerCase().includes(q) || s.customer.toLowerCase().includes(q) || s.driver.toLowerCase().includes(q);
    const matchStatus = statusFilter === "All" || s.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const stats = { total: shipments.length, inTransit: shipments.filter(s => s.status === "In Transit").length, pending: shipments.filter(s => s.status === "Pending").length, delivered: shipments.filter(s => s.status === "Delivered").length };
  const activeShipment = shipments.find(s => s.id === activeId);

  const S = (style) => style; // passthrough for readability

  return (
    <>
      <FontLoader />
      <div style={{ minHeight: "100vh", wight: "full", background: "#060a12", color: "#e2e8f0", fontFamily: "JetBrains Mono" }}>

        {/* ── HEADER ── */}
        <header style={{ borderBottom: "1px solid rgba(15,23,42,0.9)", padding: "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between", height: 56, position: "sticky", top: 0, zIndex: 50, background: "rgba(6,10,18,0.95)", backdropFilter: "blur(12px)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 32, height: 32, background: "#fbbf24", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Truck size={16} style={{ color: "#0a0f1a" }} />
              </div>
              <div>
                <div style={{ fontFamily: "Syne", fontSize: 16, fontWeight: 800, color: "#fff", letterSpacing: 3, lineHeight: 1 }}>FLEETCORE</div>
                <div style={{ fontSize: 9, color: "#334155", letterSpacing: 2 }}>LOGISTICS OS</div>
              </div>
            </div>

            {/* Nav tabs */}
            <div style={{ display: "flex", gap: 2, marginLeft: 16 }}>
              {["dashboard", "admin"].map(tab => (
                <button key={tab} onClick={() => setActiveTab(tab)}
                  style={{ padding: "5px 14px", borderRadius: 6, border: "none", background: activeTab === tab ? "rgba(251,191,36,0.1)" : "transparent", color: activeTab === tab ? "#fbbf24" : "#475569", fontFamily: "JetBrains Mono", fontSize: 11, cursor: "pointer", textTransform: "uppercase", letterSpacing: 1, transition: "all 0.2s" }}>
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {/* Cache indicator */}
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#7c3aed", background: "rgba(124,58,237,0.1)", border: "1px solid rgba(124,58,237,0.2)", borderRadius: 6, padding: "4px 10px" }}>
              <Database size={11} />
              <span>Redis <span style={{ color: "#a78bfa" }}>{cacheHits}</span> hits</span>
            </div>

            {/* Socket status */}
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, borderRadius: 6, padding: "4px 10px", background: connected ? "rgba(52,211,153,0.1)" : "rgba(30,41,59,0.4)", border: `1px solid ${connected ? "rgba(52,211,153,0.25)" : "rgba(30,41,59,0.6)"}`, color: connected ? "#34d399" : "#475569", transition: "all 0.5s" }}>
              <Wifi size={11} />
              <span>{connected ? `Socket.io · ${pingCount} pings` : "Connecting..."}</span>
            </div>

            <button onClick={() => setShowModal(true)}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 14px", background: "#fbbf24", border: "none", borderRadius: 8, color: "#0a0f1a", fontFamily: "JetBrains Mono", fontSize: 11, fontWeight: 600, cursor: "pointer", letterSpacing: 1 }}>
              <Plus size={13} /> NEW
            </button>
          </div>
        </header>

        {/* ── DASHBOARD TAB ── */}
        {activeTab === "dashboard" && (
          <div style={{ padding: 24, maxWidth: 1400, margin: "0 auto" }}>

            {/* Stats row */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 20 }}>
              {[
                { label: "TOTAL", value: stats.total, color: "#e2e8f0", icon: Package },
                { label: "IN TRANSIT", value: stats.inTransit, color: "#fbbf24", icon: Truck },
                { label: "PENDING", value: stats.pending, color: "#38bdf8", icon: Clock },
                { label: "DELIVERED", value: stats.delivered, color: "#34d399", icon: CheckCircle2 },
              ].map(({ label, value, color, icon: Icon }) => (
                <div key={label} style={{ background: "rgba(10,20,34,0.8)", border: "1px solid rgba(15,23,42,0.9)", borderRadius: 12, padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: 9, color: "#334155", letterSpacing: 3, marginBottom: 6 }}>{label}</div>
                    <div style={{ fontFamily: "Syne", fontSize: 28, fontWeight: 800, color, lineHeight: 1 }}>{value}</div>
                  </div>
                  <Icon size={18} style={{ color, opacity: 0.6 }} />
                </div>
              ))}
            </div>

            {/* Map + List */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 16, minHeight: 520 }}>

              {/* Map */}
              <div style={{ background: "#07101e", border: "1px solid rgba(15,23,42,0.9)", borderRadius: 12, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                <div style={{ padding: "12px 16px", borderBottom: "1px solid rgba(15,23,42,0.9)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <Navigation size={14} style={{ color: "#fbbf24" }} />
                    <span style={{ fontFamily: "Syne", fontSize: 13, fontWeight: 700, letterSpacing: 2, color: "#e2e8f0" }}>LIVE MAP VIEW</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 11, color: "#334155" }}>
                    {Object.entries(STATUS_CFG).map(([st, c]) => (
                      <div key={st} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <div style={{ width: 7, height: 7, borderRadius: "50%", background: c.color }} />
                        <span style={{ color: "#475569" }}>{st}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div style={{ flex: 1 }}>
                  <MapView shipments={shipments} activeId={activeId} onSelect={id => { setActiveId(id); setShowDetail(true); }} />
                </div>
              </div>

              {/* Shipment list */}
              <div style={{ background: "#07101e", border: "1px solid rgba(15,23,42,0.9)", borderRadius: 12, display: "flex", flexDirection: "column", overflow: "hidden" }}>
                {/* Search + filter */}
                <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(15,23,42,0.9)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(7,16,30,0.8)", border: "1px solid rgba(15,23,42,0.9)", borderRadius: 8, padding: "8px 12px", marginBottom: 10 }}>
                    <Search size={12} style={{ color: "#334155", flexShrink: 0 }} />
                    <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search ID, customer, driver…"
                      style={{ background: "none", border: "none", outline: "none", color: "#94a3b8", fontFamily: "JetBrains Mono", fontSize: 12, width: "100%" }} />
                  </div>
                  <div style={{ display: "flex", gap: 4 }}>
                    {["All", "In Transit", "Pending", "Delivered"].map(f => (
                      <button key={f} onClick={() => setStatusFilter(f)}
                        style={{ flex: 1, padding: "5px 0", borderRadius: 6, border: "none", background: statusFilter === f ? "#fbbf24" : "rgba(15,23,42,0.8)", color: statusFilter === f ? "#0a0f1a" : "#475569", fontFamily: "JetBrains Mono", fontSize: 10, fontWeight: statusFilter === f ? 700 : 400, cursor: "pointer", letterSpacing: 0.5, transition: "all 0.2s" }}>
                        {f === "In Transit" ? "TRANSIT" : f.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                {/* List */}
                <div style={{ flex: 1, overflowY: "auto", padding: "10px 12px" }}>
                  {filtered.length === 0
                    ? <div style={{ textAlign: "center", padding: "40px 20px", color: "#1e293b", fontSize: 12 }}>No shipments found</div>
                    : filtered.map(s => (
                      <ShipmentCard key={s.id} s={s} isActive={activeId === s.id} isFlashing={flashIds.has(s.id)}
                        onClick={() => { setActiveId(s.id); setShowDetail(true); }} />
                    ))
                  }
                </div>

                {/* Footer */}
                <div style={{ padding: "8px 14px", borderTop: "1px solid rgba(15,23,42,0.9)", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 10, color: "#1e293b" }}>
                  <span>{filtered.length}/{shipments.length} shipments</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <Database size={9} style={{ color: "#7c3aed", opacity: 0.6 }} />
                    <span>Redis cached · 60s TTL</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Detail panel */}
            {showDetail && activeShipment && (
              <DetailPanel shipment={activeShipment} onStatusChange={handleStatusChange} onClose={() => setShowDetail(false)} />
            )}
          </div>
        )}

        {/* ── ADMIN TAB ── */}
        {activeTab === "admin" && (
          <div style={{ padding: 24, maxWidth: 1400, margin: "0 auto" }}>
            <div style={{ marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h2 style={{ fontFamily: "Syne", fontSize: 22, fontWeight: 800, letterSpacing: 2, color: "#e2e8f0" }}>ADMIN PANEL</h2>
                <p style={{ fontSize: 11, color: "#334155", marginTop: 4 }}>Manage shipments, assign drivers, update statuses</p>
              </div>
              <button onClick={() => setShowModal(true)}
                style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 20px", background: "#fbbf24", border: "none", borderRadius: 8, color: "#0a0f1a", fontFamily: "JetBrains Mono", fontSize: 12, fontWeight: 700, cursor: "pointer", letterSpacing: 1 }}>
                <Plus size={14} /> CREATE SHIPMENT
              </button>
            </div>

            {/* Admin table */}
            <div style={{ background: "#07101e", border: "1px solid rgba(15,23,42,0.9)", borderRadius: 12, overflow: "hidden" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr 140px", padding: "10px 20px", borderBottom: "1px solid rgba(15,23,42,0.8)", fontSize: 10, color: "#334155", letterSpacing: 2 }}>
                {["TRACKING ID", "CUSTOMER", "DRIVER", "ROUTE", "PROGRESS", "STATUS"].map(h => <div key={h}>{h}</div>)}
              </div>
              {shipments.map((s, i) => {
                const cfg = STATUS_CFG[s.status];
                return (
                  <div key={s.id} style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr 140px", padding: "14px 20px", borderBottom: i < shipments.length - 1 ? "1px solid rgba(15,23,42,0.6)" : "none", alignItems: "center", transition: "background 0.2s" }}
                    onMouseEnter={e => e.currentTarget.style.background = "rgba(15,23,42,0.4)"}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                    <span style={{ fontFamily: "JetBrains Mono", fontSize: 12, color: "#e2e8f0", fontWeight: 600 }}>{s.trackingId}</span>
                    <span style={{ fontSize: 12, color: "#94a3b8" }}>{s.customer}</span>
                    <span style={{ fontSize: 12, color: "#64748b" }}>{s.driver}</span>
                    <div style={{ fontSize: 11, color: "#475569" }}>
                      <div>{s.origin}</div>
                      <div style={{ color: "#334155" }}>→ {s.destination}</div>
                    </div>
                    <div>
                      <div style={{ height: 3, background: "rgba(30,41,59,0.8)", borderRadius: 2, marginBottom: 4 }}>
                        <div style={{ height: "100%", width: `${s.progress}%`, background: cfg.color, borderRadius: 2 }} />
                      </div>
                      <span style={{ fontSize: 10, color: "#334155" }}>{s.progress.toFixed(0)}%</span>
                    </div>
                    <div style={{ display: "flex", gap: 4 }}>
                      {["Pending", "In Transit", "Delivered"].map(st => (
                        <button key={st} onClick={() => handleStatusChange(s.id, st)}
                          title={st}
                          style={{ width: 28, height: 28, borderRadius: 6, border: `1px solid ${s.status === st ? STATUS_CFG[st].color : "rgba(30,41,59,0.6)"}`, background: s.status === st ? STATUS_CFG[st].bg : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" }}>
                          {st === "Pending" && <Clock size={12} style={{ color: s.status === st ? "#38bdf8" : "#334155" }} />}
                          {st === "In Transit" && <Truck size={12} style={{ color: s.status === st ? "#fbbf24" : "#334155" }} />}
                          {st === "Delivered" && <CheckCircle2 size={12} style={{ color: s.status === st ? "#34d399" : "#334155" }} />}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Architecture note */}
            <div style={{ marginTop: 20, background: "rgba(124,58,237,0.05)", border: "1px solid rgba(124,58,237,0.15)", borderRadius: 12, padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <Database size={14} style={{ color: "#a78bfa" }} />
                <span style={{ fontFamily: "Syne", fontSize: 13, fontWeight: 700, color: "#a78bfa", letterSpacing: 2 }}>ARCHITECTURE NOTES</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, fontSize: 11, color: "#475569", lineHeight: 1.7 }}>
                <div><span style={{ color: "#7c3aed", display: "block", marginBottom: 4 }}>① Driver → Socket.io</span>Driver app emits location:ping every 5s. Server joins driver to room shipment:id and broadcasts to all subscribers. No MongoDB write on every ping.</div>
                <div><span style={{ color: "#7c3aed", display: "block", marginBottom: 4 }}>② Redis Cache-Aside</span>Status reads check Redis first (O(1)). On miss → query MongoDB → store with 60s TTL. Status writes invalidate the Redis key immediately.</div>
                <div><span style={{ color: "#7c3aed", display: "block", marginBottom: 4 }}>③ React UI</span>Dashboard subscribes via socket.on('location:update'). State updates via useState — no polling. Map markers re-render only on their specific shipment ID update.</div>
              </div>
            </div>
          </div>
        )}

        {/* ── MODALS & TOASTS ── */}
        {showModal && <CreateModal onClose={() => setShowModal(false)} onCreate={handleCreate} />}
        <Toast toasts={toasts} />
      </div>
    </>
  );
}