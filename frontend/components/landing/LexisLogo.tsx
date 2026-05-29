export default function LexisLogo({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M5 3L11 3L11 15L19 15L19 21L5 21L5 3Z" fill="currentColor" />
      <circle cx="15" cy="7" r="4" fill="currentColor" opacity="0.4" />
    </svg>
  );
}
