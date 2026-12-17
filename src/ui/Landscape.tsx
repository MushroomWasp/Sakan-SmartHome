// Each chapter uses the same horizon, with a different landmark and time of day.
function Cottage({
  x,
  y,
  scale = 1,
}: {
  x: number;
  y: number;
  scale?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M0 0V-54L40 -89L80 -54V0Z" fill="#ffead0" />
      <path d="M80 0V-54L40 -89H123L163 -54V0Z" fill="#df987a" />
      <path d="M-8 -53L39 -96H125L170 -53H78L39 -86L1 -53Z" fill="var(--ink)" />
      <path d="M116 -89V-109H130V-81Z" fill="var(--ink)" />
      <path d="M15 0V-38H36V0M47 -38H67V-14H47Z" fill="var(--deep)" />
      <path d="M96 -40H148V-15H96Z" fill="#ffe583" />
      <path d="M113 -40V-15M130 -40V-15" stroke="#bc7360" strokeWidth="3" />
      <circle cx="40" cy="-61" r="8" fill="var(--deep)" />
      <circle cx="40" cy="-61" r="5" fill="#ffcf79" />
    </g>
  );
}
function Turbine({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M-2 0L-5 116H5L2 0" fill="#effcf6" />
      <g className="wind-rotor">
        {[0, 120, 240].map((a) => (
          <path
            key={a}
            transform={'rotate(' + a + ')'}
            fill="white"
            d="M-2 0L-6 -22L0 -69L2 -20L2 0Z"
          />
        ))}
      </g>
      <circle r="5" fill="var(--ink)" stroke="white" strokeWidth="3" />
    </g>
  );
}

export function Landscape({ page }: { page: number }) {
  return (
    <svg
      viewBox="0 0 800 230"
      className="landscape"
      aria-hidden="true"
      preserveAspectRatio="xMaxYMax meet"
    >
      <g className="sky-orbit">
        {[128, 102, 82].map((r) => (
          <circle
            key={r}
            cx="526"
            cy="113"
            r={r}
            fill="none"
            stroke="#fff"
            opacity=".22"
          />
        ))}
        <circle cx="526" cy="113" r="68" fill="var(--sun)" />
        {page === 3 && (
          <g
            transform="translate(526 113)"
            stroke="var(--ink)"
            strokeWidth="4"
            strokeLinecap="round"
          >
            {Array.from({ length: 12 }, (_, i) => (
              <path
                key={i}
                d="M0 -56V-50"
                transform={'rotate(' + i * 30 + ')'}
              />
            ))}
            <path d="M-24 -11L0 0L23 -35" strokeWidth="7" fill="none" />
            <circle r="6" fill="var(--ink)" />
          </g>
        )}
      </g>
      <g className="high-clouds" fill="white" opacity=".52">
        <path d="M213 72Q223 58 239 61C245 31 292 35 297 57Q328 53 338 72Z" />
        <path d="M610 64Q623 51 637 54Q653 23 682 53Q699 51 711 64Z" />
        <path d="M368 106Q386 88 399 97Q414 73 438 99Q453 98 460 106Z" />
      </g>
      <g className="distant-ridge">
        <path
          fill="var(--deep)"
          opacity=".37"
          d="M0 205L113 127L224 156L369 82L477 160L557 136L611 152L725 87L800 144V230H0Z"
        />
        <path
          fill="var(--deep)"
          opacity=".62"
          d="M0 190L134 152L220 173L393 121L488 164L570 131L628 149L752 98L800 122V230H0Z"
        />
      </g>
      {page === 2 && (
        <g fill="var(--deep)">
          {Array.from({ length: 17 }, (_, i) => {
            const h = 46 + ((i * 53) % 84);
            return (
              <g transform={`translate(${228 + i * 36} ${205 - h})`} key={i}>
                <rect width="34" height={h} />
                <rect x="8" y="-8" width="18" height="9" />
                {Array.from({ length: 12 }, (_, j) => (
                  <rect
                    key={j}
                    x={6 + (j % 3) * 9}
                    y={8 + Math.floor(j / 3) * 10}
                    width="4"
                    height="5"
                    fill={(j + i) % 4 ? '#a7e6ff' : '#ffe89a'}
                    opacity={(i + j) % 3 ? 0.8 : 0.3}
                  />
                ))}
              </g>
            );
          })}
          <path d="M416 191L424 66L432 191" fill="white" />
          <circle cx="424" cy="64" r="6" fill="white" />
          {[20, 34, 49].map((r) => (
            <circle
              key={r}
              cx="424"
              cy="64"
              r={r}
              fill="none"
              stroke="white"
              strokeWidth="3"
              opacity=".76"
              className="beacon-wave"
            />
          ))}
        </g>
      )}
      {page === 4 && (
        <g transform="translate(399 59)">
          <path
            d="M0 0L286 -48V42Z"
            fill="#fffcd1"
            opacity=".33"
            className="lighthouse-beam"
          />
          <path d="M-11 12L-24 127H24L11 12Z" fill="#fff1d8" />
          <path
            d="M-13 31H13L16 57H-16ZM-19 83H19L22 107H-22Z"
            fill="#f77764"
          />
          <rect x="-13" y="-11" width="26" height="24" fill="#ffe677" />
          <path
            d="M-21 -10L0 -28L21 -10ZM-19 11H19V17H-19Z"
            fill="var(--ink)"
          />
        </g>
      )}
      {page === 5 && (
        <>
          <Turbine x={363} y={96} scale={0.72} />
          <Turbine x={661} y={122} scale={0.56} />
          <Turbine x={442} y={76} scale={1} />
        </>
      )}
      <path
        fill="var(--deep)"
        d="M0 215Q112 133 308 174T595 176T800 135V230H0Z"
      />
      {page === 1 && <Cottage x={385} y={191} scale={1.24} />}
      {page === 6 && (
        <>
          <Cottage x={301} y={188} scale={0.82} />
          <Cottage x={551} y={187} scale={0.76} />
          <Cottage x={416} y={202} scale={1.09} />
        </>
      )}
      {page === 3 && (
        <g fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="4 8">
          <path d="M120 180H212V104H318V147H414V62H470" />
        </g>
      )}
      <g className="front-ridge" fill="var(--ink)">
        <path d="M0 186Q124 146 286 186T622 177T800 156V230H0Z" />
        {[168, 210, 232, 268, 606, 705, 732, 775, 792].map((x, i) => (
          <path
            key={x}
            transform={`translate(${x} ${x > 600 ? 171 : 192}) scale(${0.45 + ((i * 7) % 9) / 13})`}
            d="M0 -83L-20 -42H-12L-28 -13H-6V26H6V-13H28L12 -42H20Z"
          />
        ))}
      </g>
      <g stroke="var(--ink)" strokeWidth="3" fill="none" strokeLinecap="round">
        <path d="M322 40Q330 37 335 45Q337 37 346 36M355 29Q363 26 367 33Q372 26 379 26" />
      </g>
    </svg>
  );
}
