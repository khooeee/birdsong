/** One-tap over-the-air install page; Safari opens its button in the iOS installer. */
export function buildInstallPage(input: { installUrl: string; title: string; version: string }): string {
  const escape = (value: string): string =>
    value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const { installUrl, title, version } = input;
  const heading = escape(title);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Install ${heading}</title>
<style>
body{font-family:-apple-system,system-ui,sans-serif;margin:0;padding:48px 24px;text-align:center;color:#111}
h1{font-size:24px;margin:0 0 8px}
p{color:#555;margin:8px 0}
a.install{display:inline-block;margin:24px 0;padding:16px 64px;font-size:20px;font-weight:600;color:#fff;background:#007aff;border-radius:14px;text-decoration:none}
ol{display:inline-block;text-align:left;color:#555;line-height:1.8}
small{color:#999}
</style>
</head>
<body>
<h1>Install ${heading}</h1>
<p>Version ${escape(version)}</p>
<a class="install" href="${escape(installUrl)}">Install</a>
<ol>
<li>Open this page in Safari on your iPhone.</li>
<li>Tap Install, then confirm.</li>
<li>If asked, trust the developer in Settings &gt; General &gt; VPN &amp; Device Management.</li>
</ol>
<p><small>This link works while Birdsong is running on your Mac.</small></p>
</body>
</html>
`;
}
