# Conectar el formulario a Firebase

El sitio ya está listo. Falta crear el proyecto con una cuenta de Google y pegar cuatro valores.

## 1. Crear el proyecto
1. Entra a https://console.firebase.google.com y crea un proyecto, por ejemplo `day1robotics`.
2. Google Analytics es opcional; el formulario no lo necesita.

## 2. Crear la base de datos
1. Abre **Firestore Database** y elige **Crear base de datos**.
2. Déjala con el nombre `(default)`, elige una ubicación (no se puede cambiar después) y empieza en **modo de producción**.
3. En la pestaña **Reglas**, borra lo que haya, pega el contenido de `firestore.rules` y publica.

Con esas reglas el sitio solo puede crear mensajes. Nadie puede leerlos, cambiarlos ni borrarlos desde internet.

## 3. Registrar el sitio
1. En **Configuración del proyecto → General → Tus apps**, agrega una app web. No actives Hosting.
2. Copia `apiKey`, `authDomain`, `projectId` y `appId` en `assets/js/firebase-config.js`.

Esos valores son públicos por diseño y pueden estar en GitHub. Nunca subas una *clave de cuenta de servicio* (un archivo `.json` con `private_key`).

## 4. Probar
Publica, envía un mensaje desde el sitio y búscalo en **Firestore Database → Datos → mensajes**.

## 5. Proteger contra spam (recomendado)
1. Crea una clave de sitio web de reCAPTCHA Enterprise para el dominio `alexcarvjal.github.io`.
2. En Firebase, abre **App Check**, registra la app web con esa clave.
3. Pega la clave en `appCheckKey`, dentro de `assets/js/firebase-config.js`, y publica.
4. Cuando App Check muestre solicitudes verificadas, activa **Aplicar** para Firestore. Si lo activas antes, el formulario deja de funcionar.

## 6. Recibir un correo por cada mensaje (opcional)
Firestore guarda los mensajes, pero no avisa. Para recibir correos hace falta una función o la extensión *Trigger Email*, y ambas piden el plan Blaze (pago por uso, con tarjeta).

## Límites
Los límites de cada campo están en `firestore.rules` y se repiten como `maxlength` en `index.html`. Si cambias uno, cambia el otro.
