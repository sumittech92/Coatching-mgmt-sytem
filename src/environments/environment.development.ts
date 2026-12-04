import type { FirebaseWebConfig } from './firebase-config';

export const environment = {
  production: false,
  apiUrl: 'http://localhost:4000/api/v1',
  // Shown on the sign-in page for "Call support". Placeholder: replace with the real support mobile number.
  supportPhone: '6392909743',
  // Browser push notifications (Firebase Cloud Messaging, free). Leave apiKey or vapidKey empty to turn push off.
  // Firebase console → Project settings → General → Your apps → Web app config; VAPID key: Cloud Messaging → Web Push certificates.
  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    messagingSenderId: '',
    appId: '',
    vapidKey: ''
  } as FirebaseWebConfig | null
};
