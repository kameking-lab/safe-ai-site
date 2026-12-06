export const todaySafetyClasses = {
  dashboard: "today-safety-dashboard",
  locationGroup: "today-safety-location-group",
  weather: "today-safety-weather",
  current: "today-safety-current",
  line: "today-safety-line",
  button: "today-safety-button",
  place: "today-safety-place",
  panel: "today-safety-panel",
  topics: "today-safety-topics",
  statusGrid: "today-safety-status-grid",
  status: "today-safety-status",
  legend: "today-safety-legend",
  week: "today-safety-week",
  changes: "today-safety-changes",
  muted: "today-safety-muted",
  sources: "today-safety-sources",
} as const;

export const todaySafetyCss = String.raw`
.today-safety-dashboard {
  --day-surface: #fffdf6;
  --day-bg: #f6f2e7;
  --day-text: #1d261f;
  --day-sub: #4f5a4c;
  --day-line: #dcd5bf;
  --day-link: #245f2f;
  --day-weather: #173d53;
  --day-sky: #d6ecf8;
  --day-normal-bg: #e5f1da;
  --day-normal: #285625;
  --day-caution-bg: #fff0cb;
  --day-caution: #6d450e;
  --day-review-bg: #fbe5e0;
  --day-review: #8b2824;
  --day-cool-bg: #e5effa;
  --day-cool: #254d75;
  display: grid;
  gap: 14px;
  color: var(--day-text);
}
.dark .today-safety-dashboard {
  --day-surface: #1b231d;
  --day-bg: #121814;
  --day-text: #eef2ea;
  --day-sub: #c4cec0;
  --day-line: #435347;
  --day-link: #a8dc95;
  --day-weather: #112e40;
  --day-sky: #d6ecf8;
  --day-normal-bg: #203728;
  --day-normal: #bce3ae;
  --day-caution-bg: #42321b;
  --day-caution: #ffdb97;
  --day-review-bg: #472727;
  --day-review: #ffc0b9;
  --day-cool-bg: #21364a;
  --day-cool: #c4e0ff;
}
.today-safety-dashboard h2 { font-size: 1.125rem; font-weight: 900; }
.today-safety-dashboard a { text-decoration: underline; text-underline-offset: 3px; color: var(--day-link); }
.today-safety-dashboard :is(button, input, a, summary):focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
.today-safety-location-group { display: grid; gap: 14px; }
.today-safety-weather {
  border-radius: 18px; padding: 16px; background: var(--day-weather); color: #fff;
  display: grid; gap: 5px;
}
.today-safety-weather p { color: var(--day-sky); font-size: .875rem; }
.today-safety-weather [data-weather-status] { min-block-size: 2lh; }
.today-safety-weather strong { font-size: 1.0625rem; }
.today-safety-current { display: flex; gap: 12px; align-items: center; }
.today-safety-current svg { width: clamp(40px, 12vw, 64px); height: clamp(40px, 12vw, 64px); flex: none; }
.today-safety-current h2 { font-size: clamp(2rem, 8vw, 2.65rem); }
.today-safety-current p { overflow-wrap: anywhere; }
.today-safety-line { display: flex; gap: 8px; justify-content: space-between; align-items: center; }
.today-safety-button {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px; flex: none; min-height: 44px;
  border: 1px solid var(--day-line); padding-inline: 10px; border-radius: 10px; background: var(--day-surface);
  color: var(--day-text); font-size: .8125rem; font-weight: 700; cursor: pointer;
}
.today-safety-weather .today-safety-button { background: transparent; border-color: #99bccf; color: #fff; }
.today-safety-button:disabled { cursor: default; }
.today-safety-place, .today-safety-panel, .today-safety-topics { background: var(--day-surface); border: 1px solid var(--day-line); border-radius: 14px; padding: 14px; }
.today-safety-place { display: grid; gap: 8px; }
.today-safety-place input {
  min-height: 44px; padding-inline: 10px; border-radius: 8px;
  color: var(--day-text); background: var(--day-surface); border: 1px solid var(--day-line);
}
.today-safety-place ul { display: flex; gap: 6px; flex-wrap: wrap; }
.today-safety-status-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 7px; }
.today-safety-status {
  min-width: 0; display: flex; flex-direction: column; gap: 3px; border: 1px solid var(--day-line); border-radius: 12px;
  padding: 8px; background: var(--day-surface); color: var(--day-sub); overflow-wrap: anywhere;
}
.today-safety-status h3 { font-size: .75rem; font-weight: 800; }
.today-safety-status strong { font-size: .875rem; font-weight: 900; }
.today-safety-status div { font-size: .75rem; line-height: 1.5; }
.today-safety-status small { display: block; font-size: .75rem; }
.today-safety-status[data-short=true] div { font-size: .75rem; }
.today-safety-status[data-level=normal] { color: var(--day-normal); background: var(--day-normal-bg); }
.today-safety-status[data-level=caution] { color: var(--day-caution); background: var(--day-caution-bg); }
.today-safety-status[data-level=review] { color: var(--day-review); background: var(--day-review-bg); }
.today-safety-legend { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: -8px; font-size: .75rem; }
.today-safety-legend li { border-radius: 999px; padding: 1px 7px; font-weight: 700; }
.today-safety-legend li[data-level=normal] { color: var(--day-normal); background: var(--day-normal-bg); }
.today-safety-legend li[data-level=caution] { color: var(--day-caution); background: var(--day-caution-bg); }
.today-safety-legend li[data-level=review] { color: var(--day-review); background: var(--day-review-bg); }
.today-safety-week { display: grid; grid-template-columns: repeat(7,minmax(0,1fr)); gap: 3px; margin-block: 10px; }
.today-safety-week li { display: grid; gap: 2px; border-radius: 8px; text-align: center; padding: 6px 1px; background: var(--day-bg); font-size: .75rem; overflow-wrap: anywhere; }
.today-safety-week li[data-change] { background: var(--day-caution-bg); color: var(--day-caution); }
.today-safety-week li[data-change^="-"] { background: var(--day-cool-bg); color: var(--day-cool); }
.today-safety-week li[data-alert=true] { background: var(--day-review-bg); color: var(--day-review); }
.today-safety-changes { display: grid; gap: 6px; }
.today-safety-changes li { border-radius: 8px; padding: 8px; font-size: .875rem; }
.today-safety-changes li[data-kind=warning] { background: var(--day-review-bg); color: var(--day-review); }
.today-safety-changes li[data-kind=warm] { background: var(--day-caution-bg); color: var(--day-caution); }
.today-safety-changes li[data-kind=cool] { background: var(--day-cool-bg); color: var(--day-cool); }
.today-safety-topics h2 { font-size: 1rem; }
.today-safety-topics p, .today-safety-muted { font-size: .8125rem; color: var(--day-sub); }
.today-safety-topics ul { display: grid; gap: 8px; margin-top: 8px; }
.today-safety-topics li { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 8px; padding: 8px 0; border-top: 1px solid var(--day-line); }
.today-safety-topics li[data-priority=true] { padding: 8px; border: 0; border-radius: 8px; background: var(--day-caution-bg); color: var(--day-caution); }
.today-safety-topics li[data-priority=true] a { color: inherit; }
.today-safety-topics li strong { font-size: .75rem; border: 1px solid currentColor; border-radius: 999px; padding: 1px 6px; }
.today-safety-topics li small { font-size: .75rem; color: var(--day-sub); }
.today-safety-topics li a { flex-basis: 100%; font-size: .875rem; font-weight: 700; }
.today-safety-panel summary { padding-block: 5px; cursor: pointer; font-weight: 800; }
.today-safety-sources { display: grid; grid-template-columns: auto minmax(0,1fr); gap: 8px 12px; margin-top: 10px; font-size: .8125rem; color: var(--day-sub); }
.today-safety-sources dt { font-weight: 800; }
@media (min-width: 768px) {
  .today-safety-dashboard { gap: 16px; }
  .today-safety-weather { padding: 22px; }
  .today-safety-status-grid { gap: 12px; }
  .today-safety-status { padding: 12px; }
  .today-safety-status h3, .today-safety-status div { font-size: .875rem; }
  .today-safety-status strong { font-size: 1.125rem; }
  .today-safety-place, .today-safety-panel, .today-safety-topics { padding: 16px; }
  .today-safety-week { gap: 6px; }
  .today-safety-week li { padding: 8px; font-size: .875rem; }
}
`;
