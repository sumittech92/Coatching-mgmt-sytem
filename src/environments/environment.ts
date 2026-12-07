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
    apiKey: 'AIzaSyBBx8V7jTjmnmFLcfUVQPJzyMCWu5I5M30',
    authDomain: 'cmsedu-841bf.firebaseapp.com',
    projectId: 'cmsedu-841bf',
    messagingSenderId: '1052783358568',
    appId: '1:1052783358568:web:6beacd06ba968a336781dd',
    vapidKey: 'BBJhM781HDW0VzYwCwGVuss72x9K26lH16wkhiL830td4re8BCNbcwsAaBoEkuuhQL7q5WZh8X4XFgJ5QJ2tpzU'
  } as FirebaseWebConfig | null
};
