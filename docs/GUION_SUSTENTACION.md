# Guion de la sustentación final — Sprint 3

**Presentan:** Juan Manuel Pérez y Kevin Castillo Pérez. **Duración:** 20 minutos más preguntas. **Diapositivas:** `docs/Presentacion_Sprint3.pptx` (23). **Demo:** `docs/DEMO.md`.

El equipo empezó con tres integrantes. Gabriel Uraza trabajó en los Sprints 1 y 2 y salió del equipo al terminar el Sprint 2, así que el Sprint 3 y la sustentación los hacemos los dos. Lo decimos al principio, una sola vez y sin rodeos, y aparece en las métricas como una desviación con su medida. No hay que justificarlo más.

**Cómo usar este guion:** no se lee en voz alta. Las frases entre comillas son una guía de qué decir; cada uno las dice con sus palabras. Lo importante son las cifras y la idea de cada diapositiva.

## Reparto

| | Juan Manuel | Kevin |
|---|---|---|
| Diapositivas | 1–3, demo (5–8), 15–18, 23 | 4, 9–14, 19–22 |
| Tiempo aproximado | 6 min + demo | 8 min + demo |
| En la demo | Narra y maneja la ventana de la ciudadana | Maneja la ventana del operador |
| Preguntas | Frontend, métricas, documentación | Backend, base de datos, pruebas, despliegue |

Cuando uno habla, el otro pasa las diapositivas. Los cambios de turno van marcados con **→**.

---

## Apertura · Juan Manuel · 0:00–2:15

### 1. Portada (0:00–0:30)

> «Buenos días. Somos Juan Manuel Pérez y Kevin Castillo, y les presentamos Radius Control Tuluá: un sistema para que el ciudadano reporte una emergencia desde el celular y el centro de monitoreo la vea en tiempo real.
> El proyecto empezó con tres integrantes; Gabriel Uraza trabajó con nosotros en los dos primeros sprints. En el Sprint 3 quedamos los dos: Kevin en el backend y la parte geográfica, y yo en el frontend, la integración y la documentación.
> La aplicación está desplegada en Render; el enlace está en la diapositiva.»

### 2. Del problema a la solución (0:30–1:30)

> «Hoy, en Tuluá, reportar una emergencia depende de una llamada: la ubicación se dicta de palabra y la persona no vuelve a saber qué pasó con su reporte.
> Con Radius Control el ciudadano reporta en tres pasos, con GPS y con fotos o audio; la alerta llega al panel del operador en menos de tres segundos, y el ciudadano recibe un radicado y ve el estado de su caso en vivo.»

### 3. Sprint Goal (1:30–2:15)

> «El objetivo del Sprint 3 era integrar, probar y desplegar el MVP en la nube para demostrarlo de punta a punta. Lo medimos con cuatro criterios: que todo estuviera conectado, probado con pruebas automáticas y CI, desplegado en la nube, y con datos de ejemplo para demostrarlo hoy.
> Kevin les cuenta cómo está construido.»

**→ Kevin**

---

## Arquitectura · Kevin · 2:15–3:45

### 4. Arquitectura (2:15–3:45)

> «El ciudadano entra desde el celular y el operador desde el navegador. nginx sirve la interfaz en React y pasa las peticiones al backend, que es Spring Boot con Kotlin, organizado por módulos: autenticación, alertas, incidentes, evidencias, despacho, cuadrantes y tiempo real.
> La base es PostgreSQL con PostGIS. PostGIS es la parte clave: calcula en la base de datos en qué cuadrante cae cada alerta y qué reportes son de la misma cuadra.
> La flecha roja es el WebSocket: así el panel recibe las alertas sin recargar.
> Abajo está cómo llega un cambio a la nube: pull request, pruebas en GitHub Actions, imágenes Docker y Render, que solo despliega si todo pasa.
> Ahora lo vemos funcionando.»

**→ Juan Manuel**

---

## Demo · Juan Manuel narra, Kevin maneja el operador · 3:45–9:45

### 5. Demo de punta a punta

Seguir los 13 pasos de `docs/DEMO.md`. Versión corta de lo que se dice:

