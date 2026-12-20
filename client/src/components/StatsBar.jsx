export default function StatsBar({ stats, loading }) {
  const items = [
    { label: 'Total', value: stats?.total },
    { label: 'Active', value: stats?.active, hint: 'Applied, assessment or interview' },
    { label: 'Interviews', value: stats?.byStatus?.Interview },
    { label: 'Offers', value: stats?.byStatus?.Offer },
    { label: 'Response rate', value: stats ? `${stats.responseRate}%` : undefined, hint: 'Assessments, interviews and offers out of submitted applications' },
    { label: 'Due this week', value: stats?.upcomingDeadlines, hint: 'Wishlist/applied items with a deadline in the next 7 days' },
  ];

  return (
    <section className="stats" aria-label="Summary statistics">
      {items.map((item) => (
        <div className="stat" key={item.label} title={item.hint}>
          <span className="stat__value">{loading && item.value === undefined ? '…' : item.value ?? 0}</span>
          <span className="stat__label">{item.label}</span>
        </div>
      ))}
    </section>
  );
}
