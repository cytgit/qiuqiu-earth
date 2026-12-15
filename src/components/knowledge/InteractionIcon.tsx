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
  if ((icon as string) === 'magma') {
    return (
      <svg {...common}>
        <path
          d="M32 8c2 10 12 12 11 24-1 8-5 12-11 12s-10-5-10-12c0-7 3-11 6-15 1 5 3 8 5 9-1-8-3-13-1-18Z"
          fill="#D7824A"
        />
        <path d="M27 36c1 4 3 6 6 7" />
      </svg>
    );
  }
  if ((icon as string) === 'rain') {
    return (
      <svg {...common}>
        <path
          d="M17 30c0-8 6-14 14-14 6 0 11 3 13 8 7 0 12 4 12 10 0 5-4 9-10 9H22c-7 0-12-5-12-11 0-5 3-9 7-11Z"
          fill="#DCEAE3"
        />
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
  if ((icon as string) === 'brush') {
    return (
      <svg {...common}>
        <path d="m16 49 5-12L42 16l9 7-21 21-14 5Z" fill="#E5D6BE" />
        <path d="m21 37 9 8M42 16l9 7" />
        <path d="M16 49c-3 2-5 5-6 8 4 0 7-1 10-4" fill="#D7824A" />
      </svg>
    );
  }
  if ((icon as string) === 'stone') {
    return (
      <svg {...common}>
        <path d="m10 43 7-19 17-9 17 9 4 19-14 10H23L10 43Z" fill="#B7A47C" />
        <path d="m17 24 17 7 17-7M34 31v21" />
      </svg>
    );
  }
  if ((icon as string) === 'microbe') {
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
  if (icon === 'egg') {
    return (
      <svg {...common}>
        <path d="M32 7c-11 0-20 22-20 35 0 12 9 19 20 19s20-7 20-19C52 29 43 7 32 7Z" fill="#F3E2BA" />
        <path d="M23 36c2-8 6-15 11-19" opacity=".55" />
      </svg>
    );
  }
  if (icon === 'leaf') {
    return (
      <svg {...common}>
        <path d="M51 11C30 12 14 23 15 43c1 8 7 12 14 10 17-5 24-23 22-42Z" fill="#8CB06E" />
        <path d="M17 50c9-13 19-21 31-29" />
      </svg>
    );
  }
  if (icon === 'fruit') {
    return (
      <svg {...common}>
        <circle cx="25" cy="36" r="13" fill="#C98A5F" />
        <circle cx="40" cy="39" r="13" fill="#D89A67" />
        <path d="M32 22c1-7 5-11 12-12-1 8-5 12-12 12Z" fill="#6F956F" />
      </svg>
    );
  }
  if (icon === 'krill' || icon === 'plankton') {
    return (
      <svg {...common}>
        <path d="M12 35c8-11 18-13 27-5 4-4 9-2 12 2-5 7-10 9-14 5-8 12-20 12-25-2Z" fill="#D9B36A" />
        <path d="M20 35h.1M27 33h.1M35 35h.1M43 33h.1" strokeWidth="5" />
      </svg>
    );
  }
  if (icon === 'seagrass' || icon === 'grass') {
    return (
      <svg {...common}>
        <path d="M15 55c4-17 5-29 4-42m10 42c0-13 3-23 9-33m7 33c1-10 4-18 10-25" stroke="#6F956F" strokeWidth="5" />
      </svg>
    );
  }
  if (icon === 'rock') {
    return (
      <svg {...common}>
        <path d="m9 43 8-21 16-9 20 10 5 21-16 11H24L9 43Z" fill="#887C67" />
        <path d="m17 22 17 9 19-8M34 31v24" />
      </svg>
    );
  }
  if (icon === 'anemone') {
    return (
      <svg {...common}>
        <path d="M18 55V30m9 25V20m10 35V24m9 31V32m8 23V36" stroke="#C77E82" strokeWidth="5" />
        <path d="M12 56h42" />
      </svg>
    );
  }
  if (icon === 'cub' || icon === 'joey') {
    return (
      <svg {...common}>
        <path d="M22 22 16 8l14 8M42 22 48 8 35 16" fill="#C6A477" />
        <path d="M19 33c0-10 6-18 13-18s14 8 14 18-6 17-14 17-13-7-13-17Z" fill="#D8B88B" />
        <circle cx="27" cy="32" r="2" fill="#20312F" stroke="none" />
        <circle cx="38" cy="32" r="2" fill="#20312F" stroke="none" />
      </svg>
    );
  }
  if (icon === 'rotate') {
    return (
      <svg {...common}>
        <path d="M49 25A20 20 0 1 0 51 39" />
        <path d="m44 12 6 13-14-1" />
        <ellipse cx="32" cy="34" rx="13" ry="6" />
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
