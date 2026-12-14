# Guion de la sustentación — Sprint 3

**Duración:** 20 minutos más preguntas. **Presentación:** `docs/Presentacion_Sprint3.pptx`. **Demo paso a paso:** `docs/DEMO.md`.

**Reparto:** Juan Manuel Pérez (JM) presenta producto, demo, métricas y cierre. Kevin Castillo Pérez (KC) presenta arquitectura, calidad y gestión.

No hay que leer el guion palabra por palabra: son las ideas que debe decir cada uno, en orden. Las cifras en **negrita** son las que el jurado debe escuchar.

## Antes de empezar

- 30 minutos antes: abrir `https://radius-control-api.onrender.com/actuator/health` hasta que diga `UP`, y después la web.
- Dos ventanas listas: la normal (A, JM, con `ana@demo.co`) y la de incógnito (B, KC, con `luis@demo.co`).
- Pestaña de GitHub Actions abierta en la última ejecución en verde.
- Presentación en modo presentador, para ver las notas.

---

## Parte 1 — Producto (JM, 4 min)

### 1. Portada · JM · 0,5 min

> Buenas tardes. Somos Kevin Castillo, que trabajó el backend y la parte geográfica, y Juan Manuel Pérez, que trabajó el frontend, la integración y la documentación. Gabriel Uraza nos acompañó en los dos primeros sprints como líder y responsable de QA.
>
> Vamos a presentar **Radius Control**: un mapa colaborativo donde los ciudadanos de Tuluá reportan incidentes de seguridad y todos los ven al instante.

### 2. Problema y solución · JM · 1 min

> Hoy los reportes de seguridad viven en grupos de chat y redes: no tienen ubicación precisa, el mismo hecho se repite muchas veces y no queda historial para saber qué zonas son de riesgo.
>
> Nuestra solución: el ciudadano hace **un clic en el mapa**, elige la categoría y el aviso **llega a todos los conectados sin recargar**. Y lo que nos diferencia: si dos personas reportan lo mismo, **misma categoría, a menos de 150 metros y dentro de 30 minutos**, el sistema lo agrupa en **un solo incidente** con varios reportes, en vez de muchas alertas repetidas.

### 3. Sprint Goal · JM · 1 min

> El objetivo del Sprint 3 fue **integrar, probar y desplegar el MVP en la nube para demostrarlo de punta a punta**.
>
> En el Sprint 1 definimos el MVP y la base técnica; en el Sprint 2 construimos autenticación, reportes con duplicados y tiempo real. En este sprint lo unimos todo. Los seis criterios de aceptación del producto están cumplidos, incluido el despliegue en la nube, que es lo que vamos a mostrar ahora.
>
> Le paso a Kevin para que explique cómo está construido.

### 4. Arquitectura · KC · 1,5 min

> Es un **monolito modular** desplegado en **tres servicios en Render**: el frontend en React con Leaflet, servido por nginx; el backend en Spring Boot con Kotlin; y PostgreSQL 16 con PostGIS.
>
> nginx sirve la página y reenvía `/api` y `/ws` al backend, así el navegador habla con un solo origen. El backend está dividido por dominio: autenticación, usuarios, alertas, tiempo real y lo compartido.
>
> Tres decisiones: seguridad **sin estado con JWT** y contraseñas cifradas con **BCrypt**; el mapa **nunca muestra quién reportó**, por la Ley 1581; y el tiempo real va por **WebSocket con STOMP**, con el token en la conexión y reconexión automática. Flyway versiona la base de datos.
>
> Ahora Juan Manuel lo muestra funcionando.

## Parte 2 — Demo en vivo (JM narra, KC maneja la ventana B, 6 min)

### 5. Demo · JM y KC · 6 min

Seguir `docs/DEMO.md`. Resumen de lo que se dice:

