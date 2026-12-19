#!/usr/bin/env bash
# Runs AnzenPurchaseUITests on an iPad and an iPhone simulator and exports the screenshots.
# Exit status is non-zero unless Apple's purchase sheet opened on every device.
set -uo pipefail
cd "$(dirname "$0")/.."
out=build/sim
rm -rf "$out"; mkdir -p "$out"
xcrun simctl list devices available > "$out/devices.txt"
pick() { # first available simulator whose name matches one of the patterns, in order
  for pattern in "$@"; do
    udid=$(xcrun simctl list devices available -j | python3 -c '
import json,re,sys
pattern=sys.argv[1]
for runtime,devices in json.load(sys.stdin)["devices"].items():
    if "iOS" not in runtime: continue
    for d in devices:
        if re.fullmatch(pattern,d["name"]): print(d["udid"],d["name"],runtime.split(".")[-1],sep="|"); raise SystemExit
' "$pattern")
    if [ -n "$udid" ]; then echo "$udid"; return 0; fi
  done
  return 1
}
status=0
for kind in ${SIM_KINDS:-ipad iphone}; do
  if [ "$kind" = ipad ]; then entry=$(pick 'iPad Air 11-inch \(M3\)' 'iPad Air 11-inch.*' 'iPad Air.*' 'iPad.*'); else entry=$(pick 'iPhone 17 Pro Max' 'iPhone 17.*' 'iPhone 1[0-9].*'); fi
  udid=${entry%%|*}; echo "ANZEN_DEVICE $kind $entry" | tee -a "$out/summary.txt"
  xcrun simctl shutdown "$udid" >/dev/null 2>&1 || true
  xcrun simctl erase "$udid"
  xcrun simctl boot "$udid" >/dev/null 2>&1 || true
  # The web layer's console (Capacitor Debug builds forward it) explains any purchase message.
  xcrun simctl spawn "$udid" log stream --level debug --style compact \
    --predicate 'process == "App" AND (eventMessage CONTAINS "billing" OR eventMessage CONTAINS "[warn]" OR eventMessage CONTAINS "[error]" OR eventMessage CONTAINS "Purchases" OR eventMessage CONTAINS "StoreKit")' \
    > "$out/$kind-app-console.log" 2>&1 &
  logpid=$!
  xcodebuild test \
    -project ios/App/App.xcodeproj -scheme App -configuration Debug \
    -destination "platform=iOS Simulator,id=$udid" \
    -resultBundlePath "$out/$kind.xcresult" \
    CODE_SIGN_IDENTITY=- CODE_SIGNING_REQUIRED=NO CODE_SIGNING_ALLOWED=YES DEVELOPMENT_TEAM= \
    > "$out/$kind-xcodebuild.log" 2>&1
  code=$?
  kill "$logpid" >/dev/null 2>&1 || true
  grep -nE "billing|PURCHASE|purchase" "$out/$kind-app-console.log" | tail -80 | sed 's/^/ANZEN_CONSOLE /' >> "$out/summary.txt" || true
  grep -E 'ANZEN_|error:|Test Case|\*\* TEST' "$out/$kind-xcodebuild.log" | tee -a "$out/summary.txt"
  echo "ANZEN_EXIT $kind $code" | tee -a "$out/summary.txt"
  mkdir -p "$out/$kind-shots"
  xcrun xcresulttool export attachments --path "$out/$kind.xcresult" --output-path "$out/$kind-shots" >/dev/null 2>&1 || true
  # Give each exported PNG its step name so the artifact list reads in order.
  python3 - "$out/$kind-shots" <<'PY' || true
import json,os,sys
d=sys.argv[1]; p=os.path.join(d,'manifest.json')
if os.path.exists(p):
    for test in json.load(open(p)):
        for a in test.get('attachments',[]):
            src=os.path.join(d,a['exportedFileName']); name=(a.get('suggestedHumanReadableName') or a['exportedFileName']).replace('/','_')
            if os.path.exists(src): os.replace(src,os.path.join(d,name if name.endswith('.png') else name+'.png'))
PY
  ls "$out/$kind-shots" | tee -a "$out/summary.txt"
  [ "$code" -eq 0 ] || status=1
done
echo "===== ANZEN SUMMARY (both devices) ====="
grep -E '^ANZEN_(DEVICE|STAGE|SEEN|ALERT|BUTTON|MISSING|RESULT|SHEET|SPRINGBOARD|EXIT)|Test Case .*(passed|failed)' "$out/summary.txt" | cut -c1-1600
exit $status
