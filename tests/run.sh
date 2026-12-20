#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
CASE=$(mktemp -d)
trap 'rm -rf "$CASE"' EXIT
export CASE TR1_HOME="$CASE" PATH="$PWD/tests:$PATH" TR1_PROFILE=vllm TAURIC_API_KEY=fake ANTHROPIC_API_KEY=fake
unset TR1_SECONDS TR1_ROUNDS TR1_REVIEW TR1_CHECKS
near() {
    local expected=$1 result
    shift
    result=$(./trading-r1 calc "$@")
    jq -en --argjson x "$result" --argjson want "$expected" '($x-$want|fabs)<1e-9' >/dev/null
}
near 10 npv .1 -100 121
near 0.1 irr -100 0 121
near 100 bond 100 .05 .05 10
near 125 dcf .1 .02 10
near 1 stdev 1 2 3
near 0.25 growth 80 100
near 3 mean 2 3 4
near 8 pow 2 3
near 75 rsi 3 10 11 10 12
near 50 rsi 2 11 11 11
near 4 sma 2 1 3 5
near 4 ema 3 1 2 3 4 5
near 2 beta 100 100 120 110 96 99
near 1 correlation 100 100 120 110 96 99
[[ $(./trading-r1 calc bands 2 2 4) == 'lower=1 middle=3 upper=5' ]]
for args in 'irr 1 2' 'stdev 3' 'npv -1 1' 'div 1 0' 'risk 252 1 -1 3' 'mean NaN' 'dcf .03 .04 2'; do
    # shellcheck disable=SC2086
    if ./trading-r1 calc $args 2>/dev/null; then exit 1; fi
done
ask() {
    export SCENARIO=$1
    shift
    echo 0 > "$CASE/count"
    ./trading-r1 --json "$@" > "$CASE/result"
}
check() {
    jq -e "$1" "$CASE/${2:-result}" >/dev/null || { cat "$CASE/${2:-result}"; exit 1; }
}
ask normal --mode analytical --session test --export "$CASE/report.md" 'ABC "sales" ?'
check '.rounds==2 and .termination=="answer" and (.evidence|length)==3 and (.evidence[0]|contains("max_drawdown=-0.25"))'
check '(.messages[0].content|contains("assumptions")) and .messages[1].content=="ABC \"sales\" ?" and (.tools|length)>=12' 0
check '[.messages[]|select(.role=="tool")|.tool_call_id]==["a","b","c"] and (.messages[-2].content|endswith("12"))' 1
grep -q '## Evidence' "$CASE/report.md"
ask normal --session test 'Follow up'
check '.messages[2].content=="Draft [1]\nLine two" and .messages[3].content=="Follow up"' 0
TR1_WINDOW=100 ask normal --session test 'New question'
check '(.messages|length)==2 and .messages[1].content=="New question"' 0
TR1_CHECKS=1 ask check --verify 'check'
check '.text=="Revised [2]" and (.evidence|length)==6'
check 'has("tools")|not' 3
ask fallback --ground 'ground'
check '.text=="Draft [1]\nLine two"'
ask badtool --verify 'bad'
check '.evidence==[] and .rounds==2'
check '.messages[-1].content|startswith("Tool failed")' 1
TR1_ROUNDS=1 ask normal 'one'
check '.termination=="budget_report" and .rounds==1'
check 'has("tools")|not' 1
TR1_SECONDS=0 ask normal 'expired'
check '.termination=="budget_report"'
ask anthropic --profile anthropic 'test'
check '.text=="Twelve" and (.evidence[0]|endswith("12"))'
check '.messages[-1].content[0].tool_use_id=="u" and .tools[0].input_schema.type=="object"' 1
for kind in short broken offline; do
    if ask "$kind" test; then exit 1; fi
    check '.termination=="length" or .termination=="error"'
done
./trading-r1 --demo > "$CASE/demo"
grep -q "Offline example" "$CASE/demo"
# Keep the landing page examples reproducible without a provider.
./examples/dcf.sh > "$CASE/table"
diff -u examples/dcf.md "$CASE/table"
sed -n 's/^const data = \(.*\);$/\1/p' examples/explorer.html |
    jq -er '.[][]' > "$CASE/grid"
awk -F'|' '/^\| [0-9]+%/ {for(i=3;i<=5;i++) print $i+0}' "$CASE/table" > "$CASE/expected"
diff -u "$CASE/expected" "$CASE/grid"
./examples/dcf.sh 20 22 24 > "$CASE/custom"
grep -Fq '| 10% | 256.75 | 284.30 | 319.72 |' "$CASE/custom"
if ./examples/dcf.sh bad > "$CASE/incomplete" 2>/dev/null; then exit 1; fi
test ! -s "$CASE/incomplete"
./trading-r1 --demo --json --export "$CASE/demo.md" | jq . > "$CASE/demo.json"
diff -u examples/demo.json "$CASE/demo.json"
diff -u examples/report.md "$CASE/demo.md"
echo "All offline tests passed."
