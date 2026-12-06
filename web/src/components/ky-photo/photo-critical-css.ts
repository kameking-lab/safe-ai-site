export const photoKyCss = String.raw`
.photo-ky {
  --ink: #193d33;
  --line: #cddbd4;
  --wash: #f0f6f1;
  max-width: 660px;
  margin: 16px auto 48px;
  padding: 0 16px;
  color: var(--ink);
  outline: none;
  scroll-margin-top: 70px;
}
.photo-ky header {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 0 16px;
  /* The header sits on the page background, so follow the theme. */
  color: var(--foreground, var(--ink));
}
.pk-symbol {
  display: grid;
  place-items: center;
  background: #174b3d;
  color: white;
  border-radius: 14px;
  width: 54px;
  height: 54px;
}
.photo-ky h1,
.photo-ky h2,
.photo-ky h3,
.photo-ky p,
.photo-ky figure {
  margin: 0;
}
.photo-ky h1 {
  font-weight: 800;
  font-size: 26px;
  line-height: 1.15;
}
.photo-ky h2 {
  font-size: 24px;
  line-height: 1.35;
  font-weight: 750;
}
.photo-ky h3 {
  font-size: 19px;
  font-weight: 700;
}
.photo-ky small {
  display: block;
  font-size: 13px;
  line-height: 1.5;
  color: #476358;
}
.photo-ky p {
  font-size: 15px;
  line-height: 1.65;
}
.photo-ky p svg {
  display: inline;
  vertical-align: middle;
}
.photo-ky .pk-content {
  display: grid;
  gap: 14px;
  padding: 20px;
  background: white;
  border: 1px solid var(--line);
  border-radius: 18px;
  box-shadow: 0 5px 24px #193d3308;
}
.photo-ky button,
.photo-ky .pk-primary {
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 9px 14px;
  border: 1px solid #aabeb1;
  border-radius: 9px;
  background: white;
  font-size: 15px;
  font-weight: 650;
  color: var(--ink);
  cursor: pointer;
  text-decoration: none;
}
.photo-ky button:active,
.photo-ky .ui-press:active {
  transform: translateY(1px);
}
.photo-ky button:focus-visible,
.photo-ky input:focus-visible {
  outline: 3px solid #3e8d6c;
  outline-offset: 2px;
}
.photo-ky button[aria-pressed="true"] {
  background: #dfefe3;
  border-color: #276749;
}
.photo-ky .pk-primary {
  background: #174f40;
  color: white;
  justify-content: space-between;
  border-color: #174f40;
  padding: 12px 16px;
}
.photo-ky button:disabled {
  opacity: 0.52;
  cursor: default;
}
.photo-ky label {
  display: grid;
  gap: 6px;
  font-size: 14px;
  font-weight: 650;
}
.photo-ky input:not([type="checkbox"]) {
  width: 100%;
  min-width: 0;
  min-height: 46px;
  border: 1px solid #9db2a6;
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 16px;
  color: #172f28;
  background: #fff;
}
.pk-site,
.photo-mask {
  width: 100%;
  border-radius: 10px;
}
.photo-mask[data-blurring="true"],
.sign-pad {
  touch-action: none;
}
.photo-mask {
  object-fit: fill;
  height: auto;
}
.pk-progress,
.pk-row,
.pk-people,
.pk-scales {
  display: flex;
  gap: 8px;
}
.pk-progress {
  margin: 0 0 12px;
  gap: 4px;
}
.pk-progress i {
  flex: 1;
  height: 4px;
  border-radius: 2px;
  background: color-mix(in srgb, var(--foreground, #193d33) 18%, transparent);
}
.pk-progress i[data-active="true"] {
  background: #2a7355;
}
:root.dark .pk-progress i[data-active="true"] {
  background: #6cc79d;
}
.photo-ky h2:focus {
  outline: none;
}
.pk-sign-wait {
  display: block;
  height: 3px;
  margin-top: -8px;
  border-radius: 2px;
  background: #2a7355;
  transform-origin: left;
  animation: pk-sign-wait linear forwards;
}
@keyframes pk-sign-wait {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}
@media (prefers-reduced-motion: reduce) {
  .pk-sign-wait {
    animation: none;
    opacity: 0.5;
  }
}
.pk-names [data-signed] {
  opacity: 0.65;
}
.pk-heading small {
  font-weight: 700;
  letter-spacing: 0.04em;
}
.pk-box,
.pk-summary {
  display: grid;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--line);
  border-radius: 11px;
}
.pk-box legend {
  padding: 0 6px;
  font-weight: 700;
}
.pk-box + .pk-box {
  margin-top: 4px;
}
.pk-row {
  align-items: center;
  flex-wrap: wrap;
}
.pk-row button {
  flex: 1;
}
.pk-list {
  display: grid;
  gap: 8px;
}
.photo-ky .pk-candidate {
  display: grid;
  grid-template-columns: 32px 1fr auto;
  text-align: left;
  gap: 8px;
  padding: 10px;
}
.pk-candidate small {
  font-weight: 450;
}
.pk-candidate b {
  color: #346147;
  font-size: 13px;
}
.pk-rank,
.pk-result > b {
  border-radius: 50%;
  background: var(--wash);
  width: 29px;
  height: 29px;
  text-align: center;
  line-height: 29px;
}
.pk-candidate[aria-pressed="true"] .pk-rank,
.pk-result > b {
  background: #225c46;
  color: white;
}
.pk-scales {
  justify-content: space-between;
  flex-wrap: wrap;
  margin: 6px 0;
}
.pk-scales button {
  min-width: 44px;
  padding: 6px;
  border-radius: 5px;
}
.pk-scales small {
  margin-bottom: 3px;
}
.pk-scales > div > div {
  display: flex;
  gap: 2px;
}
.sign-pad {
  width: 100%;
  background: #fff;
  border: 1px dashed #819a89;
  border-radius: 8px;
}
.pk-avatar {
  width: 78px;
  height: 50px;
  object-fit: contain;
  background: #fff;
}
.pk-summary {
  gap: 9px;
}
/* Long one-line rows (the similar case) must not widen the record card. */
.photo-ky .pk-content > *,
.pk-summary > * {
  min-width: 0;
}
.pk-site {
  height: auto;
  max-height: 230px;
  object-fit: contain;
  background: #eef3ef;
}
.pk-result {
  display: grid;
  grid-template-columns: 30px minmax(0, 1fr);
  gap: 8px;
  border-top: 1px solid var(--line);
  padding-top: 9px;
}
.pk-people {
  flex-wrap: wrap;
}
.pk-people figcaption {
  font-size: 13px;
}
.photo-ky .pk-back {
  border: 0;
  background: transparent;
  justify-self: start;
}
.pk-message {
  background: #fff5d6;
  border-radius: 8px;
  padding: 10px;
}
.photo-ky section {
  display: grid;
  gap: 10px;
}
@media (max-width: 440px) {
  .photo-ky {
    padding: 0 8px;
  }
  .photo-ky .pk-content {
    padding: 14px;
  }
  .pk-scales {
    gap: 3px;
  }
  .pk-scales button {
    padding: 5px;
  }
}

.pk-inputs {
  display: grid;
  gap: 14px;
  min-width: 0;
}
.photo-ky .pk-context {
  justify-content: space-between;
  font-size: 14px;
  text-align: left;
}
.pk-context span {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.photo-ky .pk-description button[data-compact-text] {
  padding-inline: 4px;
  white-space: nowrap;
}
.pk-context svg {
  flex: none;
}
.pk-description label,
.pk-box h3 {
  margin: 6px 0;
}
.photo-ky .pk-box h3 {
  font-size: 15px;
}

.photo-ky .pk-history {
  margin-left: auto;
  font-size: 14px;
}
.photo-ky button,
.photo-ky .pk-picker {
  min-width: 44px;
}
.pk-names,
.pk-option-row,
.pk-image-tools {
  display: flex;
  gap: 6px;
}
.pk-names {
  flex-wrap: wrap;
  max-height: 156px;
  overflow-y: auto;
}
.pk-option-row {
  align-items: stretch;
}
.pk-option-row .pk-candidate {
  flex: 1;
  min-width: 0;
  grid-template-columns: 29px 1fr auto;
}
.photo-ky .pk-edit {
  flex-direction: column;
  padding: 4px;
  gap: 2px;
  font-size: 13px;
}
.pk-option fieldset {
  margin-top: 6px;
  min-width: 0;
}
.photo-ky .pk-picker {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 44px;
  padding: 8px 12px;
  border: 1px solid var(--line);
  border-radius: 9px;
  overflow: hidden;
  cursor: pointer;
}
.photo-ky .pk-picker input[type="file"] {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  opacity: 0;
  cursor: pointer;
}
.pk-picker:focus-within {
  outline: 3px solid #3e8d6c;
}
.pk-picker:has(:disabled),
.sign-pad[aria-disabled="true"] {
  opacity: 0.55;
}
.photo-ky .pk-pickers .pk-primary {
  flex: 1;
  min-height: 64px;
  font-size: 18px;
}
.pk-image {
  position: relative;
}
.pk-image-tools {
  position: absolute;
  top: 6px;
  right: 6px;
}
.pk-image-tools button {
  font-size: 13px;
  padding-inline: 9px;
}
.pk-inputs button[data-compact-text] {
  padding-inline: 4px;
  white-space: nowrap;
}

.photo-ky .pk-add-open {
  justify-self: start;
  min-height: 40px;
  padding: 6px 12px;
  border-style: dashed;
  font-size: 14px;
}
.pk-add,
.pk-similar {
  animation: pk-in 0.18s ease-out;
}
@keyframes pk-in {
  from {
    opacity: 0;
    transform: translateY(-3px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .pk-add,
  .pk-similar {
    animation: none;
  }
}
.pk-add label {
  margin-top: 2px;
}
.photo-ky .pk-mark {
  display: inline-block;
  margin-left: 6px;
  padding: 0 5px;
  border: 1px solid #9db2a6;
  border-radius: 4px;
  font-size: 11px;
  font-style: normal;
  font-weight: 700;
  line-height: 17px;
  vertical-align: 2px;
  color: #476358;
}
.photo-ky .pk-mark[data-origin="edited"],
.photo-ky .pk-mark[data-origin="added"] {
  border-color: #276749;
  color: #225c46;
}
.pk-record-fields {
  display: grid;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid var(--line);
}
.photo-ky label.pk-check {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  font-size: 15px;
  cursor: pointer;
}
.pk-check input {
  width: 22px;
  height: 22px;
  accent-color: #225c46;
}
.photo-ky .pk-goal {
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--wash);
}
.pk-goal strong {
  font-size: 17px;
}
.photo-ky .pk-similar {
  display: block;
  margin-top: 4px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 13px;
  color: #2a5f8a;
}
.pk-similar span {
  margin-right: 6px;
  font-weight: 700;
  color: #476358;
}
.photo-ky .pk-mark[data-origin="serious"] {
  border-color: #b42318;
  color: #a51b12;
}
/* AIを使わない道は、押さなければ何も変わらない文字リンク。 */
.photo-ky .pk-textlink {
  justify-self: start;
  min-height: 40px;
  padding: 4px 2px;
  border: 0;
  background: none;
  font-size: 14px;
  font-weight: 600;
  color: #2a5f8a;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.photo-ky .pk-note {
  font-size: 12px;
}
.pk-checks {
  display: grid;
  gap: 4px;
  padding: 8px 10px;
  border-left: 3px solid #c9a227;
  background: #fbf8ec;
  border-radius: 6px;
}
.photo-ky .pk-checks h3 {
  font-size: 14px;
}
.pk-checks ul,
.pk-skipped ul,
.photo-ky .pk-confirm {
  margin: 0;
  padding-left: 1.3em;
  display: grid;
  gap: 6px;
  font-size: 14px;
}
.pk-skipped {
  display: grid;
  gap: 6px;
  padding: 8px 10px;
  border: 1px solid #e4b4ad;
  border-radius: 8px;
  animation: pk-in 0.18s ease-out;
}
.photo-ky .pk-skipped h3 {
  font-size: 15px;
  color: #8a1c12;
}
.pk-skipped li strong,
.pk-confirm li strong {
  display: block;
}
.pk-skipped li span,
.pk-confirm li span {
  display: block;
  font-size: 13px;
}
/* 変更前の内容。点数は表示だけ、対策の文だけ押して戻せる。 */
.photo-ky .pk-prev {
  opacity: 0.55;
  font-size: 12px;
}
.photo-ky button.pk-prev-text {
  justify-self: start;
  min-height: 32px;
  margin-top: 4px;
  padding: 2px 8px;
  border-style: dashed;
  font-weight: 500;
}
.photo-ky .pk-similar-none {
  margin-top: 4px;
}
@media (prefers-reduced-motion: reduce) {
  .pk-skipped {
    animation: none;
  }
}
.pk-period {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
}
.photo-ky .pk-period input {
  width: auto;
  flex: 1 1 130px;
}

.photo-ky[data-ky-creator] { --ink: #1d261f; --line: #dcd5bf; --wash: #f4efdd; --pk-surface: #fffdf6; --pk-sub: #4f5a4c; --pk-accent: #2f6b3a; --pk-on-accent: #fff; --pk-danger: #8a1c12; }
.dark .photo-ky[data-ky-creator] { --ink: #eef2ea; --line: #3a4a3a; --wash: #243427; --pk-surface: #1b231d; --pk-sub: #b9c4b3; --pk-accent: #9fd28a; --pk-on-accent: #10200f; --pk-danger: #ffb8aa; }
.photo-ky[data-ky-creator] .pk-content, .photo-ky[data-ky-creator] .pk-summary,
.photo-ky[data-ky-creator] :is(button, input:not([type=checkbox]), textarea, select, .pk-picker) {
  background: var(--pk-surface); color: var(--ink); border-color: var(--line);
}
.photo-ky[data-ky-creator] :is(button, input, textarea, select):focus-visible { outline: 2px solid var(--pk-accent); outline-offset: 2px; }
.photo-ky[data-ky-creator] :is(.pk-content, .pk-summary) { padding: 14px; }
.photo-ky[data-ky-creator] small { color: var(--pk-sub); }
.photo-ky[data-ky-creator] :is(button, a).pk-primary { background: var(--pk-accent); color: var(--pk-on-accent); border-color: var(--pk-accent); }
.photo-ky[data-ky-creator] .pk-progress { gap: 6px; }
.photo-ky[data-ky-creator] .pk-progress span { flex: 1; padding: 8px 4px; border-radius: 8px; background: var(--wash); color: var(--ink); text-align: center; font-weight: 700; font-size: .875rem; }
.photo-ky[data-ky-creator] .pk-progress span[data-active=true] { background: var(--pk-accent); color: var(--pk-on-accent); }
.photo-ky[data-ky-creator] .pk-history { margin-left: auto; }
.photo-ky[data-ky-creator] .pk-pickers > * { flex: 1; min-width: 0; justify-content: center; }
.photo-ky[data-ky-creator] .pk-textlink { color: var(--pk-accent); }
.photo-ky[data-ky-creator] .pk-presets { margin-top: 6px; }
.photo-ky[data-ky-creator] .pk-presets button { flex: 0 1 auto; border-radius: 999px; }
.photo-ky[data-ky-creator] .pk-presets button[aria-pressed=true], .photo-ky[data-ky-creator] .pk-confirm li { background: var(--wash); color: var(--ink); }
.photo-ky[data-ky-creator] .pk-candidate[aria-pressed=true] { background: var(--wash); border-color: var(--pk-accent); color: var(--ink); }
.photo-ky[data-ky-creator] .pk-rank { background: var(--pk-accent); color: var(--pk-on-accent); }
.photo-ky[data-ky-creator] .pk-candidate-labels { display: flex; flex-wrap: wrap; gap: 4px; margin-block: 4px; }
.photo-ky[data-ky-creator] .pk-mark { margin-left: 0; color: var(--pk-sub); border-color: currentColor; }
.photo-ky[data-ky-creator] .pk-mark[data-origin="serious"],
.photo-ky[data-ky-creator] .pk-skipped h3 { color: var(--pk-danger); border-color: currentColor; }
.photo-ky[data-ky-creator] .pk-checks { background: var(--wash); color: var(--ink); }
.photo-ky[data-ky-creator] :is(.pk-prev, .pk-names [data-signed]) { opacity: 1; }

.pk-work-summary, .pk-group-heading, .pk-add-member { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.pk-work-summary img { width: 68px; height: 52px; object-fit: cover; border-radius: 8px; }
.pk-work-summary p { min-width: 0; flex: 1; overflow-wrap: anywhere; }
.pk-work-summary small { flex: none; }
.pk-group-heading h3 { font-size: 1rem; }
.pk-add-member > div { flex: 1; min-width: 0; }
.pk-sheet { display: grid; grid-template-columns: auto minmax(0,1fr); border: 1px solid var(--line); border-bottom: 0; font-size: .875rem; }
.pk-sheet :is(dt, dd) { padding: 8px; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; }
.pk-sheet dt { font-weight: 700; background: var(--wash); border-right: 1px solid var(--line); }
.pk-sheet ol { display: grid; gap: 6px; }
.photo-ky[data-ky-creator] .pk-export button { flex: 1 0 auto; }
@media (max-width: 420px) {
  .photo-ky[data-ky-creator] header { gap: 8px; }
  .photo-ky[data-ky-creator] .pk-symbol { width: 34px; height: 34px; }
  .photo-ky[data-ky-creator] .pk-symbol svg { width: 20px; }
  .photo-ky[data-ky-creator] h1 { font-size: 1.25rem; }
  .photo-ky[data-ky-creator] h2 { font-size: 1.25rem; }
  .photo-ky[data-ky-creator] .pk-content { padding: 12px; }
}
`;
