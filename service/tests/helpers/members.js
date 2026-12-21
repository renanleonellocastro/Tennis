// Signing up through the real pages, as a person would: ask for the link, open it, confirm and accept the terms.
import { WebClient } from './web_client.js';

export async function signIn(app, email) {
  const client = new WebClient(app.baseUrl);
  await client.get('/login');
  await client.post('/login', { email });
  await client.get(app.mailer.lastLinkPath());
  await client.post('/login/verify', { token: app.mailer.lastToken() });
  return client;
}

export async function signUp(app, email, { name = 'Ana', health = true } = {}) {
  const client = await signIn(app, email);
  await client.get('/welcome');
  await client.post('/welcome', { name, terms: 'yes', ...(health ? { health: 'yes' } : {}) });
  return client;
}

/** Uploads fixture files through the upload page. */
export async function uploadFiles(client, files, fields = {}) {
  await client.get('/upload');
  return client.upload(files, fields);
}
