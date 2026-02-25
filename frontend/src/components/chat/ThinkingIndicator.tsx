export default function ThinkingIndicator() {
  return (
    <div className="flex items-center gap-2 text-textSecondary text-sm animate-pulse-slow">
      <div className="flex gap-1">
        <div className="w-2 h-2 bg-accent rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
        <div className="w-2 h-2 bg-accent rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
        <div className="w-2 h-2 bg-accent rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
      <span>Investigating...</span>
    </div>
  )
}
