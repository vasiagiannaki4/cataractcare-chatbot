import React from 'react'

interface LogoProps {
  size?: number
}

/**
 * Original eye-inspired CataractCare emblem.
 * Independent academic prototype mark — no NHS or Moorfields branding.
 * Uses warm ivory and dark teal tones aligned with the low-glare palette.
 */
export const CataractCareLogo: React.FC<LogoProps> = ({ size = 50 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    role="img"
    aria-hidden="true"
    style={{ flexShrink: 0 }}
  >
    <rect width="64" height="64" rx="16" fill="#174A6E" />
    <path
      d="M10 32C15.5 21.5 23.2 16 32 16C40.8 16 48.5 21.5 54 32C48.5 42.5 40.8 48 32 48C23.2 48 15.5 42.5 10 32Z"
      fill="#F6F3EB"
    />
    <circle cx="32" cy="32" r="11" fill="#106568" />
    <circle cx="32" cy="32" r="5" fill="#17354A" />
    <circle cx="35.5" cy="28.5" r="2.2" fill="#FDFBF6" />
    <path
      d="M22 46.5C25.2 48.8 28.5 50 32 50C35.5 50 38.8 48.8 42 46.5"
      stroke="#106568"
      strokeWidth="2.4"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
)
