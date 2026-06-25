declare -a PAIRS=(
"appletv|Apple TV Plus streaming service subscription"
"paramount|Paramount Plus streaming service subscription"
"max|hbo max streaming service subscription"
"ytmusic|YouTube Music streaming premium subscription"
"applemusic|Apple Music streaming subscription service"
"tidal|Tidal HiFi music streaming service"
"canva|Canva Pro design tool subscription"
"psplus|PlayStation Plus gaming subscription service"
"xbox|Xbox Game Pass gaming subscription"
"nintendo|Nintendo Switch Online gaming subscription"
)
OUT=/tmp/img-new
mkdir -p "$OUT"
for pair in "${PAIRS[@]}"; do
  key="${pair%%|*}"; q="${pair##*|}"
  raw=$(z-ai image-search -q "$q" -c 1 --gl us --no-rank 2>/dev/null)
  url=$(echo "$raw" | python3 -c "import json,sys;raw=sys.stdin.read();idx=raw.find('{');d=json.loads(raw[idx:]);r=d.get('results') or [];print(r[0]['original_url'] if r else '')" 2>/dev/null)
  if [ -n "$url" ]; then echo "$url" > "$OUT/$key.url"; echo "OK $key → $url"; else echo "FAIL $key"; fi
done
