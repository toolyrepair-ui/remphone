#!/usr/bin/env bash
set -euo pipefail
# Uploads patched styles.css + html cache-bust to REG.RU FTP.
# Requires: FTP_SERVER FTP_USERNAME FTP_PASSWORD FTP_PATH
for v in FTP_SERVER FTP_USERNAME FTP_PASSWORD FTP_PATH; do
  if [ -z "${!v:-}" ]; then
    echo "missing $v" >&2
    exit 1
  fi
done
SRC=${1:-/tmp/rr-test}
cd "$SRC"
python3 - <<'PY'
import os, ftplib
from pathlib import Path
host=os.environ["FTP_SERVER"]
user=os.environ["FTP_USERNAME"]
pw=os.environ["FTP_PASSWORD"]
path=os.environ["FTP_PATH"]
files=["styles.css"]
files += [str(p) for p in Path(".").rglob("*.html") if "styles.css?v=btn-contrast1" in p.read_text(encoding="utf-8", errors="ignore")]
print(f"connecting {host} files={len(files)}")
ftp=ftplib.FTP()
ftp.connect(host, 21, timeout=30)
ftp.login(user, pw)
ftp.set_pasv(True)
# cd into path
for part in path.strip("/").split("/"):
    if not part: continue
    try:
        ftp.cwd(part)
    except Exception:
        ftp.mkd(part); ftp.cwd(part)
for rel in files:
    rel=rel.replace("\\","/")
    parts=rel.split("/")
    # walk dirs then back
    here=[]
    if len(parts)>1:
        for d in parts[:-1]:
            try: ftp.cwd(d)
            except Exception:
                ftp.mkd(d); ftp.cwd(d)
            here.append(d)
    fname=parts[-1]
    with open(rel,"rb") as f:
        ftp.storbinary(f"STOR {fname}", f)
    print("uploaded", rel)
    for _ in here:
        ftp.cwd("..")
ftp.quit()
print("done")
PY
