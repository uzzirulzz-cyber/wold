declare -a PAIRS=(
"chatgpt|ChatGPT Plus OpenAI subscription interface"
"youtube|YouTube Premium streaming subscription"
"nordvpn|NordVPN secure connection app interface"
)
OUT=/tmp/img-3
mkdir -p "$OUT"
for pair in "${PAIRS[@]}"; do
  key="${pair%%|*}"; q="${pair##*|}"
  raw=$(z-ai image-search -q "$q" -c 1 --gl us --no-rank 2>/dev/null)
  url=$(echo "$raw" | python3 -c "import json,sys;raw=sys.stdin.read();idx=raw.find('{');d=json.loads(raw[idx:]);r=d.get('results') or [];print(r[0]['original_url'] if r else '')" 2>/dev/null)
  if [ -n "$url" ]; then echo "$url" > "$OUT/$key.url"; echo "OK $key → $url"; else echo "FAIL $key"; fi
done
