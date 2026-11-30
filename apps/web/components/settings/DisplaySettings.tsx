'use client';

import type { UserSettings } from '@/hooks/useUserSettings';
import { DASHBOARD_WIDGETS, BRIEFING_SECTIONS } from '@/lib/layout-keys';
import { capabilityEnabled } from '@/lib/capabilities';
import { useAuth } from '@/components/providers/AuthProvider';
import { useMobileConnected } from '@/hooks/useMobileConnected';

interface Props {
  settings: UserSettings;
  saving: boolean;
  onSave: (updates: Partial<UserSettings>) => Promise<void>;
}

function Toggle({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      disabled={disabled}
      className={`relative w-11 h-6 rounded-full transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${checked ? 'bg-brand' : 'bg-border'}`}
    >
      <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );
}

// Mirrors the sidebar groups in app/(dashboard)/layout.tsx.
// `locked` items (Chat, Settings) are always shown and can't be hidden.
const SIDEBAR_GROUPS: { label: string; items: { key: string; label: string; locked?: boolean; hint?: string }[] }[] = [
  {
    label: 'Primary',
    items: [
      { key: 'chat', label: 'Chat', locked: true },
      { key: 'dashboard', label: 'Dashboard' },
      { key: 'projects', label: 'Projects' },
    ],
  },
  {
    label: 'Workspace',
    items: [
      { key: 'goals', label: 'Goals' },
      { key: 'reminders', label: 'Reminders' },
    ],
  },
  {
    label: 'More',
    items: [
      { key: 'capabilities', label: 'Capabilities' },
      { key: 'settings', label: 'Settings', locked: true },
    ],
  },
];

function Row({ label, hint, sublabel, checked, disabled, onChange }: {
  label: string; hint?: string; sublabel?: string; checked: boolean; disabled?: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between p-4 gap-6">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-text">{label}</p>
          {sublabel && <span className="text-[10px] text-muted/60 uppercase tracking-wider">{sublabel}</span>}
        </div>
        {hint && <p className="text-xs text-muted mt-0.5">{hint}</p>}
      </div>
      <Toggle checked={checked} onChange={onChange} disabled={disabled} />
    </div>
  );
}

