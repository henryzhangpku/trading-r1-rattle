#!/usr/bin/env bash
# Build a Markdown sensitivity table with the Trading-R1 engine.
set -euo pipefail
export LC_ALL=C
root=$(cd "$(dirname "$0")/.." && pwd)
if (($# == 0)); then set -- 10 11 12; fi

# Compute before printing so a failed valuation never leaves a partial table.
rows=()
for discount in 8 9 10 11 12; do
    row="| $discount% |"
    for growth in 1 2 3; do
        value=$("$root/trading-r1" calc dcf "0.$(printf '%02d' "$discount")" "0.0$growth" "$@")
        row+=" $(printf '%.2f' "$value") |"
    done
    rows+=("$row")
done

printf '%s\n' '# DCF sensitivity' ''
printf 'The future cash flows in order are %s.\n\n' "$*"
printf '%s\n' 'Rows show the discount rate. Columns show perpetual growth. Values use the same units as the cash flows.' '' \
    '| Discount rate | 1% | 2% | 3% |' '| ---: | ---: | ---: | ---: |' "${rows[@]}"
