export type Tab = 'aul' | 'nomad' | 'family' | 'deeds';

const TABS: { id: Tab; label: string }[] = [
  { id: 'aul', label: 'Аул' },
  { id: 'nomad', label: 'Кочевье' },
  { id: 'family', label: 'Семья' },
  { id: 'deeds', label: 'Дела' },
];

export function TabBar({ tab, onTab, badges }: { tab: Tab; onTab(t: Tab): void; badges: Partial<Record<Tab, boolean>> }) {
  return (
    <nav className="tabbar" aria-label="Разделы">
      {TABS.map((t) => (
        <button key={t.id} type="button" className={t.id === tab ? 'tab active' : 'tab'} aria-current={t.id === tab ? 'page' : undefined} onClick={() => onTab(t.id)}>
          {t.label}
          {badges[t.id] && <span className="dot" aria-label="нужно внимание" />}
        </button>
      ))}
    </nav>
  );
}