1. **(A)** «Esta es la aplicación desplegada en la nube, no en un equipo local.» Mostrar la URL.
2. **(A)** Registro con un email inválido: «el backend valida los datos». Luego un registro válido: «recibe un token JWT».
3. **(A y B)** Ana inicia sesión en A y Luis en B: «dos ciudadanos conectados a la vez».
4. **(A)** Ana reporta un robo con un clic en el mapa.
5. **(B)** Kevin solo señala: «sin recargar, Luis ya lo ve: viaja por WebSocket».
6. **(B)** Kevin reporta el mismo robo a pocos metros: «se sumó a un reporte existente».
7. **(A y B)** Abrir el marcador: «**2 reportes, un solo incidente**: no saturamos a las autoridades con alertas repetidas».
8. **(B)** Kevin intenta reportarlo otra vez: «un mismo ciudadano no puede inflar el conteo».
9. **(A)** Recargar: «los datos persisten en PostgreSQL».

> El flujo completo funciona en un entorno real: registro, reporte geolocalizado, difusión en tiempo real y agrupación de duplicados.

**Si algo falla:** si tarda, es el arranque en frío del plan gratuito; esperar sin ponerse nervioso. Si Render se cae, decirlo con calma y usar el video de respaldo.

## Parte 3 — Calidad (KC, 2,5 min)

### 6. Pruebas y CI · KC · 1 min

> Cada cambio está protegido por **29 pruebas automáticas**: 16 unitarias y 13 de integración. Las de integración levantan la aplicación completa contra PostgreSQL con PostGIS real, con Testcontainers.
>
> La integración continua tiene **tres etapas** en cada pull request: compila y prueba el backend, verifica y compila el frontend, y construye las imágenes Docker con una prueba de humo de todo el sistema. Y Render **solo despliega si todo pasa**.

Mostrar la pestaña de GitHub Actions en verde.

### 7. Defectos y deuda técnica · KC · 1 min

> Encontramos y corregimos **9 defectos**. Ocho aparecieron al conectar el frontend con el backend real y escribir las pruebas: rutas distintas, endpoints públicos que no debían serlo, validaciones que no se aplicaban.
>
> El noveno apareció **hoy al desplegar**: el backend rechazaba al frontend por CORS. En local no se veía porque todo sale del mismo origen. Lo corregimos con una prueba que lo cubre, en el PR #5.
>
> La deuda técnica está registrada y priorizada: 1 alta, 4 medias y 5 bajas. La más urgente es limitar los reportes por usuario por minuto, contra el spam.

### 8. Git y trazabilidad · KC · 0,5 min

> Todo entró por **rama, pull request y CI**, con commits en formato «módulo: descripción». Cada historia del backlog enlaza su PR o commit: el **85 %** tiene evidencia en Git.
>
> Una aclaración sobre la gráfica: la mayoría de los commits de la cuenta de Gabriel los hice yo, porque esa cuenta quedó vinculada en mi computador.
>
> Le paso a Juan Manuel para las métricas.

## Parte 4 — Métricas ágiles (JM, 3,5 min)

### 9. Velocidad · JM · 1 min

> Comprometimos y completamos: **34 y 29** en el Sprint 1, **26 y 18** en el Sprint 2, y **34 de 34** en el Sprint 3. La velocidad promedio es de **27 puntos** por sprint.
>
> La caída del Sprint 2 se explica porque la integración y la validación con usuarios no se cerraron; las pasamos al Sprint 3, donde cumplimos el **100 %**.

### 10. Burndown · JM · 1 min

> El burndown del Sprint 3 queda **plano casi todo el sprint y cae al final**. Es honesto: trabajamos en ramas y las historias se cerraron al fusionar los PR el 14 de diciembre.
>
> Ese fue nuestro cuello de botella: integrar todo de una vez. La acción para el siguiente sprint es **PR pequeños por historia**, para que el avance se vea día a día.

### 11. Cumplimiento individual · JM · 1 min

> En los tres sprints el equipo completó **81 de 94 puntos, un 86 %**. Kevin cumplió el 86 %, yo el 89 % y Gabriel el 73 % en sus dos sprints. La columna de evidencia es el porcentaje de historias de cada uno con PR o commit enlazado.

