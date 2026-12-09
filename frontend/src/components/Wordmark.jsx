// "Rep" in white, "Log" in lime. Pass a text size, e.g. "text-4xl".
export default function Wordmark({ size = "text-2xl" }) {
  return (
    <span className={`${size} font-extrabold italic tracking-tight`}>
      Rep<span className="text-accent">Log</span>
    </span>
  );
}
