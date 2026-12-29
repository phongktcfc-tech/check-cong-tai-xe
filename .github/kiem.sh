# kiểm tra bản Claude vừa sửa: đúng cú pháp, mở app không lỗi, chụp ảnh. Có lỗi thì ghi ra "loi" để Claude tự sửa một lần
set -u
[ -f "$RUNNER_TEMP/lan1.json" ] || cp "$EXEC_FILE" "$RUNNER_TEMP/lan1.json"
export EXEC_FILE="$RUNNER_TEMP/lan1.json"
if [ -z "$(git status --porcelain --untracked-files=no)" ]; then exit 0; fi
if ! git diff --quiet -- .github CLAUDE.md; then echo "Không được sửa .github hay CLAUDE.md"; exit 1; fi
rm -rf "$OUT"
loi=""
if out=$(node .github/check.js 2>&1); then
  # trục trặc khi chụp thì vẫn cho duyệt, chỉ thiếu ảnh
  [ -d "$NODE_PATH/playwright-core" ] || npm i --prefix "$RUNNER_TEMP/pw" --ignore-scripts --no-audit --no-fund --silent playwright-core@1.66.1
  timeout 240 node .github/shot.js || echo "::warning::Không chụp được ảnh"
  if [ -f "$OUT/ketqua.json" ]; then loi=$(node -p 'JSON.parse(fs.readFileSync(process.argv[1], "utf8")).errors.join("\n")' "$OUT/ketqua.json"); fi
else
  loi=$(printf '%s' "$out" | head -n 6 | cut -c1-600)
fi
if [ -n "$loi" ]; then
  echo "Lỗi: $loi"
  d="HET_$RANDOM$RANDOM"
  { echo "loi<<$d"; echo "$loi"; echo "$d"; } >> "$GITHUB_OUTPUT"
fi
