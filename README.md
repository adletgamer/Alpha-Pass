<p align="center">
  <img src="apps/web/public/brand/alpha-pass-symbol.svg" width="96" alt="Alpha Pass">
</p>

# Alpha Pass

**Cada lote lleva sus pruebas. La cooperativa cobra por etapas.**

Alpha Pass reúne el origen y las pruebas de cada lote de café. El comprador reserva el pago y un verificador confirma la recolección, el embarque y la entrega antes de liberar cada parte a la cooperativa.

> *Proof for every lot. Payments by stage.* Alpha Pass brings a coffee lot’s origin and evidence together. The buyer reserves the payment; a verifier confirms collection, shipment and delivery before each part is released to the cooperative.

Alpha Pass organiza evidencia para apoyar la debida diligencia del comprador. No crea ni presenta la declaración oficial EUDR, no es una autoridad de certificación y no garantiza cumplimiento.

## Por qué ahora

La exportación de café desde Latinoamérica hacia Europa enfrenta una doble presión financiera y normativa:

* **Asfixia de capital de trabajo en origen:** Las cooperativas deben financiar la compra de café pergamino a sus socios meses antes de recibir el pago final del importador, el cual suele liberarse recién contra entrega en puerto de destino.
* **Entrada en vigor del Reglamento EUDR:** El [Reglamento Europeo sobre Productos Libres de Deforestación (EUDR)](https://environment.ec.europa.eu/topics/forests/deforestation/eu-deforestation-regulation-eudr_en) obliga a los operadores europeos a demostrar que los lotes importados no provienen de tierras deforestadas después del 31 de diciembre de 2020, exigiendo geolocalización precisa (polígonos/coordenadas) de cada parcela:
  * **30 de diciembre de 2026:** Fecha límite de aplicación para operadores y comerciantes grandes y medianos.
  * **30 de junio de 2027:** Fecha límite de aplicación para micro y pequeñas empresas.

Hoy, esa información viaja en hojas de cálculo desconectadas y archivos PDF sin integridad criptográfica. **Alpha Pass** convierte cada prueba de origen y logística en un pasaporte digital verificable que desbloquea liquidez por etapas.

## Propuesta de Valor por Actor

| Actor | Modelo Tradicional (Hoy) | Modelo con Alpha Pass |
| :--- | :--- | :--- |
| **Cooperativa Cafetalera** | Financia toda la operación y cobra semanas o meses después de que llega el contenedor. | Recibe liquidez escalonada: **30% en acopio**, **50% en embarque** y **20% en entrega** en puerto. |
| **Importador / Tostador** | Recibe documentos fragmentados en múltiples formatos difíciles de auditar para EUDR. | Fondea un escrow seguro y consulta el pasaporte público del lote anclado en Stellar antes de cada liberación. |
| **Productores Socios** | Los premios por calidad o sostenibilidad se liquidan de forma opaca y tardía. | Reciben su premio proporcional por número de sacos mediante `PremiumSplitter` en USDC o EURC. |
| **Verificador / Auditor** | Emite reportes estáticos sin vinculación directa con la liberación financiera. | Firma atestaciones criptográficas secuenciales on-chain que habilitan cada desembolso. |

---

La regla está en el código: cada hito se libera solo si `LotPassport` tiene la atestación firmada de un verificador autorizado y el hito anterior ya se liberó.

## Probado en Stellar Testnet

- `LotPassport`, desplegado: [`CDNM2H5X…CZ7BO`](https://stellar.expert/explorer/testnet/contract/CDNM2H5XU3IR5YVE6TJJE36RPFIKWVQ2WEPNRSLAMW2JPAURETVCZ7BO).
- Recorrido de punta a punta: 20 de 20 pasos. Whisp (FAO) evaluó las parcelas reales, la cooperativa firmó `create_lot` y el importador fondeó un escrow de Trustless Work con 150 USDC.
- La liberación sin atestación y la liberación con el escrow de otro lote respondieron **409**: el dinero no se movió.
- Tres atestaciones y tres liberaciones: la cooperativa recibió **149,55 USDC** (0,45 de comisión de protocolo). Escrow del lote de referencia `2026-JAE-014-SOLO01`: [`CAA66ALC…DK62W`](https://stellar.expert/explorer/testnet/contract/CAA66ALCFG7LJO2BBY2KD5L2GVWWO2MZWWRFHG5KDEOUG6LY5A6DK62W).

Detalle y método en [docs/INTEGRACIONES.md](docs/INTEGRACIONES.md#prueba-de-punta-a-punta).

Proyecto para Stellar Codember Perú 2026. Prototipo operativo con wallet en Stellar Testnet. Alpha Pass organiza la evidencia para la diligencia debida del importador. No certifica el cumplimiento EUDR.

## Qué hay en este repo

| Carpeta | Qué contiene |
| --- | --- |
| `contracts/lot-passport` | Contrato Soroban que registra el lote (raíz Merkle del pasaporte) y las atestaciones de cada hito, en orden y solo por verificadores autorizados |
| `contracts/premium-splitter` | Contrato Soroban que reparte el premio entre productores por sacos, con USDC o EURC |
| `apps/web` | App Next.js con las vistas de cooperativa, importador, verificador y la página pública del lote (QR) |
| `docs/FLUJO.md` | Diagrama de flujo, secuencia entre actores y estados de un hito |
| `docs/INTEGRACIONES.md` | Estado de cada integración del ecosistema (Trustless Work, ACTA, Whisp, Circle) |
| `docs/BRAND.md` | Resumen de marca y enlace al Brand Book |

## Flujo en una línea

Parcelas → verificación satelital (Whisp, FAO) → credencial W3C firmada por Alpha Pass (did:web; ACTA como alternativa) → raíz en `LotPassport` → escrow en USDC o EURC (Trustless Work) → verificador firma hito → `is_attested` → liberación 30/50/20 → premio a productores → retiro SEP-24. Detalle en [docs/FLUJO.md](docs/FLUJO.md).

## Cómo correrlo

```bash
# Contratos
cd contracts && cargo test

# App web (Stellar Testnet)
cd apps/web
cp .env.example .env.local
npm install
npm run dev        # http://localhost:3000
npm test           # reglas de liberación, montos y Merkle
```

Para validar el flujo en Stellar Testnet, completa las variables de `.env.local`, elige tu rol en `/testnet` y conecta tu wallet. La landing muestra vistas de solo lectura y el pasaporte público consulta los datos anclados en Stellar.

## Stack

Stellar Testnet · Soroban (Rust, soroban-sdk 29) · Trustless Work · W3C VC 2.0 (did:web, eddsa-jcs-2022) · ACTA · Circle USDC y EURC · Whisp (FAO) · Stellar Wallets Kit · Anchor Platform (SEP-24) · Next.js 16 · TypeScript · Vitest.

## Sin XLM y con retiro a moneda local

Para que cooperativas rurales y verificadores en campo operen sin conocimientos de criptoactivos ni necesidad de adquirir tokens nativos para gas, Alpha Pass implementa tres mecanismos nativos de Stellar:

* **Cuentas patrocinadas sin XLM (`CAP-33`) o wallet embebida de Pollar:** En el flujo guiado, la plataforma crea la cuenta Stellar del usuario con **0 XLM** de balance, patrocina la reserva base y abre automáticamente la *trustline* de USDC. El usuario solo firma una vez.
* **Transacciones patrocinadas (`CAP-15` Fee-Bump):** Cada invocación a `LotPassport` o transferencia de USDC firmada por la cooperativa o el verificador es envuelta en una transacción *fee-bump* pagada por el patrocinador del sistema (`src/lib/server/sponsor.ts`), restringida estrictamente a una lista blanca de operaciones autorizadas.
* **Retiro a moneda local (`SEP-10` + `SEP-24`):** La cooperativa se autentica mediante `SEP-10` (JWT) contra el anchor y ejecuta el flujo interactivo `SEP-24` enviando sus USDC con el memo asignado para recibir moneda fiduciaria local. Validado contra `testanchor.stellar.org`.

---

## Lo que todavía no está

- Revocación de credenciales (Bitstring Status List) y rotación de la clave del did:web.
- Despliegue de `PremiumSplitter` en Testnet y cliente TypeScript generado. `LotPassport` ya está desplegado en Testnet (ID en `.env.example`).
- Trustless Work no acepta fee-bump en su API de envío; para el escrow del importador, Alpha Pass cubre la comisión enviando el XLM justo antes de firmar.
- Retiro SEP-24 completo con liquidación: el anchor(Versotek) de prueba acepta hasta 10 USDC y pide completar su formulario a mano.

## Decisión de esta fase: sin escrow propio

En esta fase Alpha Pass usa el escrow de Trustless Work y **no construye uno propio**. El valor del producto está en la evidencia por lote y en la atestación, no en custodiar fondos. Un escrow propio exigiría auditoría, mantenimiento y posible revisión legal, y un error de autorización o de estados podría significar pérdida real de fondos.

El esfuerzo se concentra en dos piezas: `LotPassport` y el gate.

### LotPassport: la pieza crítica

`LotPassport` es la fuente de verdad de la que depende cada liberación. Si responde "atestado" por error, se aprueba un pago indebido. Antes de mainnet debe estar revisado y probado en estos puntos:

- Cada función de atestar y revocar exige la firma del rol correcto.
- No se puede reinicializar ni cambiar al administrador después del despliegue.
- `is_attested` devuelve `false` para una atestación revocada o inexistente.
- Los hitos solo se atestan en orden.
- Está definido quién puede actualizar el contrato y cómo se limita ese poder.
- La vigencia (TTL) de los datos se renueva, para que un lote no aparezca como no atestado por expiración.
- Emite un evento por cada atestación y revocación.
- Las pruebas cubren los rechazos (sin permiso, lote inexistente, revocado, hito fuera de orden), no solo el caso feliz.
- La interfaz de `is_attested` se mantiene estable.

### Gate: definición mínima

El gate es un contrato pequeño que **no custodia fondos**. Su única función es decidir cuándo se aprueba un hito:

1. Recibe el lote y el escrow.
2. Consulta `LotPassport.is_attested`. Si devuelve `false`, la transacción falla.
3. Si devuelve `true`, aprueba el hito en el escrow de Trustless Work y emite un evento.
4. Tiene pausa de emergencia (pausar es fácil; reanudar requiere varias firmas).

**Estado: por validar.** Depende de que Trustless Work acepte la dirección de un contrato como aprobador de hitos y de si se puede cambiar el aprobador en escrows ya creados. Se confirma con un spike en Testnet antes de diseñar más.

### Límite conocido del MVP

Trustless Work no puede llamar a `LotPassport` desde su contrato. En el MVP, la cuenta de Alpha Pass es la aprobadora de hitos del escrow y solo aprueba si `is_attested` devuelve `true`. La verificación es pública y auditable en la cadena, pero la aprobación depende de esa cuenta de servicio. El gate la reemplaza por una regla en código si Trustless Work lo permite.

### Registro de auditoría (por implementar)

La cadena es la fuente de verdad. Alpha Pass guarda además una copia propia, porque los nodos no conservan los eventos para siempre y los intentos rechazados no dejan rastro en la cadena.

Se registra por lote:

- Eventos de `LotPassport` (atestación y revocación) con el hash de la transacción.
- Cada aprobación de hito: escrow, hito, hash de la transacción y el resultado de `is_attested` leído justo antes, con el ledger consultado.
- Intentos rechazados (por ejemplo, liberación sin atestación o con el escrow de otro lote), con fecha y motivo.
- ID y versión de los contratos vigentes en cada momento.
- Cambios posteriores, como revocaciones.

No se guardan en la cadena datos personales ni comerciales sensibles, solo identificadores y raíces Merkle. Si la base y la cadena difieren, manda la cadena. Con el gate, este registro pasa a ser una copia de lo que la cadena ya prueba.


## Decisión de esta fase: sin escrow propio

Alpha Pass usa el escrow de Trustless Work y no construye uno propio. El valor del producto está en la evidencia por lote y en la atestación, no en custodiar fondos. Un escrow propio exigiría auditoría, mantenimiento y posible revisión legal, y un error podría significar pérdida real de fondos. El esfuerzo se concentra en `LotPassport`, la pieza crítica, y en un contrato "gate".

**Límite conocido del MVP.** Trustless Work no puede llamar a `LotPassport` desde su contrato. Hoy la cuenta aprobadora de Alpha Pass firma la aprobación y la liberación en el servidor, solo si `is_attested` devuelve `true`. La verificación es pública y auditable en la cadena, pero la aprobación depende de esa cuenta de servicio.

**Siguiente paso: gate.** Contrato que no custodia fondos: consulta `is_attested`, aprueba el hito si es `true` y tiene pausa de emergencia. Por validar en Testnet: que Trustless Work acepte un contrato como aprobador y que permita cambiarlo en escrows ya creados.

**Antes de mainnet.** Revisar `LotPassport`, poner multifirma en las cuentas aprobadora y administradora, y quitar la autorización automática de verificadores de `/testnet`. Cuentas, riesgos y registro de auditoría: [docs/INTEGRACIONES.md](docs/INTEGRACIONES.md#cuentas-de-servicio).

### Cuándo reconsiderar un escrow propio

Solo si ocurre alguno de estos casos:

- Se necesitan varios hitos con reglas distintas, disputas o comisiones que Trustless Work no soporta.
- Trustless Work no acepta un contrato como aprobador y esa dependencia se vuelve inaceptable.
- El volumen justifica el costo de auditoría y mantenimiento.

Si se da ese paso, `LotPassport` y el registro de auditoría se reutilizan.

## Equipo — `Unknown_0x`

Proyecto construido para **Stellar Codember Perú 2026**:

| Integrante | GitHub / Handle | Rol | Contribuciones Clave |
| :--- | :--- | :--- | :--- |
| **Alejandra Cecilia Catacora Vasquez** | `@adletgamer` | **Team Leader Technical** | Arquitectura general del sistema, desarrollo de contratos Soroban (`LotPassport`, `PremiumSplitter`), patrocinio CAP-15/CAP-33 e integraciones on-chain. |
| **Katya Elizabeth Mango** | `@dammasgo` | **Product, UX/UI & Frontend** | Diseño de producto ReFi/AgTech, experiencia de usuario multi-rol, implementación de interfaz web y estructura del pasaporte público. |
| **Julio Israel Gonia Castilla** | `@julito0002` | **Full-Stack & Integraciones** | Integración de servicios externos (FAO Whisp, Trustless Work, Pollar, SEP-24), endpoints de servidor y validación de pruebas end-to-end. |

---

## Licencia

MIT
