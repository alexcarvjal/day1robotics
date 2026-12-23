/* Configuración pública de Firebase. Los valores salen de
   Consola de Firebase → Configuración del proyecto → Tus apps → App web.
   No son secretos: quien protege los datos es firestore.rules. Guía: docs/FIREBASE.md */
export const firebaseConfig = {
  apiKey: "AIzaSyAPkG7i71W3_v8gbX6bkxfMBTDhqNJ0UPk",
  authDomain: "day1robotics-278ea.firebaseapp.com",
  projectId: "day1robotics-278ea",
  appId: "1:711752678356:web:44f4a8ee946a1a17463441",
};

// Clave de sitio de reCAPTCHA Enterprise para App Check (contra spam). Vacía = App Check apagado.
export const appCheckKey = "";
