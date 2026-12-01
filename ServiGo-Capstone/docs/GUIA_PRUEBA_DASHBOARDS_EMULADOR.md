# Guía rápida - dashboards y cancelación en emuladores

## 1. Instalar dependencias

Desde la raíz de ServiGo:

```powershell
npm ci
npm --prefix functions ci
```

Usar una versión de Node compatible con las versiones declaradas por Angular en `package-lock.json`.

## 2. Levantar Firebase Emulator Suite

```powershell
npm run emulators
```

Mantener esta consola abierta.

## 3. Poblar datos de prueba

En una segunda consola:

```powershell
npm run seed:emulator
```

El seed rechaza ejecutarse si no detecta los emuladores de Firestore y Authentication.

Credenciales, password común `ServiGo123!`:

- Cliente: `cliente@servigo.test`
- Técnico: `tecnico@servigo.test`
- Administrador: `admin@servigo.test`
- Superadmin: `superadmin@servigo.test`

Además se crean clientes y técnicos adicionales para que existan rankings, zonas, especialidades y evaluaciones variadas.

## 4. Levantar la aplicación web

```powershell
npm run start:emulator
```

Para Android Studio, compilar/sincronizar normalmente:

```powershell
ionic build
npx cap sync android
npx cap open android
```

## 5. Escenarios a validar

### Cliente

Ingresar con `cliente@servigo.test` y revisar:

- Dashboard: servicios totales, activos, finalizados, cancelados, pagos, multas y rating emitido.
- Detalle de servicio: abrir la cancelación del caso `seed-cancel-one-hour`.
- Debe aparecer advertencia explícita de multa por el 100% de la visita técnica y exigir confirmación destructiva antes de cancelar.
- El caso `seed-cancel-next-day` debe indicar sin penalización mientras siga fuera de la ventana de cobro.

### Técnico

Ingresar con `tecnico@servigo.test` y revisar:

- trabajos y activos;
- tasa de finalización;
- rating y cantidad de evaluaciones;
- cancelaciones originadas por el técnico;
- ingresos registrados;
- especialidades y comunas con actividad.

### Superadmin

Ingresar con `superadmin@servigo.test` y abrir Analítica:

- KPIs generales;
- oportunidades de matching, score promedio y push prioritario;
- perspectiva seleccionable de cliente;
- perspectiva seleccionable de técnico;
- mapa Santiago con filtros de especialidad, técnico y tipo de vista;
- ranking de mejor y peor evaluación.

## 6. Datos del mapa

El mapa trabaja con solicitudes reales/seed y agrupa coordenadas a 2 decimales antes de mostrarlas. Esto evita exponer un domicilio exacto en una vista administrativa agregada.

Las solicitudes publicadas del seed respetan la condición productiva actual para generar oportunidades: especialidad compatible + misma comuna. Las zonas sin coincidencia quedan como demanda sin cobertura.

## 7. Validación recomendada antes de desplegar

```powershell
npm run build
npm run build:functions
npm run test:functions
npm run lint
npm run lint:functions
```

Después de validar en emuladores, ejecutar las pruebas Android habituales antes de producción.
