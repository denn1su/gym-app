/* Quelle von live.js: hört auf ein einzelnes Dokument in Firestore, damit ein offener Chat nicht ständig nachfragen muss.
   Die REST-Schnittstelle, über die Eisento sonst alles lädt, kann das nicht. Bauen in einem leeren Ordner neben dieser Datei:
     npm i esbuild@0.28.2 @firebase/firestore@4.17.2 @firebase/app@0.16.2 @firebase/component@0.7.5
     echo 'export const RE2JS = {};' > leer.js
     npx esbuild quelle.js --alias:re2js=./leer.js --bundle --minify --format=iife --global-name=EISENLIVE --target=es2020 --platform=browser --legal-comments=none --banner:js="$(head -1 live.js)" --outfile=live.js
   leer.js ersetzt eine große Bibliothek für Suchmuster, die hier nie gebraucht wird. Danach die Nummer hinter live.js? in docs/index.html erhöhen. */
import { initializeApp, deleteApp } from '@firebase/app';
import { Component } from '@firebase/component';
import { initializeFirestore, memoryLocalCache, doc, onSnapshot, connectFirestoreEmulator, setLogLevel, terminate } from '@firebase/firestore';
let nr = 0;
setLogLevel('silent');
// token() liefert die Anmeldung der App, eine eigene Anmeldung bei Firebase gibt es hier nicht. neu(alt): Es gibt einen neuen Stand,
// alt heißt, dass die Verbindung gerade nicht steht. Der Inhalt bleibt hier, die App lädt ihn selbst. Der Rückgabewert beendet die Verbindung.
export function hoeren({ projekt, uid, token, emulator }, pfad, neu, fehler) {
  const app = initializeApp({ projectId: projekt, apiKey: '-' }, 'live' + ++nr), l = new Set();
  // Heartbeats sind Nutzungszahlen für Google und lägen in einer eigenen Datenbank auf dem Gerät. Beides braucht es hier nicht.
  app.container.addOrOverwriteComponent(new Component('heartbeat', () => ({ triggerHeartbeat: async () => {}, getHeartbeatsHeader: async () => '' }), 'PRIVATE'));
  app.container.addComponent(new Component('auth-internal', () => ({
    getUid: () => uid,
    getToken: async () => ({ accessToken: await token() }),
    addAuthTokenListener: f => { l.add(f); setTimeout(() => l.has(f) && f(), 0); },
    removeAuthTokenListener: f => { l.delete(f); }
  }), 'PRIVATE'));
  const fs = initializeFirestore(app, { localCache: memoryLocalCache() });
  if (emulator) { const u = new URL(emulator); connectFirestoreEmulator(fs, u.hostname, +u.port); }
  const zu = onSnapshot(doc(fs, pfad), { includeMetadataChanges: true }, s => neu(s.metadata.fromCache), fehler);
  let aus = false;
  return () => { if (aus) return; aus = true; zu(); terminate(fs).catch(() => {}).then(() => deleteApp(app)).catch(() => {}); };
}
