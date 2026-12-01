# Auditoría ServiGo - dashboards, cancelación y seed analítico

Fecha: 2026-11-28

## Alcance revisado

- Angular/Ionic: navegación, perfil, servicios, cancelación, evaluaciones y modos cliente/técnico.
- Firebase Functions: matching, cancelación, pagos y reviews.
- Firestore Rules: acceso a users, serviceRequests, reviews, technicianOpportunities y analyticsDemand.
- Scripts de emuladores y seed.

## Hallazgos principales

### 1. Cancelación y penalización

La política ya existía en backend y se mantiene sin alterar:

- Técnico que cancela: 0%.
- Cliente sin visita técnica acordada: 0%.
- Cliente sin fecha/hora válida: 0%.
- Cliente con una hora o menos antes del servicio: 100% del valor de visita técnica.
- Cliente el mismo día, faltando más de una hora: 50% del valor de visita técnica.
- Cliente antes del día del servicio: 0%.

El backend es la autoridad final mediante `calculateCancellationPenalty`.

Mejora aplicada: se agregó la Callable `previewCancellationPenalty`. La app consulta al servidor al abrir el flujo y vuelve a consultar inmediatamente antes de cancelar. Si existe multa, el usuario debe confirmar explícitamente un mensaje con el monto CLP.

### 2. Matching actual

La lógica productiva de Functions exige:

- técnico/perfil activo;
- especialidad compatible;
- misma comuna;
- técnico distinto del cliente.

Score actual:

- base 80 puntos: especialidad compatible + misma comuna;
- +15 si urgencia `urgent`;
- +5 si urgencia `soon`;
- normal queda en 80.

El rating no aumenta ni disminuye el `matchScore`. Se usa para definir elegibilidad/prioridad de push: técnicos nuevos o técnicos con rating >= 4 reciben prioridad.

Riesgo técnico detectado: existe un `MatchingService` en Angular con lógica duplicada. La generación autoritativa real está en Functions. Conviene mantener una sola fuente de verdad para evitar divergencias futuras.

### 3. Dashboards

Se agregó una capa read-only sobre Firestore:

- Cliente: solicitudes, activas, finalizadas, canceladas, pagos, penalizaciones, rating entregado, tendencia y categorías.
- Técnico: trabajos, finalización, rating, cancelaciones propias, monto pagado asociado, categorías, comunas y tendencia.
- Superadmin: resumen plataforma, demanda por especialidad/comuna, mapa territorial y ranking técnico.
- Superadmin / matching: cantidad de oportunidades generadas, `matchScore` promedio y proporción de oportunidades con push prioritario.
- Superadmin puede seleccionar un cliente o técnico con historial y revisar sus KPIs desde la misma consola, sin suplantar identidad ni modificar datos.

El mapa no expone direcciones exactas: las coordenadas se agrupan a 2 decimales (aprox. 1 km) antes de representarlas.

El ranking usa rating ajustado con un prior de 5 evaluaciones para reducir el sesgo de técnicos con muy pocas evaluaciones. Se muestra también rating real, cantidad de evaluaciones y tasa de finalización.

### 4. Seed de emulador

El seed ahora genera:

- 4 clientes;
- 7 técnicos de varias especialidades;
- administrador;
- superadmin;
- catálogo de servicios;
- 108 servicios distribuidos durante aproximadamente 6 meses;
- solicitudes en distintos estados;
- cotizaciones aceptadas/enviadas;
- pagos aprobados;
- cancelaciones de cliente y técnico;
- evaluaciones 1..5 con perfiles de calidad diferenciados;
- oportunidades técnicas;
- analyticsDemand;
- escenarios especiales para probar multa de cancelación.

Credenciales principales:

- cliente@servigo.test / ServiGo123!
- tecnico@servigo.test / ServiGo123!
- admin@servigo.test / ServiGo123!
- superadmin@servigo.test / ServiGo123!

## Buenas prácticas incorporadas

- Cálculo económico autoritativo en Functions, nunca confiado al cliente.
- Revalidación de penalización justo antes de cancelar.
- Confirmación explícita de multa en CLP.
- Dashboards read-only; no escriben métricas sobre documentos operacionales.
- Mapa agregado para privacidad de domicilios.
- Rating ajustado por volumen para ranking.
- Seed determinista e idempotente para escenarios analíticos.
- Datos suficientes para probar filtros por especialidad, técnico, zona y éxito.
- El seed respeta especialidad + misma comuna al crear oportunidades, dejando también demanda publicada sin cobertura para analizar brechas territoriales.
- Los tooltips del mapa escapan texto proveniente de datos antes de insertarlo en HTML.
- El KPI de clientes administrativos se basa en IDs con solicitudes reales, evitando inflarlo por roles combinados.

## Escalabilidad

La versión actual de dashboards lee documentos operacionales y agrega en el cliente. Es apropiada para el Capstone y volúmenes moderados. Si ServiGo crece a miles o decenas de miles de solicitudes, conviene materializar agregados en colecciones analíticas mediante Functions programadas o pipeline ETL, evitando descargar el universo completo al navegador del superadmin.

## Validación realizada en este entorno

- `node --check` del seed: OK.
- Pruebas de humo de la política de cancelación (0% / 50% / 100%): OK.
- Parseo sintáctico TypeScript de todos los archivos modificados: OK.
- No fue posible completar `npm ci` / `ng build` en este contenedor porque el proyecto Angular 22 exige Node >= 22.22.3 y el entorno disponible usa Node 22.16.0; npm además excedió el tiempo de instalación. Esta limitación es del entorno de auditoría, no un error confirmado del código.

En el equipo de desarrollo ejecutar con una versión de Node compatible:

```powershell
npm ci
npm --prefix functions ci
npm run build
npm --prefix functions run build
npm run test:functions
```
