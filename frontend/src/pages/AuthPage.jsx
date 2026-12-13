import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Dumbbell, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import authBg from "../assets/auth-bg.webp";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Wordmark from "../components/Wordmark.jsx";
import {
  buttonPrimaryLarge, iconButton, inputWithIcons, inputWithLeadingIcon, label, tabActive, tabInactive,
} from "../components/styles.js";
import { userAuth } from "../utilities.jsx";

const fieldIcon = "pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted";

// Phone: the photo fills the top of the screen behind the wordmark, and the form sheet
// (rounded top corners) slides up over its bottom edge. Desktop: photo on the left half, form card on the right.
export default function AuthPage() {
  const { setUser } = useOutletContext();
  const [create, setCreate] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const switchTab = (isCreate) => {
    setCreate(isCreate);
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    const result = await userAuth(email, password, create);
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
    } else {
      setUser(result.data); // App's guard then sends us to /dashboard
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-background lg:grid lg:grid-cols-2">
      <div className="relative h-[36dvh] min-h-60 overflow-hidden lg:h-auto lg:min-h-dvh">
        <img src={authBg} alt="" fetchPriority="high" className="absolute inset-0 size-full object-cover object-[70%_top] lg:object-top" />
        {/* Dark gradients keep the white and lime text readable: fading into the form on phones, to the right on desktop */}
        <div aria-hidden="true" className="absolute inset-0 bg-linear-to-b from-black/70 via-black/45 to-background lg:hidden" />
        <div aria-hidden="true" className="absolute inset-0 hidden bg-linear-to-r from-black/75 via-black/50 to-background lg:block" />

        <div className="relative flex h-full flex-col items-center justify-center px-4 pt-[env(safe-area-inset-top)] pb-6 text-center lg:items-start lg:px-16 lg:pb-0 lg:text-left">
          <Dumbbell aria-hidden="true" className="mb-4 hidden size-12 text-accent lg:block" />
          <h1><Wordmark size="text-5xl lg:text-7xl" /></h1>
          <p className="mt-2 text-lg italic text-foreground/85 lg:mt-4 lg:text-2xl">Log it. Repeat it. Beat it.</p>
        </div>
      </div>

      <div className="relative -mt-6 flex-1 rounded-t-3xl border-t border-border bg-surface px-5 pt-6 pb-[calc(2rem+env(safe-area-inset-bottom))] lg:mt-0 lg:flex lg:items-center lg:justify-center lg:rounded-none lg:border-0 lg:bg-background lg:p-12">
        <div className="mx-auto w-full max-w-md lg:rounded-3xl lg:border lg:border-border lg:bg-surface lg:p-8 lg:shadow-card">
          <div role="tablist" className="mb-6 flex gap-1 rounded-xl border border-border bg-background p-1">
            <button type="button" role="tab" aria-selected={!create} onClick={() => switchTab(false)} className={create ? tabInactive : tabActive}>
              Log in
            </button>
            <button type="button" role="tab" aria-selected={create} onClick={() => switchTab(true)} className={create ? tabActive : tabInactive}>
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className={label}>Email</label>
              <div className="relative">
                <Mail aria-hidden="true" className={fieldIcon} />
                <input id="email" type="email" required autoComplete="email" placeholder="you@example.com"
                  value={email} onChange={(e) => setEmail(e.target.value)} className={inputWithLeadingIcon} />
              </div>
            </div>
            <div>
              <label htmlFor="password" className={label}>Password</label>
              <div className="relative">
                <LockKeyhole aria-hidden="true" className={fieldIcon} />
                <input id="password" type={showPassword ? "text" : "password"} required
                  autoComplete={create ? "new-password" : "current-password"}
                  value={password} onChange={(e) => setPassword(e.target.value)} className={inputWithIcons} />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}
                  className={`${iconButton} absolute top-1/2 right-0.5 -translate-y-1/2`}>
                  {showPassword ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
                </button>
              </div>
            </div>

            <ErrorMessage message={error} />

            <button type="submit" disabled={submitting} className={`${buttonPrimaryLarge} w-full`}>
              {create ? "Create account" : "Log in"}
            </button>
          </form>

          <p className="mt-4 text-center text-sm">
            {create ? "Already have an account? " : "New here? "}
            <button type="button" onClick={() => switchTab(!create)} className="font-semibold text-accent hover:underline">
              {create ? "Log in" : "Create an account"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
