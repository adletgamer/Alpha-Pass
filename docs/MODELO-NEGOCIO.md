# Modelo de negocio de Alpha Pass

Fecha: 1 de diciembre de 2026
Estado: hipótesis comercial para validar con importadores y cooperativas. No es una tarifa publicada.

## La tesis en una frase

**Alpha Pass es la capa de confianza del comercio de café: el dinero solo se mueve con prueba.** Cada lote lleva su origen verificado (Whisp), una credencial W3C firmada y un pasaporte anclado en Stellar. El pago espera en un escrow y se libera por hitos solo si un verificador firmó la prueba.

Eso cambia quién puede confiar en el lote:
- el **importador** paga contra evidencia;
- la **cooperativa** cobra antes y por etapas;
- un **financista o asegurador** puede evaluar el lote con datos verificables en lugar de papeles sueltos.

## ¿Somos una aseguradora?

**No, y no conviene decirlo.** Asegurar es asumir el riesgo de otro a cambio de una prima. En Perú, otorgar cobertura o intermediar seguros exige autorización de la SBS. Alpha Pass no asume riesgo, no emite pólizas y no indemniza.

Lo que la intuición de "aseguradora" sí captura, y es nuestro verdadero valor: **reducimos el riesgo de la operación antes de que alguien tenga que asegurarlo.**

| Lo que decimos | Lo que no decimos |
| --- | --- |
| "La capa de confianza del café" | "Aseguramos tu pago" |
| "El dinero solo se mueve con prueba" | "Pago garantizado" |
| "Hacemos asegurable y financiable cada lote" | "Certificado EUDR" o "cumplimiento automático" |
| "Pago condicionado a evidencia verificable" | "Protegido frente a cualquier riesgo" |

**Frase para el pitch:** "Hoy pagar un contenedor de café a 10.000 km es un acto de fe. Alpha Pass lo convierte en una operación verificable, y lo verificable se puede pagar, financiar y asegurar."

**Cómo llegar a "seguro" sin ser aseguradora:** con una aseguradora autorizada como socia y un corredor con licencia que distribuya. Es lo que hicieron Etherisc y ACRE Africa en Kenia:
- la aseguradora (APA Insurance) asume el riesgo;
- ACRE opera el producto;
- Etherisc aporta los contratos inteligentes que disparan el pago.

En nuestro caso, los eventos de LotPassport (atestaciones, fechas, hitos fallidos) pueden ser el disparador de una póliza paramétrica. Alpha Pass cobra por los datos y la integración, no una comisión de intermediación.

## Validación del 5 % por flujo completado

### El número, en un contenedor real

Supuestos (Perú, 2026):
- **Precio:** FOB promedio cercano a US$310 por quintal de 46 kg, según la Cámara Peruana de Café y Cacao (vía StoneX).
- **Contenedor:** unos 19.000 kg, que son ~413 quintales.
- **Valor del lote:** ≈ **US$128.000 FOB**.

| Concepto | % | US$ por contenedor |
| --- | ---: | ---: |
| Propuesta original de Alpha Pass | 5 % | 6.400 |
| Trustless Work (0,3 % por liberación) | 0,3 % | 384 |
| **Costo total para quien pague** | **5,3 %** | **6.784** |

### Contra el valor que creamos

**Para la cooperativa,** el valor principal es cobrar antes:
- el 30 % llega en el acopio, unos 75 días antes de lo habitual;
- el 50 % llega en el embarque, unos 35 días antes.

Con crédito de capital de trabajo al 15 % anual, ese adelanto vale:

> 0,30 × 15 % × 75/365 + 0,50 × 15 % × 35/365 ≈ **1,6 % del lote (≈ US$2.100)**

Aun con crédito al 25 % anual, el valor sube solo a ~2,7 %. **Si la cooperativa pagara el 5 %, perdería unos US$4.300 por contenedor frente a no usar Alpha Pass.** No lo adoptaría, y no debería.

**Para el importador,** lo que compramos es seguridad de pago y evidencia. Así cuesta hoy esa seguridad:

| Lo que usa hoy | Costo de referencia |
| --- | --- |
| Carta de crédito | 0,5 % a 1,5 % del valor, más cargos por enmiendas y discrepancias |
| Seguro de crédito comercial (Allianz Trade) | En muchos casos menos de 0,5 % de la facturación; en general menos de 1 % |
| Escrow comercial (Escrow.com) | Escala con el monto; cerca de 2,6 % en tickets pequeños y menos en grandes |

**Veredicto:** el 5 % por flujo es **3 a 5 veces** lo que el mercado ya paga por seguridad de pago. Supera además el valor financiero que la operación le crea a la cooperativa. Como tarifa única, no pasa la prueba.

