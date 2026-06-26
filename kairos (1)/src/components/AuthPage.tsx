import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Shield, ArrowRight, User, Mail, Lock, Loader2, AlertCircle } from "lucide-react";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider, 
  updateProfile
} from "firebase/auth";
import { auth } from "../lib/firebase";
import { KairosLogoIcon } from "./KairosLogo";

interface AuthPageProps {
  onLoginSuccess: (
    user: { email?: string; phone?: string; provider: string; name: string; uid?: string },
    data?: { tasks: any[]; goals: any[]; habits: any[]; chat_sessions: any[] }
  ) => void;
}

type AuthMode = "signin" | "signup";

export default function AuthPage({ onLoginSuccess }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Email/Password Auth
  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      if (mode === "signup") {
        // Sign Up Flow
        const displayName = name.trim() || "Kairos User";
        const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        const user = userCredential.user;

        // Update profile display name
        await updateProfile(user, {
          displayName: displayName
        });

        onLoginSuccess({
          provider: "firebase_email",
          email: user.email || undefined,
          name: displayName,
          uid: user.uid
        });
      } else {
        // Sign In Flow
        const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
        const user = userCredential.user;

        onLoginSuccess({
          provider: "firebase_email",
          email: user.email || undefined,
          name: user.displayName || user.email?.split("@")[0] || "Kairos User",
          uid: user.uid
        });
      }
    } catch (err: any) {
      console.error("Firebase Email Auth failed:", err);
      let errorMsg = "Authentication failed. Please check your details.";
      if (err.code === "auth/email-already-in-use") {
        errorMsg = "An account with this email already exists.";
      } else if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password" || err.code === "auth/user-not-found") {
        errorMsg = "Incorrect email or password. Please try again.";
      } else if (err.code === "auth/weak-password") {
        errorMsg = "Password should be at least 6 characters.";
      } else if (err.code === "auth/invalid-email") {
        errorMsg = "Please enter a valid email address.";
      }
      setError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  // Google Sign-In Flow
  const handleGoogleSignIn = async () => {
    setError(null);
    setIsLoading(true);

    try {
      const provider = new GoogleAuthProvider();
      // Configure to prompt for account selection if needed
      provider.setCustomParameters({
        prompt: "select_account"
      });

      const userCredential = await signInWithPopup(auth, provider);
      const user = userCredential.user;

      onLoginSuccess({
        provider: "firebase_google",
        email: user.email || undefined,
        name: user.displayName || "Google User",
        uid: user.uid
      });
    } catch (err: any) {
      console.error("Firebase Google Auth failed:", err);
      // Handle closed popup vs configuration errors gracefully
      if (err.code === "auth/popup-closed-by-user") {
        setError("auth/popup-closed-by-user");
      } else if (err.code === "auth/popup-blocked") {
        setError("auth/popup-blocked");
      } else if (err.code === "auth/unauthorized-domain" || err.message?.includes("unauthorized-domain")) {
        setError("auth/unauthorized-domain");
      } else {
        setError(err.message || "Failed to sign in with Google. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Instant Guest/Offline mode fallback
  const handleGuestFallback = () => {
    onLoginSuccess({
      provider: "local",
      name: "Guest User"
    });
  };

  return (
    <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Decorative ambient elements */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-100/40 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-slate-200/50 blur-[120px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-md bg-white border border-slate-200/80 rounded-[2rem] shadow-xl p-8 relative z-10"
      >
        
        {/* Header Logo */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="relative mb-4 group transition-all duration-500 hover:scale-105">
            <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/10 to-cyan-500/10 rounded-full blur-xl scale-125 opacity-70 group-hover:opacity-100 transition-all duration-500" />
            <KairosLogoIcon size={80} className="relative z-10" />
          </div>
          <h2 className="text-2xl font-serif font-bold text-slate-900 tracking-tight">
            Welcome to Kairos
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
            Manage your task timetables, active study schedules, and AI planning histories securely.
          </p>
        </div>

        {/* Error notification banner */}
        {error && error !== "auth/unauthorized-domain" && error !== "auth/popup-closed-by-user" && error !== "auth/popup-blocked" && (
          <div className="mb-4 p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-800 text-xs flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <div className="font-medium leading-normal">{error}</div>
          </div>
        )}

        {(error === "auth/popup-closed-by-user" || error === "auth/popup-blocked") && (
          <div className="mb-4 p-5 bg-amber-50/80 border border-amber-200 rounded-2xl text-amber-900 text-xs flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-sm text-amber-950">
                  {error === "auth/popup-closed-by-user" ? "Sign-In Popup Closed" : "Sign-In Popup Blocked"}
                </h4>
                <p className="mt-1 leading-relaxed text-amber-800">
                  Google login requires a popup window. In sandbox/iframe environments (like the AI Studio preview panel), browsers may automatically block or close these popups.
                </p>
              </div>
            </div>
            
            <div className="bg-white/90 p-3.5 rounded-xl border border-amber-100 space-y-2 text-amber-950">
              <p className="font-semibold text-xs">How to proceed:</p>
              <ul className="list-disc list-inside space-y-1.5 pl-1 leading-relaxed font-medium">
                <li>
                  <strong>Open in New Tab:</strong> Click the <strong className="font-semibold">"Open in New Tab"</strong> button in the top-right corner of the preview pane to sign in outside of the iframe.
                </li>
                <li>
                  <strong>Use Email &amp; Password:</strong> Use the standard sign-in or sign-up form below, which does not require popups.
                </li>
                <li>
                  <strong>Enter as Guest:</strong> Click the <strong className="font-semibold">"Enter as Guest"</strong> link at the bottom of the card for immediate offline access.
                </li>
              </ul>
            </div>
          </div>
        )}

        {error === "auth/unauthorized-domain" && (
          <div className="mb-4 p-5 bg-amber-50/80 border border-amber-200 rounded-2xl text-amber-900 text-xs flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-sm text-amber-950">Unauthorized Domain</h4>
                <p className="mt-1 leading-relaxed text-amber-800">
                  Firebase requires you to authorize the domains where your app runs. Please add the following domains to your Firebase Project Settings:
                </p>
              </div>
            </div>
            
            <div className="space-y-1.5 mt-1">
              <div className="bg-white/90 p-2.5 rounded-xl border border-amber-100 font-mono text-[10px] break-all flex flex-col gap-1 text-slate-700">
                <span className="text-[9px] uppercase tracking-wider text-slate-400 font-sans">Development Domain:</span>
                <span className="select-all font-semibold text-indigo-700">ais-dev-3dwcjqcicvnqjpit3aqcli-958216984057.asia-east1.run.app</span>
              </div>
              <div className="bg-white/90 p-2.5 rounded-xl border border-amber-100 font-mono text-[10px] break-all flex flex-col gap-1 text-slate-700">
                <span className="text-[9px] uppercase tracking-wider text-slate-400 font-sans">Preview/Share Domain:</span>
                <span className="select-all font-semibold text-indigo-700">ais-pre-3dwcjqcicvnqjpit3aqcli-958216984057.asia-east1.run.app</span>
              </div>
            </div>

            <ol className="list-decimal list-inside space-y-1.5 pl-1 text-amber-900 leading-relaxed font-medium">
              <li>Open your <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" className="underline text-indigo-600 hover:text-indigo-800 font-bold">Firebase Console</a>.</li>
              <li>Go to <strong className="font-semibold">Build &gt; Authentication &gt; Settings</strong> tab.</li>
              <li>Scroll down to the <strong className="font-semibold">Authorized domains</strong> list.</li>
              <li>Click <strong className="font-semibold">Add domain</strong> and paste both domains listed above.</li>
            </ol>
            
            <p className="text-[10px] text-amber-800 leading-relaxed pt-2 border-t border-amber-200">
              💡 <strong>Instant Bypasses:</strong> You can sign in using the <strong>Email &amp; Password</strong> form below, or click <strong>Enter as Guest</strong> at the bottom of the card!
            </p>
          </div>
        )}

        {/* Google Authentication Button */}
        <button
          type="button"
          disabled={isLoading}
          onClick={handleGoogleSignIn}
          className="w-full py-3 px-4 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium rounded-2xl text-sm transition shadow-sm hover:shadow-md cursor-pointer flex items-center justify-center gap-3 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {/* Official Google G Logo */}
          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 12-4.53z"
            />
          </svg>
          <span className="text-xs font-mono uppercase tracking-wider text-slate-800">
            Continue with Google
          </span>
        </button>

        {/* Divider */}
        <div className="relative flex py-4 items-center">
          <div className="flex-grow border-t border-slate-100"></div>
          <span className="flex-shrink mx-4 text-[10px] font-mono text-slate-400 uppercase tracking-widest">
            or use email
          </span>
          <div className="flex-grow border-t border-slate-100"></div>
        </div>

        {/* Tabs for Mode Switch */}
        <div className="flex p-1 bg-slate-100 rounded-2xl mb-6">
          <button
            type="button"
            onClick={() => { setMode("signin"); setError(null); }}
            className={`flex-1 py-2 text-[10px] font-mono uppercase tracking-wider rounded-xl transition ${
              mode === "signin" 
                ? "bg-white text-slate-950 shadow-sm font-semibold" 
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode("signup"); setError(null); }}
            className={`flex-1 py-2 text-[10px] font-mono uppercase tracking-wider rounded-xl transition ${
              mode === "signup" 
                ? "bg-white text-slate-950 shadow-sm font-semibold" 
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleEmailAuth} className="space-y-4">
          <AnimatePresence mode="popLayout">
            {mode === "signup" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                key="name-field"
              >
                <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                  Your Display Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required={mode === "signup"}
                    maxLength={40}
                    disabled={isLoading}
                    placeholder="e.g. Sarah Connor"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm text-slate-950 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition disabled:opacity-60"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                required
                disabled={isLoading}
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm text-slate-950 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type="password"
                required
                disabled={isLoading}
                minLength={6}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm text-slate-950 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition disabled:opacity-60"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 mt-2 bg-black hover:bg-slate-900 text-white font-semibold rounded-2xl text-xs tracking-wider uppercase transition shadow-sm hover:shadow-md cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                Authenticating...
              </>
            ) : (
              <>
                {mode === "signin" ? "Sign In" : "Create Account"}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Secondary controls/fallback */}
        <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col items-center gap-2 text-center">
          <p className="text-[10px] text-slate-400">
            Want to explore first without creating an account?
          </p>
          <button
            type="button"
            disabled={isLoading}
            onClick={handleGuestFallback}
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition cursor-pointer"
          >
            Enter as Guest (Offline Mode)
          </button>
        </div>

      </motion.div>
    </div>
  );
}
