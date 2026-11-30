"use client";

// Microanimación de entrada de la home (solo CSS, sin bloquear la carga).
import { useEffect } from "react";
//
// 1. Se dibuja el contorno de la "A" del símbolo y su trazo inferior.
// 2. El símbolo se rellena y aparece el punto cereza: la prueba.
// 3. Sube el nombre "Alpha Pass" y la cortina se abre hacia arriba.
// 4. El contenido del héroe entra escalonado (home-intro.css).
//
// Se muestra una vez por sesión: el script marca <html data-intro="seen"> antes de
// pintar la cortina, así una visita repetida no espera la animación. Con
// prefers-reduced-motion la cortina no se muestra.
const SEEN_SCRIPT =
  "try{var d=document.documentElement;if(sessionStorage.getItem('ap-intro')){d.dataset.intro='seen'}else{sessionStorage.setItem('ap-intro','1');d.dataset.intro='play'}}catch(e){}";

export function EntranceIntro({ locale }: { locale: "es" | "en" }) {
  // En navegación del lado del cliente el script no se ejecuta: al montar se marca
  // la sesión y, al terminar la cortina, se retira para no repetirla.
  useEffect(() => {
    try {
      sessionStorage.setItem("ap-intro", "1");
    } catch {
      /* sin almacenamiento de sesión */
    }
    const done = window.setTimeout(() => { document.documentElement.dataset.intro = "seen"; }, 1800);
    return () => window.clearTimeout(done);
  }, []);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SEEN_SCRIPT }} />
      <div className="intro" aria-hidden="true">
        <div className="intro-stack">
          <svg className="intro-mark" viewBox="0 0 220 180" width="132" height="108">
            <defs>
              <mask id="intro-gap">
                <rect width="220" height="180" fill="#fff" />
                <path d="M4 186 C 54 120, 118 92, 196 86" fill="none" stroke="#000" strokeWidth="11" />
              </mask>
            </defs>
            <g mask="url(#intro-gap)">
              <path className="intro-a" pathLength={1} d="M96 6 H142 L210 176 H166 L119 58 L92 118 L44 142 Z" />
            </g>
            <path className="intro-swoosh" pathLength={1} d="M8 180 C 58 124, 118 102, 182 96 C 122 110, 74 134, 40 180 Z" />
            <circle className="intro-dot" cx="197" cy="98" r="12" />
          </svg>
          <span className="intro-word">Alpha Pass</span>
          <span className="intro-tag mono">{locale === "en" ? "No proof, no payment" : "Sin prueba, no hay pago"}</span>
        </div>
      </div>
    </>
  );
}
