import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const noCacheExtensions = /\.(html|css|js|mjs)$/i;
const staticAssetOptions = {
  setHeaders(res, filePath) {
    if (noCacheExtensions.test(filePath)) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
  },
};

app.use(
  '/vendor/flaticon',
  express.static(
    path.join(__dirname, 'node_modules/@flaticon/flaticon-uicons/css'),
    {
      ...staticAssetOptions,
      maxAge: '7d',
    }
  )
);
app.use(express.static(path.join(__dirname, 'public'), staticAssetOptions));
app.use(express.static(__dirname, { index: 'index.html', ...staticAssetOptions }));

app.get('/api/locate', async (req, res) => {
  try {
    const rawForwarded = req.headers['x-forwarded-for'];
    const clientIp = (
      Array.isArray(rawForwarded) ? rawForwarded[0] : (rawForwarded || '')
    )
      .split(',')[0]
      .trim()
      .replace(/^::ffff:/, '');

    const isPrivateOrLocal =
      !clientIp ||
      clientIp === '127.0.0.1' ||
      clientIp === '::1' ||
      clientIp.startsWith('10.') ||
      clientIp.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(clientIp);

    const lookupUrl = isPrivateOrLocal
      ? 'https://get.geojs.io/v1/ip/geo.json'
      : `https://get.geojs.io/v1/ip/geo/${encodeURIComponent(clientIp)}.json`;

    const response = await fetch(lookupUrl, {
      signal: AbortSignal.timeout(4000),
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      return res.status(502).json({ error: 'Location lookup failed' });
    }

    const data = await response.json();
    const latitude = Number(data?.latitude);
    const longitude = Number(data?.longitude);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return res.status(502).json({ error: 'Invalid location coordinates' });
    }

    return res.json({
      latitude,
      longitude,
      city: data.city || '',
      country: data.country || '',
    });
  } catch (err) {
    console.error('Locate API error:', err);
    return res.status(502).json({ error: 'Location service unavailable' });
  }
});

app.use((req, res) => {
  if (
    req.path.startsWith('/assets/') ||
    req.path.startsWith('/vendor/') ||
    req.path.startsWith('/api/') ||
    /\.[a-z0-9]{1,8}$/i.test(req.path)
  ) {
    return res.status(404).type('text/plain').send('Not Found');
  }
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  return res.sendFile(path.join(__dirname, 'index.html'));
});

app.use((err, _req, res, _next) => {
  console.error('Server error:', err);
  res.status(500).send('Internal Server Error');
});

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
