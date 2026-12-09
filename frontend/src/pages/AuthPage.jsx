import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Wordmark from "../components/Wordmark.jsx";
import { buttonPrimaryLarge, card, input, label } from "../components/styles.js";
import { userAuth } from "../utilities.jsx";

const tabBase = "flex-1 min-h-12 px-3 rounded-lg text-sm font-semibold";
const tabActive = `${tabBase} bg-accent text-background`;
const tabInactive = `${tabBase} text-muted hover:text-foreground`;

export default function AuthPage() {
  const { setUser } = useOutletContext();
  const [create, setCreate] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
      setUser(result.data); // App's guard then sends us to /workouts
    }
  };

  return (
    <div className="mx-auto w-full max-w-md space-y-8 pt-6">
      <div className="text-center">
        <h1><Wordmark size="text-4xl" /></h1>
        <p className="mt-2 italic text-muted">Log it. Repeat it. Beat it.</p>
      </div>

      <div className={card}>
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
            <input id="email" type="email" required autoComplete="email" placeholder="you@example.com"
              value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
          </div>
          <div>
            <label htmlFor="password" className={label}>Password</label>
            <input id="password" type="password" required autoComplete={create ? "new-password" : "current-password"}
              value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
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
  );
}
