import { useState, useEffect } from 'react';
import { ShieldAlert, CheckCircle2, Wallet, ShieldCheck } from 'lucide-react';
import whaleLogo from './assets/whale-tracker-logo.png';

export default function App() {
  // Config & Auth State
  const [apiUrl, setApiUrl] = useState("https://whale-tracker-server-rhuq.onrender.com/api/v1");
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [userRole, setUserRole] = useState("user");
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  // Watchlist & UI State
  const [wallets, setWallets] = useState([]);
  const [address, setAddress] = useState("");
  const [label, setLabel] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingLabel, setEditingLabel] = useState("");
  const [notification, setNotification] = useState(null);
  const [mockAlerts, setMockAlerts] = useState([]);

  // Auto-dismiss notifications
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const showNotify = (message, type = "success") => {
    setNotification({ message, type });
  };

  // Fetch list based on authentication profile
  useEffect(() => {
    if (token) fetchWallets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, apiUrl]);

  // Live simulation ticker generator
  useEffect(() => {
    const tickers = ["ETH", "USDT", "BTC", "LINK", "SOL"];
    const interval = setInterval(() => {
      if (wallets.length > 0) {
        const randomWallet = wallets[Math.floor(Math.random() * wallets.length)];
        const randomTicker = tickers[Math.floor(Math.random() * tickers.length)];
        const amount = (Math.random() * 500000 + 100000).toLocaleString(undefined, { maximumFractionDigits: 0 });

        const newAlert = {
          id: Date.now(),
          address: randomWallet.address,
          label: randomWallet.label,
          ticker: randomTicker,
          amount: `$${amount}`,
          action: Math.random() > 0.5 ? "Transferred Out" : "Acquired Accumulation",
          flagged: randomWallet.isFlaggedByAdmin,
          time: "Just now"
        };
        setMockAlerts(prev => [newAlert, ...prev.slice(0, 15)]);
      }
    }, 7000);
    return () => clearInterval(interval);
  }, [wallets]);

  // API Interactions
  const fetchWallets = async () => {
    try {
      const endpoint = user?.role === "admin" ? "/admin/wallets" : "/wallets";
      const res = await fetch(`${apiUrl}${endpoint}`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      const result = await res.json();
      if (result.status === "success") {
        setWallets(result.data.wallets);
      } else {
        showNotify(result.message, "error");
      }
    } catch (err) {
      showNotify("Failed to fetch tracking list from backend.", "error");
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    const path = isLogin ? "/auth/login" : "/auth/register";
    const payload = isLogin ? { email, password } : { email, password, role: userRole };

    try {
      const res = await fetch(`${apiUrl}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await res.json();

      if (result.status === "success" || result.token) {
        localStorage.setItem("token", result.token);
        localStorage.setItem("user", JSON.stringify(result.data.user));
        setToken(result.token);
        setUser(result.data.user);
        showNotify(isLogin ? "Logged in successfully!" : "Account created successfully!");
        setEmail("");
        setPassword("");
      } else {
        showNotify(result.message || "Authentication failed", "error");
      }
    } catch (err) {
      showNotify("Cannot connect to server. Ensure backend is running.", "error");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken("");
    setUser(null);
    setWallets([]);
    setMockAlerts([]);
    showNotify("Logged out successfully.");
  };

  const handleAddWallet = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${apiUrl}/wallets`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ address, label })
      });
      const result = await res.json();

      if (result.status === "success" || res.status === 201) {
        showNotify("Wallet added to watchlist!");
        setAddress("");
        setLabel("");
        fetchWallets();
      } else {
        showNotify(result.message, "error");
      }
    } catch (err) {
      showNotify("Error submitting request to API.", "error");
    }
  };

  const handleUpdateLabel = async (id) => {
    try {
      const res = await fetch(`${apiUrl}/wallets/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ label: editingLabel })
      });
      const result = await res.json();

      if (result.status === "success" || res.status === 200) {
        showNotify("Label updated successfully!");
        setEditingId(null);
        setEditingLabel("");
        fetchWallets();
      } else {
        showNotify(result.message, "error");
      }
    } catch (err) {
      showNotify("Failed to update wallet.", "error");
    }
  };

  const handleDeleteWallet = async (id) => {
    try {
      const res = await fetch(`${apiUrl}/wallets/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
      });

      if (res.status === 204) {
        showNotify("Wallet removed from watchlist.");
        fetchWallets();
      } else {
        const result = await res.json();
        showNotify(result.message, "error");
      }
    } catch (err) {
      showNotify("Failed to delete wallet.", "error");
    }
  };

  const handleToggleFlag = async (id, currentFlagStatus) => {
    try {
      const res = await fetch(`${apiUrl}/admin/wallets/${id}/flag`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ isFlagged: !currentFlagStatus })
      });
      const result = await res.json();

      if (result.status === "success" || res.status === 200) {
        showNotify(`Flag updated successfully! Status set to ${!currentFlagStatus}`);
        fetchWallets();
      } else {
        showNotify(result.message, "error");
      }
    } catch (err) {
      showNotify("Admin transaction action failed.", "error");
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white/85 backdrop-blur-md sticky top-0 z-50 px-4 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 justify-self-start">
            <img
              src={whaleLogo}
              alt="Whale Tracker logo"
              className="h-12 w-12 rounded-xl object-contain bg-white border border-slate-200 shadow-sm"
            />

            <h1 className="text-xl font-bold tracking-tight text-slate-950 text-left">
              WALLET TRACKER
            </h1>
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-center md:justify-self-end">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-xs text-slate-700">
              <span className="font-semibold text-slate-500">Endpoint:</span>
              <input
                type="text"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                className="bg-transparent focus:outline-none text-indigo-400 font-mono w-44"
              />
            </div>
            {user && (
              <div className="flex items-center gap-2">
                <span className={`text-[10px] px-2.5 py-1 rounded-md font-semibold tracking-wider uppercase border ${
                  user.role === 'admin' ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                }`}>
                  {user.role}
                </span>
                <button
                  onClick={handleLogout}
                  className="text-xs bg-slate-50 hover:bg-slate-200 border border-slate-200 text-slate-700 px-3 py-1.5 rounded-lg transition-colors duration-200"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-3 bg-white/95 border border-slate-200 px-4 py-3 rounded-xl shadow-lg shadow-slate-200/70 shadow-slate-200/70 transition-all duration-300 ease-out animate-bounce">
          {notification.type === "success" ? <CheckCircle2 className="text-emerald-500 w-5 h-5" /> : <ShieldAlert className="text-rose-500 w-5 h-5" />}
          <p className="text-sm text-slate-800 font-medium">{notification.message}</p>
        </div>
      )}

      {/* Main Content Dashboard */}
      <main className="flex-grow max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {!token ? (
          <div className="lg:col-span-12 flex flex-col items-center justify-center py-12">
            <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 shadow-lg shadow-slate-200/70 shadow-slate-200/70 relative overflow-hidden">
              <div className="absolute -top-16 -left-16 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl"></div>
              <div className="absolute -bottom-16 -right-16 w-32 h-32 bg-cyan-500/10 rounded-full blur-3xl"></div>

              <div className="text-center mb-8 relative z-10">
                <h3 className="text-2xl font-extrabold text-slate-950">{isLogin ? "Welcome Back" : "Create Evaluator Account"}</h3>
                <p className="text-slate-500 text-xs mt-2">
                  {isLogin ? "Authenticate to access protected Whale ledger APIs" : "Register and assign a role to test system authorization parameters"}
                </p>
              </div>

              <form onSubmit={handleAuth} className="space-y-4 relative z-10">
                <div>
                  <label className="text-xs text-slate-500 block mb-1.5 font-medium">E-mail Address</label>
                  <input
                    type="email"
                    required
                    placeholder="evaluator@primetrade.ai"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 text-sm px-4 py-3 rounded-xl focus:outline-none text-slate-950 transition-colors"
                  />
                </div>

                <div>
                  <label className="text-xs text-slate-500 block mb-1.5 font-medium">Password (Min 8 characters)</label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 text-sm px-4 py-3 rounded-xl focus:outline-none text-slate-950 transition-colors"
                  />
                </div>

                {!isLogin && (
                  <div>
                    <label className="text-xs text-slate-500 block mb-1.5 font-medium">System Role Authorization</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setUserRole("user")}
                        className={`py-2 px-4 rounded-xl border text-sm font-medium transition-all duration-200 ${
                          userRole === 'user'
                            ? 'bg-indigo-500/10 border-indigo-500 text-indigo-400'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-200 text-slate-500'
                        }`}
                      >
                        Standard User
                      </button>
                      <button
                        type="button"
                        onClick={() => setUserRole("admin")}
                        className={`py-2 px-4 rounded-xl border text-sm font-medium transition-all duration-200 ${
                          userRole === 'admin'
                            ? 'bg-rose-500/10 border-rose-500 text-rose-400'
                            : 'bg-slate-50 border-slate-200 hover:bg-slate-200 text-slate-500'
                        }`}
                      >
                        System Admin
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-colors duration-300 mt-6 shadow-lg shadow-blue-600/20"
                >
                  {isLogin ? "Authenticate Session" : "Deploy Registered Identity"}
                </button>
              </form>

              <div className="mt-6 text-center text-xs relative z-10">
                <button
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-indigo-400 hover:underline hover:text-indigo-300"
                >
                  {isLogin ? "Need to register? Switch to Register" : "Already registered? Switch to Login"}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Left Panel */}
            <div className="lg:col-span-4 space-y-6">
              {user?.role !== "admin" ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-lg shadow-slate-200/70">
                  <h3 className="text-base font-bold text-slate-950 mb-4 flex items-center gap-2">
                    <Wallet className="w-5 h-5 text-indigo-400" /> Track New Whale Wallet
                  </h3>
                  <form onSubmit={handleAddWallet} className="space-y-4">
                    <div>
                      <label className="text-[11px] text-slate-500 block mb-1 font-medium">Wallet Address (EVM hex format)</label>
                      <input
                        type="text"
                        required
                        placeholder="0x71C5612E3084555169a830d4..."
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 text-xs px-3.5 py-3 rounded-lg focus:outline-none text-slate-950 transition-colors"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-500 block mb-1 font-medium">Tracking Label (e.g. Binance Wallet 4)</label>
                      <input
                        type="text"
                        required
                        placeholder="Main Cold Vault"
                        value={label}
                        onChange={(e) => setLabel(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 text-xs px-3.5 py-3 rounded-lg focus:outline-none text-slate-950 transition-colors"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors shadow-lg shadow-indigo-600/10"
                    >
                      Initialize Watcher
                    </button>
                  </form>
                </div>
              ) : (
                <div className="bg-rose-500/5 border border-rose-500/10 rounded-2xl p-6 shadow-lg shadow-slate-200/70">
                  <div className="flex items-center gap-2.5 mb-2.5">
                    <ShieldAlert className="w-5 h-5 text-rose-500" />
                    <h3 className="text-base font-bold text-rose-400">Admin Command Deck</h3>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    You are logged in as an <strong>Administrator</strong>. This unlocks access to fetch protected telemetry across all registered user watchlist instances and toggle system-wide smart contract/wallet risk assessments.
                  </p>
                </div>
              )}

              {/* Mock Ledger */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-lg shadow-slate-200/70 flex flex-col h-[320px]">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    Mock Block Alerts
                  </h3>
                  <span className="text-[10px] bg-slate-50 border border-slate-200 px-2 py-0.5 rounded text-indigo-400 font-mono">Live Ingestion</span>
                </div>
                <div className="flex-grow overflow-y-auto custom-scrollbar space-y-3">
                  {mockAlerts.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center px-4">
                      <p className="text-xs text-slate-400">Add wallets to your tracking database to kick off real-time blocks simulations.</p>
                    </div>
                  ) : (
                    mockAlerts.map(alert => (
                      <div key={alert.id} className={`p-3 rounded-lg border text-xs flex flex-col gap-1 transition-all ${
                        alert.flagged ? 'bg-rose-500/5 border-rose-500/20' : 'bg-slate-50 border-slate-200'
                      }`}>
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-indigo-400 truncate max-w-[140px]">{alert.label}</span>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${
                            alert.flagged ? 'bg-rose-500/10 text-rose-400' : 'bg-slate-200 text-slate-500'
                          }`}>
                            {alert.flagged ? 'FLAGGED HIGH-RISK' : 'ACTIVE MONITOR'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-700">
                          {alert.action} of <strong className="text-slate-950">{alert.amount} {alert.ticker}</strong>
                        </p>
                        <span className="text-[9px] text-slate-400 font-mono mt-0.5">{alert.address}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Right Panel */}
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-lg shadow-slate-200/70 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-950 flex items-center gap-2">
                      Tracked Wallets Database
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      {user?.role === "admin"
                        ? "Global Admin View: Active addresses configured by all registered tenants"
                        : "Your personal protected crypto watchlists"}
                    </p>
                  </div>
                  <button
                    onClick={fetchWallets}
                    className="p-2 hover:bg-slate-50 border border-slate-200 hover:border-slate-200 rounded-lg text-slate-500 transition-all"
                    title="Sync Watchlist"
                  >
                    Sync Database
                  </button>
                </div>

                {wallets.length === 0 ? (
                  <div className="text-center py-16 flex flex-col items-center justify-center">
                    <div className="h-12 w-12 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-300 mb-3">
                      <Wallet className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-semibold text-slate-500">No monitored wallets on record.</p>
                    <p className="text-xs text-slate-400 max-w-xs mt-1">
                      {user?.role === "admin"
                        ? "Create a user account first to register data points into the system"
                        : "Input an address in the watcher module to start fetching telemetry."}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                          <th className="py-3 px-4">Entity Label</th>
                          <th className="py-3 px-4">Blockchain Address</th>
                          {user?.role === "admin" && <th className="py-3 px-4">Configured Tenant</th>}
                          <th className="py-3 px-4 text-right">Telemetry Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {wallets.map(wallet => (
                          <tr key={wallet._id} className="hover:bg-slate-50/40 transition-colors text-xs">
                            <td className="py-4 px-4 font-medium text-slate-950">
                              {editingId === wallet._id ? (
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={editingLabel}
                                    onChange={(e) => setEditingLabel(e.target.value)}
                                    className="bg-slate-50 border border-slate-200 focus:border-indigo-500 text-xs px-2.5 py-1.5 rounded focus:outline-none w-36"
                                  />
                                  <button
                                    onClick={() => handleUpdateLabel(wallet._id)}
                                    className="text-emerald-400 hover:text-emerald-300 font-semibold px-1.5"
                                  >
                                    Save
                                  </button>
                                  <button
                                    onClick={() => setEditingId(null)}
                                    className="text-slate-500 hover:text-slate-700 font-semibold px-1.5"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2">
                                  <span className={wallet.isFlaggedByAdmin ? "text-rose-400" : "text-slate-950"}>
                                    {wallet.label}
                                  </span>
                                  {wallet.isFlaggedByAdmin && <span className="bg-rose-500/10 text-rose-400 text-[9px] px-1.5 py-0.5 rounded border border-rose-500/20">FLAGGED SCAM</span>}
                                </div>
                              )}
                            </td>
                            <td className="py-4 px-4 font-mono text-slate-500">
                              {wallet.address.slice(0, 8)}...{wallet.address.slice(-8)}
                            </td>
                            {user?.role === "admin" && (
                              <td className="py-4 px-4 text-slate-700">
                                {wallet.userId?.email || "Unknown user"}
                              </td>
                            )}
                            <td className="py-4 px-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                {user?.role === "admin" ? (
                                  <button
                                    onClick={() => handleToggleFlag(wallet._id, wallet.isFlaggedByAdmin)}
                                    className={`text-[10px] font-bold px-3 py-1.5 rounded transition-all ${
                                      wallet.isFlaggedByAdmin
                                        ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20'
                                        : 'bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20'
                                    }`}
                                  >
                                    {wallet.isFlaggedByAdmin ? "Clear Warning Flag" : "Flag Wallet Risk"}
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      onClick={() => {
                                        setEditingId(wallet._id);
                                        setEditingLabel(wallet.label);
                                      }}
                                      className="text-xs bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 px-2.5 py-1.5 rounded"
                                    >
                                      Rename
                                    </button>
                                    <button
                                      onClick={() => handleDeleteWallet(wallet._id)}
                                      className="text-xs bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20 px-2.5 py-1.5 rounded"
                                    >
                                      Delete
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Debug footer */}
              <div className="mt-6 border-t border-slate-200 pt-4 flex flex-col md:flex-row justify-between items-center text-[10px] text-slate-400 gap-2">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                  <span>JWT Access Secure Token Passed in Authentication headers</span>
                </div>
                <span>Status Codes Tracked: 200 (OK) | 201 (Created) | 204 (No Content) | 403 (RBAC Block)</span>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-400 bg-white/60 mt-auto">
        <p>© 2026 Primetrade.ai Backend Developer Intern Selection Exercise. Managed with Repository Layer Pattern.</p>
      </footer>
    </div>
  );
}
