// Gemeinsame Helfer für index.html und setup.html
window.JULE = (() => {
  const CONFIG = { owner: "hwnz6xqxyg-art", repo: "Jule-40", photoDir: "photos" };

  function repoInfo() {
    const m = location.hostname.match(/^([^.]+)\.github\.io$/i);
    if (m) {
      const seg = location.pathname.split("/").filter(Boolean)[0];
      // User-Site (<owner>.github.io) hat kein Repo-Segment im Pfad.
      return { owner: m[1], repo: seg && !seg.includes(".") ? seg : `${m[1]}.github.io`, onPages: true };
    }
    return { owner: CONFIG.owner, repo: CONFIG.repo, onPages: false };
  }

  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64e = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
  const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

  async function deriveKey(pw, salt, iter, usage) {
    const base = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, [usage]);
  }
  async function encryptToken(token, pw, iter = 600000) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(pw, salt, iter, "encrypt");
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(token));
    return { v: 1, iter, salt: b64e(salt), iv: b64e(iv), ct: b64e(ct) };
  }
  async function decryptToken(cfg, pw) {
    const key = await deriveKey(pw, b64d(cfg.salt), cfg.iter, "decrypt");
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64d(cfg.iv) }, key, b64d(cfg.ct));
    return dec.decode(pt);
  }

  async function gh(token, path, opts = {}) {
    const { owner, repo } = repoInfo();
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}${path}`, {
      ...opts,
      headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(opts.headers || {}) }
    });
    return res;
  }

  // Legt eine Datei an oder ersetzt sie. content = Base64. Wiederholt bei 409 (gleichzeitige Commits).
  async function putFile(token, filePath, content, message) {
    for (let attempt = 0; ; attempt++) {
      let sha;
      const cur = await gh(token, `/contents/${filePath}`);
      if (cur.ok) sha = (await cur.json()).sha;
      else if (cur.status !== 404) throw new Error(await errText(cur));
      const res = await gh(token, `/contents/${filePath}`, { method: "PUT", body: JSON.stringify({ message, content, ...(sha ? { sha } : {}) }) });
      if (res.ok) return res.json();
      if ((res.status === 409 || res.status === 422 && sha) && attempt < 3) { await new Promise(r => setTimeout(r, 1200 * (attempt + 1))); continue; }
      throw new Error(await errText(res));
    }
  }
  async function errText(res) {
    let msg = "";
    try { msg = (await res.json()).message || ""; } catch { /* Body war kein JSON */ }
    if (res.status === 401) return "GitHub lehnt den Token ab (ungültig oder abgelaufen).";
    if (res.status === 403) return `GitHub verweigert den Zugriff (403). ${msg}`;
    return `GitHub-Fehler ${res.status}. ${msg}`;
  }

  return { CONFIG, repoInfo, encryptToken, decryptToken, gh, putFile, b64e };
})();