| Momento | Quién | Qué decir |
|---|---|---|
| Panel del operador | Kevin | «Esta es la sala de monitoreo en Render, con los casos del día. Este robo agrupa tres reportes de la misma cuadra.» |
| Ingreso de Laura | Juan Manuel | «Laura es una ciudadana registrada con cédula y correo verificado.» |
| Pasos 1, 2 y 3 | Juan Manuel | «Dice qué pasa y qué tan grave es, la ubicación sale del GPS, adjunta una foto, revisa y envía.» |
| Radicado | Juan Manuel | «Recibe su radicado al instante, con el cuadrante y el tiempo estimado de llegada.» |
| La alerta llega | Kevin | «Sin recargar, ya la tenemos aquí, resaltada. Llegó por WebSocket.» |
| Expediente | Kevin | «Vemos quién reporta, dónde, el cuadrante y la foto. La cédula aparece oculta.» |
| Caso agrupado | Kevin | «Tres personas reportaron el mismo robo: un solo caso y cada una conserva su radicado.» |
| Despacho y estados | Kevin | «Despacho la unidad: pasa a En revisión… y ahora a Atendida. Solo avanza; no se puede retroceder.» |
| El ciudadano lo ve | Juan Manuel | «Laura lo ve en vivo y tiene el historial de todos sus reportes.» |
| Cuadrantes (opcional, solo si ya está desplegado) | Kevin | «Y aquí cargaremos los límites oficiales de los cuadrantes cuando la Policía los entregue: se pegan las coordenadas y listo.» |

**Si la nube falla:** decirlo con calma («el plan gratuito de Render duerme el servicio») y pasar a las diapositivas 6, 7 y 8, que muestran el mismo recorrido con pantallazos. Si hay tiempo, plan B con Docker local (ver `docs/DEMO.md`).

### 6–8. Respaldo de la demo

Si la demo salió bien, se pasan en segundos: «Esto es lo que acabamos de ver». Si no, se narra la demo sobre ellas.

> «En resumen: el ciudadano reporta, la central lo recibe al instante y el ciudadano ve cada cambio. Kevin les muestra qué hay detrás.»

**→ Kevin**

---

## Producto y calidad · Kevin · 9:45–14:15

### 9. Menos de 3 segundos (9:45–10:15)

> «El Acta pide que la alerta llegue en menos de tres segundos. Lo medimos: el celular envía la hora y el servidor registra cuánto tardó. En pruebas locales, entre 16 y 91 milisegundos, y 168 hasta ver la confirmación. En la nube se suma la red, pero queda muy por debajo.
> El truco es enviar en dos fases: primero la alerta sola, después las fotos. Una foto pesada nunca retrasa la alerta.»

### 10. Agrupación por cuadra (10:15–10:45)

> «Si varias personas reportan el mismo hecho, del mismo tipo, a menos de 100 metros y en menos de 20 minutos, el sistema los agrupa en un solo caso. El operador no atiende tres veces lo mismo, cada persona conserva su radicado y, cuando se atiende el caso, todas reciben el aviso. Si agrupa mal, el operador separa el reporte.»

### 11. Cuadrantes (10:45–11:15)

> «Cada alerta se asigna al cuadrante que la contiene. Los polígonos oficiales de la Policía eran el riesgo R.03, porque no dependían de nosotros. El plan B fue dibujar cuadrantes aproximados y dejar esta pantalla para cambiar sus coordenadas sin tocar código. El sistema valida que estén dentro de Tuluá y que el contorno no se cruce.»

### 12. Calidad (11:15–12:15)

> «Tenemos 14 pruebas automáticas. La principal recorre el flujo completo, del ciudadano al operador, contra una base PostgreSQL con PostGIS real. Además hicimos una prueba de punta a punta por nginx, de 7 pasos, desde el registro hasta descargar la evidencia.
> Cada pull request pasa por tres etapas: backend, frontend y Docker con una prueba de humo. Si algo falla, Render no despliega.»

### 13. Defectos y deuda técnica (12:15–13:15)

> «Corregimos 16 defectos: 9 al integrar el MVP y 7 en la versión mejorada. Dos los detuvo la CI antes de llegar a main: una regla del .gitignore que escondía código y un error en el registro de ciudadanos.
> La deuda técnica está priorizada. La única alta es limitar cuántas alertas puede enviar un usuario por minuto, para frenar el spam.»

### 14. Flujo de trabajo en Git (13:15–13:45)

> «Trabajamos con una rama por tarea, pull request, CI en verde y merge a main; Render despliega desde main. Fusionamos 8 pull requests; el último trajo la versión mejorada. A la derecha, los commits por cuenta de GitHub.
> Juan Manuel les muestra las métricas.»

**→ Juan Manuel**

---

## Métricas · Juan Manuel · 13:45–17:00

### 15. Velocidad (13:45–14:45)

> «Comprometimos 34, 26 y 76 puntos, y completamos 29, 18 y 76. La velocidad promedio es de 41 puntos por sprint y cumplimos el 90 % de todo lo comprometido.
> El Sprint 2 se quedó corto porque la integración pasó al Sprint 3. El salto del Sprint 3 viene de la versión mejorada, siete historias y 42 puntos, que recuperó lo que pedía el Acta.»

### 16. Burndown (14:45–15:45)

