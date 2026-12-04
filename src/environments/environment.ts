import type { FirebaseWebConfig } from './firebase-config';

// Production settings. Point apiUrl at the deployed backend before building for production.
export const environment = {
  production: true,
  apiUrl: 'http://localhost:4000/api/v1',
  // Shown on the sign-in page for "Call support". Fallback only: owners set the live number in Website settings.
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
