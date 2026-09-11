#!/usr/bin/env bash
set -euo pipefail
# Uploads the site/ pack to REG.RU FTP.
# Requires: FTP_SERVER FTP_USERNAME FTP_PASSWORD FTP_PATH
for v in FTP_SERVER FTP_USERNAME FTP_PASSWORD FTP_PATH; do
  if [ -z "${!v:-}" ]; then
    echo "missing $v" >&2
    exit 1
  fi
done

ROOT="$(cd "$(dirname "$0")" && pwd)/site"
cd "$ROOT"

python3 - <<'PY'
import os, ftplib
from pathlib import Path

host = os.environ["FTP_SERVER"]
user = os.environ["FTP_USERNAME"]
pw = os.environ["FTP_PASSWORD"]
path = os.environ["FTP_PATH"]
root = Path(".")
files = [str(p) for p in root.rglob("*") if p.is_file()]
print(f"connecting {host} files={len(files)}")
ftp = ftplib.FTP()
ftp.connect(host, 21, timeout=30)
ftp.login(user, pw)
ftp.set_pasv(True)
for part in path.strip("/").split("/"):
    if not part:
        continue
    try:
        ftp.cwd(part)
    except Exception:
        ftp.mkd(part)
        ftp.cwd(part)

def ensure_dir(rel_dir):
    if not rel_dir or rel_dir == ".":
        return
    ftp.cwd("/")
    for part in path.strip("/").split("/"):
        if part:
            ftp.cwd(part)
    for d in rel_dir.split("/"):
        try:
            ftp.cwd(d)
        except Exception:
            ftp.mkd(d)
            ftp.cwd(d)

for rel in files:
    rel = rel.replace("\\", "/")
    parent = str(Path(rel).parent)
    ensure_dir(parent if parent != "." else "")
    fname = Path(rel).name
    with open(rel, "rb") as f:
        ftp.storbinary(f"STOR {fname}", f)
    print("uploaded", rel)

ftp.quit()
print("done")
PY
