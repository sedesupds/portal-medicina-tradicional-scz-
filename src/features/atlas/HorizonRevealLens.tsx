import { useId, useState } from 'react';
import { MoveHorizontal, Sparkles } from 'lucide-react';
import type { AtlasRevealLens } from '../../data/atlasExperience';

interface HorizonRevealLensProps {
  lens: AtlasRevealLens;
}

/**
 * Lente interactivo "Del paisaje al remedio": permite deslizar con el dedo,
 * mouse o teclado para comparar el horizonte cruceño con la planta real.
 * Usa un <input type="range"> nativo superpuesto para accesibilidad 100 % real.
 */
export function HorizonRevealLens({ lens }: HorizonRevealLensProps) {
  const [pos, setPos] = useState(52);
  const sliderId = useId();

  return (
    <figure className="ajx-lens-card">
      <div className="ajx-lens-stage">
        {/* Imagen base: medicina viva / flora real */}
        <img
          src={lens.afterImage}
          alt={lens.afterAlt}
          width={1080}
          height={680}
          loading="lazy"
          decoding="async"
          className="ajx-lens-img"
        />

        {/* Imagen superior recortada con clip-path: el paisaje amplio */}
        <div
          className="ajx-lens-before"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
          aria-hidden="true"
        >
          <img
            src={lens.beforeImage}
            alt=""
            width={1080}
            height={680}
            loading="lazy"
            decoding="async"
            className="ajx-lens-img"
          />
        </div>

        {/* Etiquetas discretas en esquinas opuestas */}
        <span className="ajx-lens-tag is-left">{lens.beforeLabel}</span>
        <span className="ajx-lens-tag is-right">
          <Sparkles size={11} aria-hidden="true" />
          {lens.afterLabel}
        </span>

        {/* Línea divisoria dorada y perilla */}
        <div className="ajx-lens-divider" style={{ insetInlineStart: `${pos}%` }} aria-hidden="true">
          <span className="ajx-lens-knob">
            <MoveHorizontal size={16} />
          </span>
        </div>

        {/* Control nativo accesible para teclado, mouse y pantalla táctil */}
        <label htmlFor={sliderId} className="sr-only">
          Comparar {lens.beforeLabel} y {lens.afterLabel}
        </label>
        <input
          id={sliderId}
          type="range"
          min={4}
          max={96}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          className="ajx-lens-input"
        />
      </div>

      <figcaption className="ajx-lens-caption">
        <div>
          <strong>{lens.caption}</strong>
          <span>{lens.botanicalNote}</span>
        </div>
        <span className="ajx-lens-pct" aria-hidden="true">
          {pos}% / {100 - pos}%
        </span>
      </figcaption>
    </figure>
  );
}