### Lo que sí rescatamos de la idea

La intuición de cobrar **solo cuando el flujo se completa con prueba** es buena: alinea nuestro ingreso con el resultado del cliente y es fácil de explicar. Lo que cambia es el porcentaje, quién paga y qué incluye.

## Modelo propuesto

### 1. Tarifa de éxito, pagada por el importador

- **1 % del valor del lote, cobrado por hito liberado:** 0,3 % en acopio, 0,5 % en embarque y 0,2 % en llegada.
  - Si un hito no tiene prueba, no se libera y no cobramos esa parte.
  - "Solo cobramos cuando el dinero se mueve con prueba."
- **Mínimo de US$150 y tope de US$1.500 por lote.** El tope evita castigar contenedores grandes, que es donde está el volumen.
- **La cooperativa paga 0 %.** Es lo mismo que hace Enveritas: paga el tostador, nunca el productor.
- **Trustless Work (0,3 %) se muestra aparte,** con el neto que recibe la cooperativa antes de firmar.

En un contenedor de US$128.000, el importador paga unos **US$1.280 (1 %) + US$384 de Trustless Work = 1,3 %**. Queda dentro de lo que hoy paga por una carta de crédito y, además, recibe la evidencia EUDR del lote.

### 2. Plan Importador (suscripción)

US$250–400 al mes por comprador. Es una hipótesis: Open Food Chain publica €250/mes como referencia para pasaportes de cacao. Incluye:
- panel de proveedores y lotes;
- expedientes de evidencia exportables para la debida diligencia;
- verificación de credenciales;
- acceso por API.

La suscripción paga el software. La tarifa de éxito paga el movimiento de dinero. Así no dependemos solo del volumen.

### 3. Ingresos con socios (fase 2, con licencias de terceros)

| Socio | Qué hace | Qué cobra Alpha Pass |
| --- | --- | --- |
| Financista (Root Capital, banca agrícola, fondos de impacto) | Adelanta el tramo de acopio. El pasaporte y las atestaciones reducen su riesgo, como hoy hace Root Capital al prefinanciar contra órdenes de compra. | Comisión de originación de 0,5–1 % del monto financiado, que paga el financista |
| Aseguradora autorizada, vía corredor | Póliza paramétrica o de crédito comercial sobre el lote | Pago por datos e integración (los eventos de LotPassport como disparador) |
| Verificador de campo | Inspecciona acopio, embarque y llegada | Pasa a costo al importador, más un margen de coordinación |

**Aquí sí cabe el 5 %:** como **techo del costo total de confianza** de un lote con financiamiento + seguro + verificación en campo. Cada línea se cotiza por separado y la cobra quien asume el riesgo.

### Economía unitaria (hipótesis)

| Por contenedor | US$ |
| --- | ---: |
| Ingreso por tarifa de éxito (1 %) | 1.280 |
| Comisiones de Stellar y patrocinio de cuentas | < 1 |
| Evaluación satelital (Whisp) | 0 |
| Soporte y operación (estimado) | 150 |
| **Contribución por contenedor** | **≈ 1.130** |

**Cliente tipo:** un importador con 20 contenedores al año genera ≈ US$25.600 en tarifas de éxito + US$3.600 de suscripción ≈ **US$29.000/año**. Con 10 importadores son ≈ US$290.000 de ingreso recurrente. Perú solo no basta para escalar: el mismo flujo sirve para Colombia, Centroamérica y cacao.

## Qué hacen otros y qué aprendemos

| Referencia | Qué hace y cómo cobra | Qué tomamos |
| --- | --- | --- |
| Enveritas | Verificación de sostenibilidad del café. Paga el tostador, por libra verificada; el productor no paga. | **Cobrar al comprador, nunca a la cooperativa.** |
| Open Food Chain y plataformas de trazabilidad EUDR | Suscripción B2B por pasaportes y trazabilidad, sin conexión con el pago | Suscripción para el software. **Nuestra diferencia es unir evidencia y pago.** |
| Cartas de crédito | El banco paga contra documentos. Cuesta 0,5–1,5 % y las discrepancias se cobran aparte. | **Es nuestro rival real.** Igual seguridad, más barato, más rápido y con evidencia verificable. |
| Escrow.com | Escrow con tarifa que baja al crecer el monto; se acuerda quién paga | Tarifas escalonadas con tope, transparentes antes de firmar |
| Trustless Work | Infraestructura de escrow no custodial; 0,3 % por liberación | No custodiar fondos. Mostrar su tarifa separada de la nuestra. |
| Root Capital | Prefinancia cooperativas contra órdenes de compra y cobra de la venta de exportación | **Socio natural:** nuestros hitos verificados son mejor colateral de información |
| Allianz Trade | Seguro de crédito comercial; prima de una fracción de punto sobre la facturación | Referencia de cuánto vale "dormir tranquilo" para el comprador |
| Etherisc + ACRE Africa | La aseguradora asume el riesgo y el contrato inteligente dispara el pago; más de 12.500 agricultores en el piloto de 2021 | **El camino a "seguro": ser la capa de datos y disparo, no la aseguradora.** |

