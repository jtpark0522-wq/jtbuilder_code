interface BadgeProps { label: string; color?: string; size?: 'sm' | 'md'; }

export function Badge({ label, color = '#6B7280', size = 'md' }: BadgeProps) {
  return (
    <span className="badge" style={{ backgroundColor: color + '18', borderColor: color + '40', color, fontSize: size === 'sm' ? 11 : 12 }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: color, display: 'inline-block', flexShrink: 0 }} />
      {label}
    </span>
  );
}
