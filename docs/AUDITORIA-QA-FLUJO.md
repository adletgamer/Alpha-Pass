# Auditoría de calidad del flujo de tres actores

Fecha: 1 de diciembre de 2026
Alcance:
- demo guiada (`/demo`);
- vistas de Cooperativa, Importador y Verificador;
- operación compartida en Testnet;
- mensajes de confianza y de cobro.

## Resultado ejecutivo

La propuesta se entiende: cada pago se libera solo con la prueba del hito. Había tres problemas:

1. **Un bloqueo real:** en la operación compartida, la cooperativa no podía anclar el pasaporte salvo que usara una wallet concreta.
2. **Un hueco de integridad:** el verificador podía firmar sin evidencia.
3. **Una experiencia que obligaba a buscar:** la acción principal de la demo quedaba debajo del pasaporte, y nada decía a quién le tocaba actuar.

Los tres quedaron corregidos.

## Hallazgos y cambios

| Prioridad | Hallazgo | Efecto | Resolución |
|---|---|---|---|
| P0 | Para anclar en la operación compartida, la cooperativa tenía que emitir la credencial ACTA con su propia wallet. ACTA solo acepta como emisora la wallet dueña de la API key. | Con cualquier otra cooperativa, el anclaje fallaba y la operación no avanzaba del paso 2. | La credencial la firma Alpha Pass en el servidor (`issue-credential`, did:web). Usa las parcelas evaluadas por Whisp y la cooperativa que abrió la operación. ACTA queda como alternativa si no hay emisor propio. Hay una prueba de integración. |
| P0 | El verificador aceptaba evidencia vacía y firmaba `lote:hito` como si fuera evidencia. | Una atestación podía parecer respaldada por un documento que nadie aportó. | La evidencia es obligatoria: el botón espera texto y se valida otra vez al enviar. |
| P1 | En `/demo`, "Entrar con correo" y "Continuar" quedaban debajo del pasaporte; había que bajar para actuar. | Más abandono en el primer minuto, justo cuando un jurado prueba. | La acción principal va primero. El diagnóstico "Antes de empezar" solo aparece si falta configuración. |
| P1 | "Quién firma" solo listaba direcciones de cuentas. | No respondía a quién le toca, quién espera ni qué gana cada actor. | **Relevo de actores:** cooperativa, importador, verificador y Alpha Pass, cada uno con lo que hace, lo que obtiene y su avance. Marca a quién le toca ahora y qué sigue. |
| P1 | Las vistas de cada rol no mostraban el estado común de la operación. | Cada actor tenía que preguntar a los otros o navegar entre vistas. | Recorrido común (`ActorJourney`) con estado por actor y pagos completados. |
| P1 | Para el importador, "Liberar hito" era igual con prueba que sin ella. | Parecía un error cuando el gate rechazaba la liberación. | El botón dice "Liberar 45 USDC" cuando hay prueba e "Intentar liberar (falta prueba)" cuando no. |
| P1 | El importador no tenía cómo comprobar la credencial del lote. | Se perdía el momento de confianza más importante para quien paga. | "Verificar la credencial del lote" en las vistas de Importador y Cooperativa. |
| P1 | "Confianza" podía leerse como cobertura, garantía o certificación. | Riesgo de prometer una protección legal o financiera que el MVP no da. | La narrativa queda como "capa de confianza: el dinero solo se mueve con prueba", aclarando que Alpha Pass no custodia fondos ni es una aseguradora. |
| P2 | La comisión de Trustless Work (0,3 %) reduce el neto que recibe la cooperativa. | Sorpresa en la conciliación. | Pendiente: mostrar comisión y neto antes de firmar el escrow. |
| P2 | Las etiquetas "flujo independiente", "operación compartida" y "demo" necesitan contexto. | Dudas sobre qué datos son reales y cómo se invita al siguiente actor. | Pendiente: una frase por vista que diga qué firma el usuario y qué firma la cuenta de prueba. |

## Comprobado

- `vitest`: 46 pruebas, incluida la nueva de `issue-credential`:
  - solo la cooperativa puede pedir la credencial;
  - la raíz sale de las parcelas guardadas en el servidor;
  - el emisor es did:web y la prueba es eddsa-jcs-2022;
  - una segunda llamada no emite otra credencial.
- `tsc` y `next build` pasan.
- `/demo` revisado en escritorio y en móvil (375 px), sin desplazamiento horizontal.

## Criterios de QA para el próximo recorrido

1. **Cooperativa:** verifica parcelas, entiende cuáles se excluyen, ancla el pasaporte con una sola firma e invita a los otros dos roles.
2. **Importador:** ve monto, moneda, contraparte, costo total y neto. No puede fondear antes del pasaporte ni liberar sin atestación. Puede verificar la credencial.
3. **Verificador:** ve el hito actual, sus permisos, la evidencia que se pide y qué pasa al firmar. Un campo vacío bloquea la firma.
4. **Entre roles:** los tres ven el mismo estado al actualizar. Solo el enlace asignado da acceso a cada rol.
5. **Móvil:** tarjetas y acciones en una columna, sin desplazamiento horizontal.
6. **Integridad de lo que se afirma:** "parcela apta" no se presenta como certificación EUDR. El hash prueba que el registro no cambió, no que la prueba original sea verdadera.

## Límites

Falta el recorrido manual con tres sesiones reales sobre la operación compartida (tres wallets y la base de datos de Testnet). Hasta hacerlo, el QA de experiencia de esa vista no está aprobado.