## Lienzo del modelo (resumen)

- **Segmento que paga:** importadores y tostadores de café de especialidad que compran a cooperativas y tienen que cumplir la EUDR.
- **Usuarios:** cooperativa (gratis), importador (paga) y verificador (cobra su servicio).
- **Propuesta de valor:**
  - Importador: pago contra prueba al costo de una carta de crédito, más el expediente EUDR del lote.
  - Cooperativa: liquidez por etapas sin pagar comisión.
- **Canales:** pilotos con importadores que ya compran a cooperativas de Jaén y San Ignacio; alianzas con financistas de impacto y con la Cámara Peruana de Café y Cacao.
- **Relación:** piloto acompañado de un lote, después autoservicio.
- **Ingresos:** tarifa de éxito por hito liberado, suscripción del importador y comisiones de socios (financiamiento y seguro).
- **Recursos clave:** LotPassport, el emisor de credenciales did:web, la integración con Trustless Work y Whisp, y la red de verificadores.
- **Actividades clave:** incorporar lotes, coordinar verificadores, mantener la regla "sin prueba no hay pago".
- **Socios clave:** Trustless Work, Whisp (FAO), Circle (USDC), anchors SEP-24, financistas, una aseguradora con un corredor autorizado.
- **Costos:** equipo, soporte por lote, verificación en campo (traslado al importador), auditoría de contratos antes de mainnet.

## Plan para validar el precio en 2 semanas

1. Entrevistar a 5 importadores o tostadores y a 5 cooperativas sobre un lote concreto, no con un "¿pagarías?" abstracto.
2. Medir cuánto pagan hoy por una carta de crédito o por un seguro, cuántas horas les cuesta armar el expediente EUDR y cuántos días tarda el cobro.
3. Mostrar tres cotizaciones para el mismo lote:
   - 1 % por hito con tope;
   - suscripción + 0,5 %;
   - tarifa fija por lote.
4. Pedir una acción concreta: una carta de intención o un piloto pagado de un lote.
5. Decidir con:
   - margen por contenedor;
   - repetición por importador;
   - días de cobro que gana la cooperativa;
   - el costo frente a su carta de crédito actual.

## Métricas que importan

- Lotes completados con prueba ÷ lotes iniciados.
- Días desde el acopio hasta el primer pago a la cooperativa.
- Costo total de confianza como % del lote, comparado con su carta de crédito.
- Hitos rechazados o disputados.
- Contenedores al año por importador y retención.
- Monto financiado o asegurado por socios usando pasaportes de Alpha Pass.

## Fuentes

- [StoneX: exportaciones de café de Perú y precio FOB por quintal (Cámara Peruana de Café y Cacao)](https://www.stonex.com/en/insights/peru-s-coffee-exports-rise-20-4pct-in-january-may-coffee-and-cocoa-chamber/)
- [Trustless Work: términos y tarifa del protocolo](https://www.trustlesswork.com/terms-of-service)
- [Escrow.com: tarifas](https://www.escrow.com/fee-calculator)
- [Specialty Coffee Indonesia: carta de crédito o transferencia para importar café](https://specialtycoffee.id/?p=13976)
- [Allianz Trade: cuánto cuesta el seguro de crédito](https://www.allianz-trade.com/en_US/what-is-trade-credit-insurance/credit-insurance-cost.html)
- [Enveritas: quién paga la verificación](https://enveritas.org/about)
- [MIT Solve: modelo de tarifa por libra de Enveritas](https://solve.mit.edu/solutions/2884)
- [Open Food Chain: pasaportes de cacao y precio de referencia](https://www.openfoodchain.com/industries/cocoa)
- [Root Capital: prefinanciamiento de cooperativas](https://rootcapital.org/how-to-apply-for-a-loan/our-expertise)
- [Mercy Corps: piloto de seguro paramétrico con contratos inteligentes en Kenia](https://medium.com/mercy-corps-social-venture-fund/pilot-insights-driving-climate-resilience-for-smallholder-farmers-in-kenya-through-smart-1084d9e24cb5)
- [SBS Perú: corredores de seguros](https://www.sbs.gob.pe/usuarios/seguros/corredores-de-seguros)
- [SBS Perú: autorizaciones de empresas de seguros](https://www.sbs.gob.pe/autorizacion-de-nuevas-empresas/tipos-de-autorizacion)
