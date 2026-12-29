"""Build the public Pages download links. Never save SDU sessions or log signed URLs."""
import hashlib
import html
import json
import os
import re
import sys
import time
from http.cookiejar import CookieJar
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import parse_qs, unquote, urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, HTTPCookieProcessor, Request, build_opener

SITE = "https://icebearhound.github.io/"
ORIGIN = "https://icloud.sdu.edu.cn"
REPO = "IcebearHound/icebear-launcher"
SHARE = re.compile(r"https://icloud\.sdu\.edu\.cn/link/[a-fA-F0-9]{34}")
PAGES = {"index.html": 1, "games.html": 2, "launcher.html": 2}
MANIFEST = "launcher-download.json"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def check(ok, message):
    if not ok:
        raise ValueError(message)


def read_json(client, request):
    with client.open(request, timeout=25) as response:
        raw = response.read(2**21 + 1)
        check(response.status == 200 and len(raw) <= 2**21, "Unexpected JSON response")
        return json.loads(raw)


def latest():
    headers = {"Accept": "application/vnd.github+json"}
    if token := os.getenv("GH_TOKEN"):
        headers["Authorization"] = "Bearer " + token
    release = read_json(build_opener(NoRedirect), Request(
        f"https://api.github.com/repos/{REPO}/releases/latest", headers=headers))
    tag = release["tag_name"]
    check(re.fullmatch(r"launcher-\d+(?:\.\d+){1,3}", tag)
          and not release["draft"] and not release["prerelease"], "Unexpected release")
    name = f"IcebearSetup-{tag.removeprefix('launcher-')}-x64.exe"
    [asset] = [a for a in release["assets"] if a["name"] == name and a["state"] == "uploaded"]
    check(asset["browser_download_url"] == f"https://github.com/{REPO}/releases/download/{tag}/{name}"
          and 0 < asset["size"] <= 256 * 1024**2
          and re.fullmatch(r"sha256:[a-f0-9]{64}", asset["digest"]), "Invalid installer metadata")
    return dict(name=name, size=asset["size"], sha256=asset["digest"][7:])


def expiry(url, name):
    u = urlsplit(url)
    params = parse_qs(u.query)
    check(u.scheme == "https" and u.netloc in ("icloud.sdu.edu.cn", "icloud.sdu.edu.cn:443")
          and len(url) <= 8192 and not u.fragment
          and re.fullmatch(r"/bucket\d+/[a-fA-F0-9-]+/[a-fA-F0-9]+/[a-fA-F0-9]+", u.path)
          and set(params) == {"response-content-disposition", "AWSAccessKeyId", "Expires", "Signature"}
          and all(len(v) == 1 for v in params.values())
          and params["response-content-disposition"][0].endswith(name), "Invalid SDU attachment URL")
    return int(params["Expires"][0])


def ticket(share, installer):
    check(SHARE.fullmatch(share), "Expected the public launcher folder")
    jar = CookieJar()
    client = build_opener(NoRedirect, HTTPCookieProcessor(jar))
    try:
        with client.open(share, timeout=25):
            raise ValueError("No share redirect")
    except HTTPError as exc:
        with exc:
            check(exc.code == 302, "Cannot open the share")
            page = urljoin(share, exc.headers["Location"])
    code = share.rsplit("/", 1)[1]
    query = parse_qs(urlsplit(page).query)
    check(page.partition("?")[0] == f"{ORIGIN}/anyshare/link/{code}"
          and query.get("type") == ["anonymous"] and query.get("item_type") == ["folder"]
          and query.get("password_required") == ["false"] and query.get("verify_mobile") == ["false"],
          "Not a public folder")
    token = next(unquote(c.value) for c in jar if c.name == "link_token:" + code)

    def api(path, body=None):
        headers = {"Referer": page, "Authorization": "Bearer " + token, "Content-Type": "application/json"}
        data = None if body is None else json.dumps(body).encode()
        return read_json(client, Request(ORIGIN + "/api/" + path, data, headers))

    [root] = api("efast/v1/entry-item")
    check(root["type"] == "folder", "Expected a folder")
    files = api("efast/v1/dir/list", {"docid": root["id"], "by": "name", "sort": "asc"})["files"]
    matches = [f for f in files if f["name"] == installer["name"]]
    check(len(matches) == 1 and matches[0]["size"] == installer["size"], "No unique matching installer")
    file_id = matches[0]["docid"]
    check(api("eacp/v1/perm1/check", {"docid": file_id, "perm": "download"})["result"] == 0,
          "Download not allowed")
    result = api("open-doc/v1/file-download", {"doc": [{"id": file_id}], "name": installer["name"]})
    check(result["progress"] == 100 and len(result["items"]) == 1, "Download not ready")
    return result["items"][0]["url"]


