// Signs in as the development admin and writes the resulting Grafana session as
// Playwright storage state, so the preview opens on an authenticated screen.
import { writeFile } from 'node:fs/promises';

const stateFile = process.env.NITESHIFT_AUTH_STATE_FILE;
if (!stateFile) {
  throw new Error('NITESHIFT_AUTH_STATE_FILE is not set');
}

const baseUrl = `http://localhost:${process.env.PORT ?? '3000'}`;
const user = process.env.GF_SECURITY_ADMIN_USER ?? 'admin';
const password = process.env.GF_SECURITY_ADMIN_PASSWORD ?? 'admin';

// The backend can still be compiling when the supervisor reports the service up.
async function waitForGrafana(attempts = 45) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(`${baseUrl}/api/health`);
      if (response.ok) {
        return;
      }
    } catch {
      // not listening yet
    }
    if (attempt >= attempts) {
      throw new Error(`${baseUrl} did not become healthy`);
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
}

function toPlaywrightCookie(setCookie) {
  const [pair, ...attributes] = setCookie.split(';').map((part) => part.trim());
  const separator = pair.indexOf('=');
  const cookie = {
    name: pair.slice(0, separator),
    value: pair.slice(separator + 1),
    domain: 'localhost',
    path: '/',
    expires: -1,
    httpOnly: false,
    secure: false,
    sameSite: 'Lax',
  };

  for (const attribute of attributes) {
    const [rawName, rawValue = ''] = attribute.split('=');
    switch (rawName.toLowerCase()) {
      case 'path':
        cookie.path = rawValue;
        break;
      case 'expires':
        cookie.expires = Math.floor(Date.parse(rawValue) / 1000);
        break;
      case 'max-age':
        cookie.expires = Math.floor(Date.now() / 1000) + Number(rawValue);
        break;
      case 'httponly':
        cookie.httpOnly = true;
        break;
      case 'secure':
        cookie.secure = true;
        break;
      case 'samesite':
        cookie.sameSite = rawValue.charAt(0).toUpperCase() + rawValue.slice(1).toLowerCase();
        break;
    }
  }

  return cookie;
}

await waitForGrafana();

const response = await fetch(`${baseUrl}/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ user, password }),
});

if (!response.ok) {
  throw new Error(`login failed: HTTP ${response.status} ${await response.text()}`);
}

const cookies = response.headers.getSetCookie().map(toPlaywrightCookie);
if (!cookies.some((cookie) => cookie.name === 'grafana_session')) {
  throw new Error('login succeeded but returned no grafana_session cookie');
}

await writeFile(stateFile, JSON.stringify({ cookies, origins: [] }, null, 2));
console.log(`wrote ${cookies.length} cookies to ${stateFile}`);
