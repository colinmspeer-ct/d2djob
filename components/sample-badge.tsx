export function SampleBadge({ className }: { className?: string }) {
  return <span className={className ? `badge-sample ${className}` : "badge-sample"}>Example</span>
}
