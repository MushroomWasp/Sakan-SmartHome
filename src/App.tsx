import React, { useState } from 'react';
import {
  Activity,
  Bell,
  Code2,
  Cpu,
  House,
  LayoutDashboard,
  Users,
  Workflow,
  Zap,
  ChevronDown,
  PanelsTopLeft,
  X,
  Menu,
} from 'lucide-react';
import { HubProvider, useHub } from './ui/HubContext';
import { AutomationTab } from './ui/tabs/AutomationTab';
import { DeviceCatalogTab } from './ui/tabs/DeviceCatalogTab';
import { EnergyTab } from './ui/tabs/EnergyTab';
import { HouseholdsUsersTab } from './ui/tabs/HouseholdsUsersTab';
import { MonitoringAlertsTab } from './ui/tabs/MonitoringAlertsTab';
import { RoomsScenesTab } from './ui/tabs/RoomsScenesTab';
import { Dashboard } from './ui/Dashboard';

const pages = [
  ['Home', LayoutDashboard, Dashboard],
  ['Rooms', PanelsTopLeft, RoomsScenesTab],
  ['Devices', Cpu, DeviceCatalogTab],
  ['Automations', Workflow, AutomationTab],
  ['Monitoring', Activity, MonitoringAlertsTab],
  ['Energy', Zap, EnergyTab],
  ['People', Users, HouseholdsUsersTab],
] as const;

function Shell() {
  const { hub, feedback, notifyFeedback } = useHub();
  const [page, go] = useState(0);
  const [menu, open] = useState(false);
  const [log, toggle] = useState(false);
  const home = hub.getActiveHousehold(),
    user = hub.getActiveUser(),
    alerts = hub.getAlerts().length;
  const name = user.name.split(' (')[0];
  const [title, , Page] = pages[page];
  function visit(i: number) {
    go(i);
    open(false);
    window.scrollTo(0, 0);
  }
  return (
    <div
      className="shell"
      onKeyDown={(e) => {
        if (e.key === 'Escape') open(false);
      }}
    >
      <div className="workspace">
        <header>
          <div className="topbar">
            <button className="logo" onClick={() => visit(0)}>
              <span>
                <House size={23} strokeWidth={2.4} />
              </span>
              Sakan
            </button>
            <nav className={menu ? 'shown' : ''} aria-label="Main">
              {pages.map(([label, Icon], i) => (
                <button
                  key={label}
                  aria-current={page === i ? 'page' : undefined}
                  onClick={() => visit(i)}
                >
                  <Icon size={17} />
                  {label}
                </button>
              ))}
            </nav>
            <label className="chooser homeChoice">
              <House size={17} />
              <span>{home.name}</span>
              <ChevronDown size={15} />
              <select
                aria-label="Household"
                value={home.id}
                onChange={(e) => hub.switchHousehold(e.target.value)}
              >
                {hub.getHouseholds().map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="bell"
              aria-label={alerts + ' alerts'}
              onClick={() => visit(4)}
            >
              <Bell size={20} />
              {alerts > 0 && <b>{alerts}</b>}
            </button>
            <label className="chooser profile">
              <strong>{name[0]}</strong>
              <span>
                {name}
                <em>{user.role}</em>
              </span>
              <ChevronDown size={15} />
              <select
                aria-label="Active user"
                value={user.id}
                onChange={(e) => hub.switchActiveUser(e.target.value)}
              >
                {home.users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name.split(' (')[0]} · {u.role}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="mobile"
              aria-expanded={menu}
              aria-label="Navigation"
              onClick={() => open(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </header>
        <main>
          <div className="row pageTitle">
            <h1>{page === 0 ? 'Home overview' : title}</h1>
            <button
              className="link"
              aria-expanded={log}
              onClick={() => toggle(!log)}
            >
              <Code2 size={17} /> Pattern log
            </button>
          </div>
          {log && (
            <section className="trace">
              <button
                className="float-right"
                aria-label="Close log"
                onClick={() => toggle(false)}
              >
                <X size={18} />
              </button>
              <h2>GoF pattern log</h2>
              <div>
                {hub.getPatternTrace().map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </section>
          )}
          <div key={home.id + page} className="page">
            <Page navigate={visit} />
          </div>
        </main>
      </div>
      {feedback && (
        <div role="status" className="toast">
          {feedback}
          <button aria-label="Dismiss" onClick={() => notifyFeedback('')}>
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
export const App = () => (
  <HubProvider>
    <Shell />
  </HubProvider>
);
export default App;
