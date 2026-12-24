// 작업 기록의 제목과 설명에서 이미 제공하는 정보를 인쇄물처럼 표현한다.
export function WorkPrint({ id }: { id: string }) {
  return (
    <svg
      className="work-print"
      aria-hidden="true"
      viewBox="0 0 300 300"
      fill="currentColor"
    >
      {id === 'calls' && (
        <g transform="rotate(-10 150 150)">
          {[45, 20].map((count, row) => (
            <g key={count} transform={`translate(12 ${row * 110 + 53})`}>
              {Array.from({ length: count }, (_, i) => (
                <rect key={i} x={i * 6} y={0} width={4} height={80} />
              ))}
              <path
                d={`M0 87h${count * 6}`}
                stroke="currentColor"
                strokeWidth="3"
              />
            </g>
          ))}
          <path d="M186 165v45h-20l35 33 35-33h-20v-45z" />
        </g>
      )}
      {id === 'prs' &&
        Array.from({ length: 12 }, (_, i) => (
          <g
            key={i}
            transform={`translate(${50 + (i % 3) * 98} ${42 + Math.floor(i / 3) * 72})`}
          >
            <circle r="36" />
            <path
              d="M-17 0l12 12 23-25"
              fill="none"
              stroke="var(--stock)"
              strokeWidth="8"
            />
          </g>
        ))}
      {id === 'booking' && (
        <g transform="rotate(-22 150 150)">
          <path d="M10 61h280v69a20 20 0 0 0 0 40v69H10v-69a20 20 0 0 0 0-40z" />
          <g stroke="var(--stock)" fill="none">
            <path strokeWidth="4" strokeDasharray="7 6" d="M208 61v178" />
            <path
              strokeWidth="14"
              d="M158 154a45 45 0 1 1-14-37M149 83v38h-38"
            />
            {Array.from({ length: 19 }, (_, i) => (
              <path
                key={i}
                strokeWidth={(i % 3) + 2}
                d={`M228 ${89 + i * 7}h30`}
              />
            ))}
          </g>
        </g>
      )}
      {id === 'apiChanges' && (
        <g transform="rotate(12 150 150)">
          {[0, 1, 2].map((i) => (
            <rect
              key={i}
              x={19 + i * 18}
              y={48 - i * 14}
              width={199}
              height={232}
              stroke="var(--stock)"
              strokeWidth={6}
            />
          ))}
          <path
            stroke="var(--stock)"
            strokeWidth="9"
            d="M80 54h145M80 86h135M80 118h85M80 150h58"
          />
          <circle
            cx="219"
            cy="204"
            r="67"
            fill="var(--print)"
            stroke="var(--stock)"
            strokeWidth="7"
          />
          <path
            fill="none"
            stroke="var(--stock)"
            strokeWidth="15"
            d="M186 200l25 24 46-49"
          />
        </g>
      )}
    </svg>
  );
}