### 12. Desviaciones · JM · 0,5 min

> Hubo tres desviaciones, todas antes del Sprint 3. Kevin quedó 5 puntos abajo en el Sprint 1 porque la autenticación con Spring Security tomó más de lo estimado; pasó al Sprint 2 y se cerró el 22 de octubre. Yo quedé 5 abajo en el Sprint 2 porque el frontend estaba listo con datos simulados pero el backend cerró al final; la integración se hizo al inicio del Sprint 3. Gabriel quedó 3 abajo porque salió del equipo; Kevin y yo asumimos QA.
>
> En el Sprint 3 nadie tuvo desviación. Le paso a Kevin para la gestión.

## Parte 5 — Gestión (KC, 3,5 min)

### 13. WBS · KC · 1 min

> Rehicimos la WBS con las correcciones del profesor: ahora sigue el **calendario real de los tres sprints**, **65 días hábiles** del 14 de septiembre al 14 de diciembre. Tiene **seis entregables** —inicio, diseño, backend, frontend, integración y calidad, despliegue y cierre— y **26 actividades**. En rojo, los entregables por donde pasa la ruta crítica.

### 14. Red PERT y ruta crítica · KC · 1 min

> En la red se ve que **backend y frontend avanzan en paralelo** hasta la integración. La ruta crítica tiene **14 de las 26 actividades y dura 60 días**, así que teníamos un **colchón de 5 días** hasta el 14 de diciembre.
>
> Pasa por el backend —autenticación, alertas y duplicados, tiempo real— porque es la cadena más larga. El frontend tenía uno o dos días de holgura.

### 15. Plan frente a real · KC · 1 min

> La construcción se **adelantó**: el frontend terminó el 19 de octubre frente al 27 planeado, y el backend el 22 frente al 29. Pero la integración se **retrasó** al Sprint 3, y corregir los defectos consumió los 5 días de colchón. Además el equipo pasó de tres a dos personas.
>
> Cambios de alcance: **redujimos** los cuadrantes policiales, la evidencia multimedia y el panel del operador; **ajustamos** las pruebas de carga por 29 pruebas automatizadas; y **ampliamos** con la detección de duplicados, la integración continua y el despliegue en Render.

### 16. Riesgos · KC · 0,5 min

> De los **21 riesgos** del plan, **9 están cerrados**, 6 mitigados, 3 ocurrieron y los controlamos —el colchón consumido, los defectos y la salida de Gabriel— y 3 siguen abiertos.
>
> De los riesgos nuevos, los dos altos son una caída de Render en la demo, que mitigamos calentando el servicio y con un video de respaldo, y el conocimiento concentrado, que mitigamos repartiendo la sustentación. El acceso al repositorio ya está cerrado: lo transferimos y conectamos Render.
>
> Juan Manuel cierra.

## Parte 6 — Cierre (JM, 0,5 min)

### 17. Lecciones y siguientes pasos · JM · 0,5 min

> Aprendimos tres cosas: **integrar temprano**, porque la integración tardía nos consumió la holgura; que **las pruebas y el despliegue encontraron 9 defectos antes de la demo**; y que **desplegar desde la CI evita sorpresas**.
>
> Lo que sigue: un **rol de operador** para que las autoridades atiendan y cierren incidentes, el límite de reportes contra el spam y consultas espaciales con PostGIS para cuadrantes policiales.
>
> En resumen: el flujo completo funciona en un entorno real. Muchas gracias. ¿Preguntas?

---

## Preguntas: quién responde

| Tema | Responde |
|---|---|
| Backend, base de datos, seguridad, duplicados, pruebas, CI, despliegue | Kevin |
| Frontend, mapa, tiempo real en el cliente, métricas, planificación, documentación | Juan Manuel |

Respuestas cortas a las preguntas probables, incluida la de la vista de la policía, en `docs/DEMO.md` («Preguntas probables del jurado»).
