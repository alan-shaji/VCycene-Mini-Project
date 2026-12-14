// src/utils/gmailPlugin.js
const GMAIL_SCOPE = 'https://www.googleapis.com/auth/gmail.send';

let tokenClient = null;
let accessToken = null;
let connectedEmail = null;

export function hasGoogleClientId() {
  return Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);
}

export function initGmailAuth(onSuccess, onError) {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  if (!clientId || !window.google?.accounts?.oauth2) return false;

  tokenClient = window.google.accounts.oauth2.initTokenClient({
    client_id: clientId,
    scope: GMAIL_SCOPE,
    callback: async (response) => {
      if (response.error) {
        onError?.(response.error_description || response.error);
        return;
      }
      accessToken = response.access_token;
      try {
        const profileRes = await fetch(
          'https://gmail.googleapis.com/gmail/v1/users/me/profile',
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        if (profileRes.ok) {
          const profile = await profileRes.json();
          connectedEmail = profile.emailAddress || 'Connected';
        }
      } catch {
        connectedEmail = 'Gmail Connected';
      }
      onSuccess?.(connectedEmail);
    },
  });

  return true;
}

export function signInWithGoogle() {
  if (!tokenClient) {
    throw new Error('Google Sign-In is still loading or VITE_GOOGLE_CLIENT_ID is missing.');
  }
  tokenClient.requestAccessToken({ prompt: 'consent' });
}

export function signOutGmail() {
  if (accessToken && window.google?.accounts?.oauth2) {
    window.google.accounts.oauth2.revoke(accessToken);
  }
  accessToken = null;
  connectedEmail = null;
}

export function getGmailSession() {
  return {
    connected: Boolean(accessToken),
    email: connectedEmail,
  };
}

export async function sendDirectGmail({ to, subject, body }) {
  if (!accessToken) {
    throw new Error('Please sign in with Google first.');
  }

  const rawEmail = [
    `To: ${to}`,
    `Subject: ${subject}`,
    'Content-Type: text/plain; charset="UTF-8"',
    '',
    body,
  ].join('\r\n');

  const encodedMessage = btoa(unescape(encodeURIComponent(rawEmail)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const res = await fetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw: encodedMessage }),
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || 'Gmail API failed to send message.');
  }

  return res.json();
}