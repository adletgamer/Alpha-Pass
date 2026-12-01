# Cómo probar un lote de punta a punta

## Quién participa en un lote

| Actor | Qué firma | Cuándo |
| --- | --- | --- |
| **Cooperativa** | El anclaje del pasaporte en LotPassport (`create_lot`) | Después de que Whisp evalúa las parcelas |
| **Importador** | La creación del escrow y el depósito de 150 USDC (Trustless Work) | Cuando el pasaporte ya está anclado |
| **Verificador** | Las atestaciones de acopio, embarque y llegada (`attest`) | Una por hito, con la evidencia de ese hito |
| **Alpha Pass** (servidor) | Evaluación con Whisp, credencial W3C (did:web) y aprobación y liberación de cada hito | Libera solo si `LotPassport.is_attested` devuelve `true` |

Los tres primeros son personas con su propia wallet. Alpha Pass no custodia el dinero: firma como aprobadora del escrow y nunca aprueba un hito sin atestación.

## Opción 1 · Demo guiada con una sola wallet (`/demo`)

La forma más rápida. Tú eliges un rol y Alpha Pass firma los otros dos con cuentas de prueba propias, en la misma red y con las mismas reglas.

1. Abre `/demo` y elige un rol.
2. **Entrar con correo** (Pollar) o **Usar Freighter u otra wallet**.
3. **Preparar mi wallet.** Alpha Pass crea la cuenta sin XLM, abre la línea de USDC y, si eres verificador, te registra en LotPassport.
4. Pulsa **Continuar** hasta el final. El panel "Quién hace qué" indica a quién le toca en cada paso. Solo firmas los pasos de tu rol.
5. Comprueba:
   - **Pasaporte público:** `/lote/<id>` muestra la raíz anclada y las tres atestaciones.
   - **Credencial:** el botón **Verificar la credencial** abre `/verificar` con los cuatro chequeos en verde.
   - **Gate:** el paso "Intentar liberar el acopio sin prueba" queda rechazado con 409.
   - **Dinero:** como cooperativa recibes 149,55 USDC (150 menos el 0,3 % de Trustless Work) y gastas 0 XLM.
   - **Cobro en soles** (solo cooperativa): el retiro SEP-24 de 10 USDC con el anchor de prueba.

Para ver la operación desde los tres lados, repítela con cada rol. Cada recorrido crea un lote nuevo.

## Opción 2 · Operación compartida con tres personas reales (`/testnet`)

Cada actor usa su wallet en su propio navegador, sobre el mismo lote.

1. La cooperativa abre `/testnet`, conecta su wallet, prepara la cuenta y pulsa **Abrir operación compartida**.
2. Envía el enlace de importador y el de verificador. Cada enlace da acceso a un solo rol.
3. La cooperativa evalúa las parcelas y ancla el pasaporte. La credencial la firma Alpha Pass.
4. El importador crea y fondea el escrow.
5. El verificador firma cada hito con su evidencia, y el importador libera el tramo correspondiente.

**Requisito:** la operación compartida guarda el estado en PostgreSQL (`DATABASE_URL`). Hoy **no está configurada**, ni en producción ni en el `.env.local` del equipo: en `alpha-pass-nine.vercel.app` la API responde "todavía no tiene una base de datos configurada". Mientras tanto, las pruebas de integración la cubren con una base en memoria (PGlite). Para habilitarla hay que crear la base (por ejemplo Neon desde el Marketplace de Vercel), aplicar `npm run db:migrate` y redesplegar.

## Opción 3 · Prueba automática de los tres roles

Con el servidor corriendo (`npm run dev`), desde `apps/web`:

```powershell
node --dns-result-order=ipv4first scripts/e2e-demo.mjs http://localhost:3000
```

El script crea una wallet nueva por rol y recorre los 12 pasos. Firma solo los de ese rol y verifica:
- la credencial antes y después del anclaje;
- el rechazo de una credencial alterada;
- el 409 sin atestación;
- los saldos finales.
