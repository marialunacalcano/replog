// Small lime-tinted pill with an exercise category ("Chest") or a muscle ("Pectoralis major")
export default function CategoryTag({ name }) {
  if (!name) {
    return null;
  }
  return (
    <span className="inline-flex w-fit rounded-full bg-accent/10 px-2 py-1 text-xs font-medium text-accent">{name}</span>
  );
}
