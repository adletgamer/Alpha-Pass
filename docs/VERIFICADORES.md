# Verificadores: quiénes son y cómo firman

Un verificador es la persona o empresa que comprueba en el mundo físico que un hito ocurrió: el acopio del café, el embarque o la llegada. Su firma en LotPassport es la única llave que libera cada tramo del pago.

## La regla en el contrato (`contracts/lot-passport/src/lib.rs`)

| Función | Quién la llama | Qué comprueba |
| --- | --- | --- |
| `set_issuer(verificador, hito, true/false)` | El administrador de LotPassport | Autoriza o retira a un verificador para un hito concreto. Emite el evento `IssuerSet`. |
| `attest(verificador, lote, hito, hash_evidencia)` | El verificador, con su propia firma | El lote existe; el verificador está autorizado para ese hito; el hito no estaba atestado; el hito anterior ya lo estaba (acopio → embarque → llegada). Guarda quién firmó, el hash y la fecha, y emite `MilestoneAttested`. |
| `is_attested(lote, hito)` | Cualquiera (lectura) | Devuelve `true` solo si existe la atestación. |

**Del lado del pago,** la cuenta aprobadora de Alpha Pass consulta `is_attested` justo antes de aprobar y liberar el tramo en el escrow de Trustless Work. Si devuelve `false`, responde 409 y el dinero no se mueve.

## Qué guarda y qué no

- **En la cadena:** la dirección del verificador, el hash SHA-256 de la evidencia y la fecha. Nunca el documento.
- **Fuera de la cadena:** la evidencia misma (guía de recepción, conocimiento de embarque, acta de llegada).
- **Lo que prueba el hash:** que la evidencia presentada después es la misma que firmó el verificador. No prueba que esa evidencia sea verdadera: esa responsabilidad es del verificador, y por eso importa quién está autorizado.

## Dónde está su flujo

- **`/demo`, rol Verificador:**
  - "Preparar mi wallet" te registra con `set_issuer` para los tres hitos.
  - Después firmas los pasos "Firmar el hito de…".
  - La evidencia es un hash de demostración: `sha256(lote:hito:evidencia-demo)`.
- **`/verificador` (operación compartida):**
  - El verificador abre su enlace y conecta su wallet.
  - Escribe la referencia de la evidencia, que es obligatoria, y firma.
  - Ve el historial de quién firmó cada hito, con su hash.
- **Pasaporte público `/lote/<id>`:** muestra las atestaciones de cada hito a cualquiera.

## Límites del prototipo

- **Autorización abierta:** en Testnet cualquier wallet se registra sola como verificadora, para que la demo funcione sin pasos manuales. En producción, el administrador autoriza solo a verificadores acreditados, uno por hito y por cooperativa o región.
- **Sin revocación:** el contrato no permite revocar una atestación ya hecha. Se puede retirar al verificador para hitos futuros, pero no deshacer una firma. Hay que añadirlo antes de mainnet.
- **Evidencia como texto:** hoy se escribe una referencia. El siguiente paso es subir el archivo, guardarlo fuera de la cadena y firmar su hash.
