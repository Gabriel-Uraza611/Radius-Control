/** Escudo de Radius Control (reemplazable por el logo oficial en /public). */
export default function Logo({ size = 30 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="logo">
            <path d="M16 2 4 6.5v8.6c0 7.6 5.1 13.4 12 15 6.9-1.6 12-7.4 12-15V6.5L16 2Z" fill="#1e4fa8" />
            <path d="M16 5.2 7 8.6v6.5c0 5.9 3.8 10.4 9 11.8V5.2Z" fill="#3b74d8" />
            <circle cx="16" cy="15" r="5.2" fill="none" stroke="#fff" strokeWidth="1.8" />
            <circle cx="16" cy="15" r="1.8" fill="#fff" />
        </svg>
    );
}
