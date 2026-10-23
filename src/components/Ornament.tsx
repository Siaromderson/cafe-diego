/** Fio dourado de cardápio entre o rótulo e o título. */
export function Ornament({ className = "" }: { className?: string }) {
  return (
    <span className={`flex ${className}`} aria-hidden="true">
      <span className="h-px w-16 bg-gradient-to-r from-gold/70 to-transparent" />
    </span>
  );
}
