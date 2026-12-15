export function LoadingScreen() {
  return (
    <main className="galung-loading-screen" role="status" aria-live="polite" aria-busy="true">
      <div className="galung-loading-content">
        <svg
          className="angklung-loader-art"
          viewBox="0 0 96 112"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <ellipse cx="48" cy="103" rx="29" ry="4" fill="#163D32" fillOpacity=".1" />

          <g strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 13L26 96" stroke="#795335" strokeWidth="7" />
            <path d="M76 13L70 96" stroke="#795335" strokeWidth="7" />
            <path d="M20 19L76 19" stroke="#9A6B3D" strokeWidth="8" />
            <path d="M23 34L73 34" stroke="#9A6B3D" strokeWidth="5" />
            <path d="M26 95L70 95" stroke="#795335" strokeWidth="8" />

            <path d="M32 34V43M48 34V43M64 34V43" stroke="#506C4D" strokeWidth="2" />
            <path
              d="M28 45H37V78C37 80.2 35.2 82 33 82C30.8 82 29 80.2 29 78V45H28Z"
              fill="#D5A45D"
              stroke="#835A37"
              strokeWidth="2"
            />
            <path
              d="M44 43H53V84C53 86.2 51.2 88 49 88C46.8 88 45 86.2 45 84V43H44Z"
              fill="#E0B46D"
              stroke="#835A37"
              strokeWidth="2"
            />
            <path
              d="M60 45H69V78C69 80.2 67.2 82 65 82C62.8 82 61 80.2 61 78V45H60Z"
              fill="#C9954F"
              stroke="#835A37"
              strokeWidth="2"
            />
          </g>

          <g stroke="#F1D49B" strokeLinecap="round" strokeWidth="2">
            <path d="M31 51H35" />
            <path d="M31 74H35" />
            <path d="M47 51H51" />
            <path d="M47 80H51" />
            <path d="M63 51H67" />
            <path d="M63 74H67" />
          </g>

          <g fill="#315C43">
            <circle cx="20" cy="19" r="2" />
            <circle cx="76" cy="19" r="2" />
            <circle cx="26" cy="95" r="2" />
            <circle cx="70" cy="95" r="2" />
          </g>
        </svg>
        <p className="galung-loading-label">Loading</p>
      </div>
    </main>
  );
}
