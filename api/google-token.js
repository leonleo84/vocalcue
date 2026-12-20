// Funzione serverless: fa da intermediario tra il browser e Google per
// scambiare un codice di autorizzazione (al primo accesso) o un token di
// aggiornamento (nelle sessioni successive) con un token di accesso valido.
// Il Client Secret resta solo qui, non viene mai esposto al browser.
export default async function handler(req, res) {
  // Permette al sito GitHub Pages di chiamare questa funzione da un altro dominio.
  res.setHeader('Access-Control-Allow-Origin', 'https://leonleo84.github.io');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Metodo non consentito' });
    return;
  }

  const { code, refresh_token, redirect_uri } = req.body || {};
  const clientId = '834831244778-as2onvnd5stqdg1jsf19h5d9vjbd3vfe.apps.googleusercontent.com';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientSecret) {
    res.status(500).json({ error: 'Configurazione server incompleta' });
    return;
  }

  const params = new URLSearchParams();
  params.set('client_id', clientId);
  params.set('client_secret', clientSecret);

  if (code) {
    params.set('code', code);
    params.set('grant_type', 'authorization_code');
    params.set('redirect_uri', redirect_uri || 'postmessage');
  } else if (refresh_token) {
    params.set('refresh_token', refresh_token);
    params.set('grant_type', 'refresh_token');
  } else {
    res.status(400).json({ error: 'Manca "code" o "refresh_token"' });
    return;
  }

  try {
    const googleRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString()
    });
    const data = await googleRes.json();
    if (!googleRes.ok) {
      res.status(googleRes.status).json(data);
      return;
    }
    res.status(200).json(data);
  } catch (e) {
    res.status(502).json({ error: 'Errore di comunicazione con Google' });
  }
}
