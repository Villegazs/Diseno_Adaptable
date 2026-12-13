# Diseno_Adaptable
## Idea general:
La página consiste en un portafolio médico que cuente con todas las caracteristicas necesarias para que los usuarios, encuentren de manera satisfactoria todo lo que necesitan para obtener un servicio de calidad, y el agente médico pueda ofrecer todo de manera clara y segura.
> *PD: Se esta planteando la posibilidad de potenciar la idea en dirección de construir una especio de directorio de portafolios, donde poder filtrar y buscar especialistas de distintos campos junto con su información.*

La página cuenta con las siguientes secciones:
- **Home/Inicio**: la pestaña que se mostrar inicialmente al acceder a la web, con una presentación general y superficial de todos los servicios, y con fácil acceso a cualquiera de las otras secciones.
- **Sobre mi**: pestaña donde se presenta la información del médico, tanto de su trayecto como profesional, como de las relaciones y afiliaciones que tenga.
- **Servicios**: se presentan todos los servicios que ofrece el médico, junto con el acceso a la información completa de los mismos.
- **Contacto**: cuenta con los posibles métodos de contacto que puede establecer el usuario con el médico en cuestión.
- **Testimonios**: opiniones dejadas por ususarios que hayan tomado alguno de los servicios que sirvan como guía de confianza para nuesvos posibles clientes.
- **Preguntas frecuentes**: lugar donde poder resolver preguntas acerca tanto del servicio como del médico, que puedan resultarle útiles a la mayoría de usuarios.

## Diseño celular
Disños en papel: servirán como base para los prototipos en todos los dispositivos, ya que se centra más en la distribución y orden de la información

![wirePapelAdaptable (20240804080833)](https://github.com/user-attachments/assets/94fb2c0f-81ed-4bc4-ad3a-2c10eddd386d)

![wirePapelAdaptable2 (20240804080853)](https://github.com/user-attachments/assets/11c1ceac-2fe3-4293-b95c-02f0c10349d7)

### Diseño en media
presentadas en el siguiente orden:
- Home
- Sobre mi
- Menú desplegable de navegación
- Servicios
- Servicio detallado
- Contacto
- Testimonios
- FAQ

![Android](https://github.com/user-attachments/assets/58b8a4ba-41ec-434a-9fd3-e1f6b07d9b4a)

> Link a figma: https://www.figma.com/design/q22q1LlwHCfvucr0JP3XGX/Wireframe-dise%C3%B1o-adaptable?node-id=0-1&t=IEVbg4ZLgm02eDnn-1

## Diseño para tablets
### Formato vertical:

![TabletVertical](https://github.com/user-attachments/assets/67db2a10-0be4-4599-a992-831818693273)

### Formato horizontal:

![TabletHorizontal](https://github.com/user-attachments/assets/3b40f9c7-33e0-401a-9649-0a2bf2a3b3c3)

## Diseño en alta para Móvil

![Diseno_en_Alta_Movil](https://github.com/user-attachments/assets/42526df0-ade6-4197-a719-0d6ef6dafdd1)


> Mismo link para todos los prototipos: https://www.figma.com/design/q22q1LlwHCfvucr0JP3XGX/Wireframe-dise%C3%B1o-adaptable?node-id=0-1&t=IEVbg4ZLgm02eDnn-1


## Sitio actual (una sola página)

El sitio se unificó en una única página (`index.html`) con navegación por secciones: Sobre mí, Servicios, ¿Cuándo consultar?, Opiniones, Preguntas frecuentes y Contacto.

```
index.html          # Página única
css/styles.css      # Estilos (paleta y tipografía en :root)
js/main.js          # Menú móvil, animaciones, pregunta → WhatsApp
images/             # Fotos, logos y certificados
  aliados/          # Logos de marcas aliadas
```

- Desarrollo: `npm start` (Parcel) · Producción: `npm run build` → `dist/` (Firebase Hosting).
- Para cambiar el número de WhatsApp, actualiza `WHATSAPP_NUMBER` en `js/main.js` y los enlaces `wa.me` de `index.html`.

### Página del test epigenético

`test-epigenetico.html` (estilo editorial) explica el test con dos escenas 3D hechas con Three.js (cargado desde CDN; si no hay WebGL se muestra una foto):

- `js/dispositivo.js`: modelo animado del escáner en 4 pasos (muestra → escaneo → laboratorio → informe).
- `js/epigenetico.js`: hélice de ADN interactiva con las 7 áreas que analiza el test. El contenido de cada área está en la lista `CATS` al inicio del archivo.

`index-bold.html` + `css/styles-bold.css` es una versión alternativa ("bold modern") de la página principal; la versión por defecto es `index.html`.
