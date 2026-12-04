/** Firebase web app settings for push notifications. These are public (they ship in the browser), not secrets. */
export interface FirebaseWebConfig { apiKey: string; authDomain: string; projectId: string; messagingSenderId: string; appId: string; vapidKey: string; }