export default function DisplaySettings({ settings, saving, onSave }: Props) {
  const { user } = useAuth();
  const mobileConnected = useMobileConnected(user?.uid);
  const sidebarHidden = settings.sidebar?.hidden ?? [];
  const dashHidden = settings.layout?.dashboardHidden ?? [];
  const briefHidden = settings.layout?.briefingHidden ?? [];
  const briefingOn = capabilityEnabled(settings.capabilities, 'dailyBriefing');

  const setSidebar = (key: string, show: boolean) => {
    const next = show ? sidebarHidden.filter(k => k !== key) : Array.from(new Set([...sidebarHidden, key]));
    onSave({ sidebar: { hidden: next, workspaceCollapsed: settings.sidebar?.workspaceCollapsed ?? false } });
  };
  const setDash = (key: string, show: boolean) => {
    const next = show ? dashHidden.filter(k => k !== key) : Array.from(new Set([...dashHidden, key]));
    onSave({ layout: { dashboardHidden: next, briefingHidden: briefHidden } });
  };
  const setBrief = (key: string, show: boolean) => {
    const next = show ? briefHidden.filter(k => k !== key) : Array.from(new Set([...briefHidden, key]));
    onSave({ layout: { dashboardHidden: dashHidden, briefingHidden: next } });
  };
  const setBriefingMaster = (on: boolean) => {
    onSave({ capabilities: { ...settings.capabilities, dailyBriefing: on } as UserSettings['capabilities'] });
  };

  // "Animations" is the friendly inverse of the stored `reduceMotion` flag:
  // animations on == reduceMotion off. Reuses the same cross-device machinery.
  const setAnimations = (on: boolean) => {
    const reduce = !on;
    try {
      if (reduce) localStorage.setItem('modus-reduce-motion', '1');
      else localStorage.removeItem('modus-reduce-motion');
      document.documentElement.toggleAttribute('data-reduce-motion', reduce);
    } catch { /* storage may be blocked; the setting still saves below */ }
    onSave({ reduceMotion: reduce });
  };

  // Applied to <html> right away so the change shows before Firestore echoes
  // it back; the dashboard layout listener keeps every device in step.
  const bubble = settings.bubbleColor ?? 'violet';
  const setBubble = (color: 'violet' | 'black') => {
    try {
      if (color === 'black') {
        document.documentElement.setAttribute('data-bubble', 'black');
        localStorage.setItem('modus-bubble', 'black');
      } else {
        document.documentElement.removeAttribute('data-bubble');
        localStorage.removeItem('modus-bubble');
      }
    } catch { /* storage may be blocked; the setting still saves below */ }
    onSave({ bubbleColor: color });
  };

  return (
    <div className="space-y-10">
      <div>
        <h2 className="text-lg font-semibold text-text mb-1">Display</h2>
        <p className="text-sm text-muted">Choose what you see and where. Turn off anything you don&apos;t use, nothing is lost, and hidden sidebar items stay reachable with <kbd className="text-[10px] bg-panel border border-border rounded px-1 py-0.5 font-mono">⌘K</kbd>.</p>
      </div>

      {/* Appearance */}
      <section className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-text">Appearance</h3>
          <p className="text-xs text-muted mt-0.5">Motion and visual effects.</p>
        </div>
        <div className="bg-panel border border-border rounded-xl divide-y divide-border">
          <Row
            label="Animations"
            hint="Show motion and animated effects across Modus"
            checked={!(settings.reduceMotion ?? false)}
            disabled={saving}
            onChange={setAnimations}
          />
          <div className="flex items-center justify-between p-4 gap-6">
            <div className="min-w-0">
              <p className="text-sm font-medium text-text">Message bubble</p>
              <p className="text-xs text-muted mt-0.5">The color of your messages in chat</p>
            </div>
            <div className="flex items-center gap-2" role="radiogroup" aria-label="Message bubble color">
              {([
                { key: 'violet', label: 'Violet', swatch: 'bg-[#6d28d9]' },
                { key: 'black', label: 'Black', swatch: 'bg-[#141416] dark:bg-[#3a3a40]' },
              ] as const).map(o => (
                <button
                  key={o.key}
                  type="button"
                  role="radio"
                  aria-checked={bubble === o.key}
                  disabled={saving}
                  onClick={() => setBubble(o.key)}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors disabled:opacity-50 ${
                    bubble === o.key ? 'border-text/40 text-text' : 'border-border text-muted hover:text-text'
                  }`}
                >
                  <span className={`w-3.5 h-3.5 rounded-full ${o.swatch}`} aria-hidden />
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Sidebar */}
      <section className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-text">Sidebar</h3>
          <p className="text-xs text-muted mt-0.5">Which destinations show in your navigation.</p>
        </div>
        {SIDEBAR_GROUPS.map(group => (
          <div key={group.label}>
            <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2 px-1">{group.label}</p>
            <div className="bg-panel border border-border rounded-xl divide-y divide-border">
              {group.items.map(item => {
                // Goals and Reminders live in the Workspace group and only make
                // sense once the phone app feeds them, so they stay off and
                // locked until a phone is connected.
                const needsPhone = group.label === 'Workspace' && !mobileConnected;
                return (
                  <Row
                    key={item.key}
                    label={item.label}
                    hint={needsPhone ? 'Connect your phone to enable' : item.hint}
                    sublabel={item.locked ? 'Always shown' : needsPhone ? 'Phone' : undefined}
                    checked={item.locked ? true : needsPhone ? false : !sidebarHidden.includes(item.key)}
                    disabled={saving || item.locked || needsPhone}
                    onChange={v => setSidebar(item.key, v)}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </section>

      {/* Dashboard */}
      <section className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-text">Dashboard</h3>
          <p className="text-xs text-muted mt-0.5">Which widgets appear on your dashboard.</p>
        </div>
        <div className="bg-panel border border-border rounded-xl divide-y divide-border">
          {DASHBOARD_WIDGETS.map(w => (
            <Row
              key={w.key}
              label={w.label}
              hint={w.hint}
              checked={!dashHidden.includes(w.key)}
              disabled={saving}
              onChange={v => setDash(w.key, v)}
            />
          ))}
        </div>
      </section>

      {/* Briefing */}
      <section className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-text">Daily briefing</h3>
          <p className="text-xs text-muted mt-0.5">Your morning briefing and which cards it includes.</p>
        </div>
        <div className="bg-panel border border-border rounded-xl divide-y divide-border">
          <Row
            label="Daily briefing"
            hint="Generate and show your morning briefing"
            checked={briefingOn}
            disabled={saving}
            onChange={setBriefingMaster}
          />
        </div>
        <div className={briefingOn ? '' : 'opacity-50 pointer-events-none'}>
          <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2 px-1">Briefing cards</p>
          <div className="bg-panel border border-border rounded-xl divide-y divide-border">
            {BRIEFING_SECTIONS.map(s => (
              <Row
                key={s.key}
                label={s.label}
                hint={s.hint}
                checked={!briefHidden.includes(s.key)}
                disabled={saving || !briefingOn}
                onChange={v => setBrief(s.key, v)}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
