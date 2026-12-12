import type { Interaction } from '../../content/schema';

type InteractionIconProps = {
  icon: Interaction['object']['icon'];
  size?: number;
};

export function InteractionIcon({ icon, size = 56 }: InteractionIconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 64 64',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.4,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  if (icon === 'water') {
    return (
      <svg {...common}>
        <path d="M32 7C24 19 16 28 16 39a16 16 0 0 0 32 0C48 28 40 19 32 7Z" fill="#B8D5D5" />
        <path d="M24 39c1 5 4 8 9 9" />
      </svg>
    );
  }
  if (icon === 'bamboo') {
    return (
      <svg {...common}>
        <path d="M24 55 29 10M40 55 36 10" />
        <path d="M26 16h10M24 29h13M23 42h15M28 9c4-5 10-4 13 0M36 10c4-4 9-2 11 2" fill="#DCEAE3" />
      </svg>
    );
  }
  if (icon === 'ice') {
    return (
      <svg {...common}>
        <path d="M32 8v48M13 18l38 28M51 18 13 46" />
        <path d="m32 8-5 6m5-6 5 6M32 56l-5-6m5 6 5-6M13 18l8 1m-8-1 1 8M51 46l-8-1m8 1-1-8M51 18l-8 1m8-1-1 8M13 46l8-1m-8 1 1-8" />
      </svg>
    );
  }
  if (icon === 'magma') {
    return (
      <svg {...common}>
        <path d="M32 8c2 10 12 12 11 24-1 8-5 12-11 12s-10-5-10-12c0-7 3-11 6-15 1 5 3 8 5 9-1-8-3-13-1-18Z" fill="#D7824A" />
        <path d="M27 36c1 4 3 6 6 7" />
      </svg>
    );
  }
  if (icon === 'rain') {
    return (
      <svg {...common}>
        <path d="M17 30c0-8 6-14 14-14 6 0 11 3 13 8 7 0 12 4 12 10 0 5-4 9-10 9H22c-7 0-12-5-12-11 0-5 3-9 7-11Z" fill="#DCEAE3" />
        <path d="m22 50-3 6m13-6-3 6m13-6-3 6m13-6-3 6" stroke="#5D8F9A" />
      </svg>
    );
  }
  if (icon === 'fish') {
    return (
      <svg {...common}>
        <path d="M10 33c10-10 22-12 34-3 3 2 5 4 7 8-8 9-20 12-32 5-4-2-7-5-9-10Z" fill="#E8B44F" />
        <path d="m44 34 10-9v17l-10-5" fill="#E8B44F" />
        <circle cx="24" cy="30" r="2" fill="#20312F" stroke="none" />
      </svg>
    );
  }
  if (icon === 'brush') {
    return (
      <svg {...common}>
        <path d="m16 49 5-12L42 16l9 7-21 21-14 5Z" fill="#E5D6BE" />
        <path d="m21 37 9 8M42 16l9 7" />
        <path d="M16 49c-3 2-5 5-6 8 4 0 7-1 10-4" fill="#D7824A" />
      </svg>
    );
  }
  if (icon === 'stone') {
    return (
      <svg {...common}>
        <path d="m10 43 7-19 17-9 17 9 4 19-14 10H23L10 43Z" fill="#B7A47C" />
        <path d="m17 24 17 7 17-7M34 31v21" />
      </svg>
    );
  }
  if (icon === 'microbe') {
    return (
      <svg {...common}>
        <circle cx="32" cy="32" r="16" fill="#DCEAE3" />
        <path d="M32 12V5M32 59v-7M12 32H5M59 32h-7M18 18l-5-5M51 51l-5-5M46 18l5-5M13 51l5-5" />
        <circle cx="26" cy="28" r="2.5" fill="#20312F" stroke="none" />
        <circle cx="39" cy="36" r="3" fill="#20312F" stroke="none" />
      </svg>
    );
  }
  if (icon === 'moon') {
    return (
      <svg {...common}>
        <path d="M45 45A24 24 0 0 1 24 9a24 24 0 1 0 21 36Z" fill="#EAD7AA" />
        <circle cx="24" cy="24" r="4" fill="#C8A86D" stroke="none" />
        <circle cx="33" cy="39" r="5" fill="#C8A86D" stroke="none" />
      </svg>
    );
  }
  if (icon === 'sun') {
    return (
      <svg {...common}>
        <circle cx="32" cy="32" r="13" fill="#E8B44F" />
        <path d="M32 7v8M32 49v8M7 32h8M49 32h8M14 14l6 6M44 44l6 6M50 14l-6 6M20 44l-6 6" stroke="#D7824A" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="32" cy="32" r="23" fill="#B8D5D5" />
      <path d="M18 24c8-6 15-5 20 0 4 4 6 9 5 14-7 3-14 2-19-2-4-3-6-7-6-12Z" fill="#6F956F" />
      <path d="M38 36c5-2 9 1 10 5-5 3-10 2-13-1" fill="#6F956F" />
    </svg>
  );
}