def verified_link(share, installer):
    url = ticket(share, installer)
    check(expiry(url, installer["name"]) > time.time() + 3600, "Short-lived link")
    # Use a new client without the anonymous session, just like a visitor.
    with build_opener(NoRedirect).open(url, timeout=60) as response:
        check(response.status == 200 and response.headers.get_filename() == installer["name"]
              and response.headers.get_content_disposition() == "attachment"
              and int(response.headers["Content-Length"]) == installer["size"], "Wrong response")
        digest = hashlib.sha256()
        total = 0
        while block := response.read(1024**2):
            total += len(block)
            check(total <= installer["size"], "Oversized file")
            digest.update(block)
        check(total == installer["size"] and digest.hexdigest() == installer["sha256"], "Digest mismatch")
    return {**installer, "url": url}


def write_site(site, share, info):
    check(expiry(info["url"], info["name"]) > time.time() + 300, "Link expired")
    source = f'data-launcher-download href="{share}" target="_blank"'
    direct = f'data-launcher-download="{share}" href="{html.escape(info["url"], quote=True)}"'
    for file, count in PAGES.items():
        path = site / file
        page = path.read_text(encoding="utf-8")
        check(page.count(source) == page.count("data-launcher-download") == count, "Check " + file)
        path.write_text(page.replace(source, direct), encoding="utf-8")
    (site / MANIFEST).write_text(json.dumps(info, indent=2) + "\n", encoding="utf-8")


def main(site):
    check(site.is_dir() and not (site / ".git").exists() and not (site / ".github").exists(),
          "Use the separate Pages output directory")
    share = SHARE.search((site / "launcher.html").read_text(encoding="utf-8")).group()
    current = None
    scheduled = os.getenv("GITHUB_EVENT_NAME") == "schedule"
    pushing = os.getenv("GITHUB_EVENT_NAME") == "push" and os.getenv("GITHUB_REF") == "refs/heads/main"
    if scheduled:
        try:
            current = read_json(build_opener(NoRedirect), SITE + MANIFEST)
        except Exception:
            pass
    for attempt in range(3):
        try:
            installer = latest()
            if scheduled and isinstance(current, dict) and all(current.get(k) == v for k, v in installer.items()):
                try:
                    if expiry(current["url"], installer["name"]) > time.time() + 12 * 3600:
                        print("Verified link still current. Skipping deployment.")
                        return
                except (KeyError, ValueError, TypeError):
                    current = None
            info = verified_link(share, installer)
            break
        except Exception as exc:
            # Upstream error bodies and exception messages can contain private data.
            reason = type(exc).__name__
            if isinstance(exc, HTTPError):
                reason += f" {exc.code}"
            print(f"Download check {attempt + 1} failed ({reason}).", flush=True)
            if attempt == 2:
                if not pushing:
                    raise SystemExit("Could not verify the latest SDU installer. Keeping the previous deployment.")
                # An outage at SDU must not block unrelated edits to the website.
                print("::warning::SDU unavailable. Keeping the public folder links until the next check.")
                info = None
                break
            time.sleep(5 * (attempt + 1))
    if info:
        write_site(site, share, info)
        print("Verified", info["name"], info["size"], info["sha256"])
    if output := os.getenv("GITHUB_OUTPUT"):
        with open(output, "a", encoding="utf-8") as stream:
            print("deploy=true", file=stream)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
