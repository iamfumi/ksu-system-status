import json, ssl, socket, time, urllib.request, urllib.error, urllib.parse
from datetime import datetime, timezone, timedelta
from pathlib import Path

SERVICES = [
    ("website", "大学公式Webサイト", "https://www.kyoto-su.ac.jp/"),
    ("moodle", "moodle", "https://cclms.kyoto-su.ac.jp/"),
    ("gakunin", "学認（認証方式選択画面）", "https://gakunin.kyoto-su.ac.jp/user/authselect.php"),
    ("bindnote", "POST（BIND.note）", "https://post.kyoto-su.ac.jp/bn/"),
    ("ccinfo", "コンピュータ環境の使い方", "https://www.kyoto-su.ac.jp/ccinfo/"),
    ("m365", "Microsoft 365", "https://www.microsoft365.com/"),
    ("outlook", "Outlook", "https://outlook.office.com/"),
    ("teams", "Microsoft Teams", "https://teams.microsoft.com/"),
]
path = Path("docs/status.json")
now = datetime.now(timezone.utc)
old = json.loads(path.read_text()) if path.exists() else {}
previous = {s["id"]: s for s in old.get("services", [])}
services = []
for ident, name, url in SERVICES:
    start = time.monotonic()
    code = None
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "KSU-status-test/1.0"})
        with urllib.request.urlopen(req, timeout=10) as response:
            code = response.status
    except urllib.error.HTTPError as e:
        code = e.code
    except (OSError, ValueError):
        pass
    ms = round((time.monotonic()-start)*1000)
    state = ("slow" if ms > 3000 else "up") if code and 200 <= code < 400 else ("unknown" if code in (401,403,429) else "down")
    expires = None
    try:
        host = urllib.parse.urlsplit(url).hostname
        with socket.create_connection((host,443), timeout=8) as sock:
            with ssl.create_default_context().wrap_socket(sock,server_hostname=host) as tls:
                expires = datetime.fromtimestamp(ssl.cert_time_to_seconds(tls.getpeercert()["notAfter"]),timezone.utc).isoformat()
    except (OSError, ValueError, KeyError):
        pass
    history = [h for h in (previous.get(ident,{}).get("history",[]) if previous.get(ident,{}).get("url")==url else []) if datetime.fromisoformat(h["at"]) >= now-timedelta(days=30)]
    history.append({"at":now.isoformat(),"state":state,"ms":ms})
    services.append({"id":ident,"name":name,"url":url,"state":state,"ms":ms,"code":code,"expires":expires,"history":history})
path.parent.mkdir(exist_ok=True)
path.write_text(json.dumps({"updated":now.isoformat(),"services":services},ensure_ascii=False,separators=(",",":")))