> «Aquí está nuestro principal aprendizaje. La línea real queda plana hasta el último día. No es que no se trabajara: la versión mejorada se hizo en local en noviembre, pero se subió al repositorio el 14 de diciembre, así que el tablero no la mostró.
> La lección es integrar en ramas cortas y subir cada día, aunque el trabajo no esté terminado.»

### 17. Cumplimiento por integrante (15:45–16:30)

> «Kevin completó 73 de 78 puntos, el 94 %; yo, 42 de 47, el 89 %; y Gabriel, 8 de 11, el 73 %. Como equipo, 123 de 136. La barra verde muestra cuántas historias tienen evidencia en Git, un PR o commits.»

### 18. Desviaciones (16:30–17:00)

> «Cada desviación tiene su causa y su medida. En el caso de Kevin, la autenticación con JWT pasó del Sprint 1 al 2, y la versión mejorada se subió tarde. En el mío, la integración pasó al Sprint 3 porque el backend cerró al final del Sprint 2. En el de Gabriel, la validación con usuarios quedó abierta cuando salió del equipo, y Kevin y yo asumimos sus tareas de QA.
> Kevin cierra con la planificación y los riesgos.»

**→ Kevin**

---

## Planificación y riesgos · Kevin · 17:00–19:30

### 19. WBS (17:00–17:30)

> «La EDT tiene 6 entregables y 26 actividades: inicio, diseño, backend, frontend, integración y calidad, y despliegue y cierre. Es la línea base contra la que medimos.»

### 20. Red PERT (17:30–18:15)

> «En rojo, la ruta crítica: 14 de las 26 actividades y 60 días. Como la revisión era el día 65, el plan dejaba 5 días de colchón. Ese colchón lo consumió la integración.»

### 21. Plan frente a lo real (18:15–19:00)

> «El backend y el frontend terminaron antes de lo planeado porque trabajamos en paralelo. La integración se retrasó y las pruebas usaron el colchón, pero todo quedó dentro del sprint.
> En alcance: después del Sprint 2 recortamos para asegurar el MVP, y en el Sprint 3 lo recuperamos, salvo las patrullas en el mapa y la línea 123, que dependen de la Policía.»

### 22. Riesgos (19:00–19:30)

> «Los dos riesgos más altos: que Render se duerma en la demo, por eso lo despertamos antes y tenemos video de respaldo; y la integración tardía, que se materializó y ya contamos. De los 21 riesgos del plan original, cerramos 4, mitigamos 11, se materializaron 3 y quedan 3 abiertos.»

**→ Juan Manuel**

---

## Cierre · Juan Manuel · 19:30–20:00

### 23. Cierre

> «Nos llevamos tres lecciones: integrar y subir a diario, confiar en la CI para atrapar lo que se escapa en local y recortar a tiempo para proteger el MVP.
> Los siguientes pasos son cargar los cuadrantes oficiales, limitar las alertas por usuario y guardar las evidencias en un almacenamiento permanente.
> Gracias. Quedamos atentos a sus preguntas: las de backend, pruebas y despliegue las responde Kevin; las de frontend, métricas y documentación, yo.»

---

## Preguntas sobre el equipo

| Pregunta | Respuesta corta |
|---|---|
| ¿Por qué presentan solo dos? | Gabriel trabajó en los Sprints 1 y 2 y salió del equipo al terminar el Sprint 2. Repartimos sus tareas (QA y validación) entre los dos y lo registramos como desviación con su medida. |
| ¿Cómo afectó al proyecto? | Concentró la integración, las pruebas y el despliegue en dos personas; es el riesgo RN-06. Lo mitigamos repartiendo por módulos y documentando para que cualquiera de los dos pueda responder. |
| La cuenta de Gabriel tiene 13 commits y él completó 8 puntos, ¿por qué? | Como aclara la hoja Equipo, varios commits de esa cuenta los hizo Kevin desde ese equipo. Por eso el cumplimiento se mide por puntos de historias terminadas y la evidencia por historia, no por número de commits. |
| ¿Quién hizo qué? | Kevin: backend, base de datos, PostGIS, pruebas y la versión mejorada. Juan Manuel: frontend del MVP, integración, CI, despliegue en Render y documentación. La trazabilidad historia–PR está en la hoja Historias de `Metricas_Sprint3.xlsx`. |

Las preguntas técnicas probables (3 segundos, agrupación, cuadrantes, datos personales, reportes falsos, pruebas, escalabilidad) están con su respuesta corta al final de `docs/DEMO.md`.

## Antes de entrar

- [ ] Ensayo completo con cronómetro, con la demo en Render.
- [ ] 30 minutos antes: despertar Render y abrir las dos ventanas (ver `docs/DEMO.md`).
- [ ] La presentación abierta en el equipo que se proyecta, con el modo presentador para ver las notas.
- [ ] Video de respaldo de la demo a mano.
- [ ] Cada uno repasa la parte del otro para poder cubrirla si hace falta.
