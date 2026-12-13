import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Eye, EyeOff, LockKeyhole, LogOut, Mail, Scale } from "lucide-react";
import Alert from "../components/Alert.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import UnitSelector from "../components/UnitSelector.jsx";
import {
  buttonPrimaryLarge, buttonSecondary, card, iconButton, input, inputInvalid, inputWithButton, pageHeading,
} from "../components/styles.js";
import { updateUser } from "../utilities.jsx";

const cardHeading = "flex items-center gap-3 text-base font-semibold";

export default function AccountPage() {
  const { user, setUser, logOut } = useOutletContext();
  const [email, setEmail] = useState(user.email);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [unit, setUnit] = useState(user.preferred_unit);
  const [emailError, setEmailError] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  // PATCH only what changed; an empty password field means "keep my password"
  const getChanges = () => {
    const changes = {};
    if (email.trim().toLowerCase() !== user.email) {
      changes.email = email.trim();
    }
    if (password) {
      changes.password = password;
    }
    if (unit !== user.preferred_unit) {
      changes.preferred_unit = unit;
    }
    return changes;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSaved(false);
    if (!email.trim()) {
      setEmailError("Email is required");
      return;
    }
    setEmailError("");
    const changes = getChanges();
    if (Object.keys(changes).length === 0) {
      setError("Nothing to save: change your email, password or unit first.");
      return;
    }
    setSaving(true);
    // updateUser saves the new token, so a password change keeps this device logged in
    const result = await updateUser(changes);
    setSaving(false);
    if (result.error) {
      setError(result.error);
    } else {
      setUser(result.data);
      setEmail(result.data.email);
      setPassword("");
      setShowPassword(false);
      setSaved(true);
    }
  };

  return (
    <div className="mx-auto w-full max-w-xl space-y-6">
      <div>
        <h1 className={pageHeading}>Account</h1>
        <p className="mt-1 text-sm text-muted">Manage your account and preferences.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className={`${card} space-y-3`}>
          <label htmlFor="account-email" className={cardHeading}>
            <Mail aria-hidden="true" className="size-5 text-accent" />
            Email
          </label>
          <input id="account-email" type="email" autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(emailError)} aria-describedby="account-email-error"
            className={emailError ? inputInvalid : input} />
          <ErrorMessage id="account-email-error" message={emailError} />
        </div>

        <div className={`${card} space-y-3`}>
          <label htmlFor="account-password" className={cardHeading}>
            <LockKeyhole aria-hidden="true" className="size-5 text-accent" />
            Change password
          </label>
          <div className="relative">
            <input id="account-password" type={showPassword ? "text" : "password"} autoComplete="new-password"
              placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)}
              aria-describedby="account-password-help" className={inputWithButton} />
            <button type="button" onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}
              className={`${iconButton} absolute top-1/2 right-0.5 -translate-y-1/2`}>
              {showPassword ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
            </button>
          </div>
          <p id="account-password-help" className="text-xs text-muted">
            Use at least 8 characters. Leave it empty to keep your current password.
          </p>
        </div>

        <div className={card}>
          <UnitSelector value={unit} onChange={setUnit}
            legend={<span className="flex items-center gap-3"><Scale aria-hidden="true" className="size-5 text-accent" />Preferred unit</span>}
            legendClassName={`${cardHeading} mb-3`} />
          <p className="mt-2 text-xs text-muted">Totals, the dashboard and new sets use this unit.</p>
        </div>

        <ErrorMessage message={error} />
        <button type="submit" disabled={saving} className={`${buttonPrimaryLarge} w-full`}>
          {saving ? "Saving…" : "Save changes"}
        </button>
        {saved && <Alert message="Your account was updated" onClose={() => setSaved(false)} />}
      </form>

      <div className="border-t border-border pt-6">
        <button type="button" onClick={logOut} className={`${buttonSecondary} w-full`}>
          <LogOut aria-hidden="true" className="size-5" />
          Log out
        </button>
      </div>
    </div>
  );
}
