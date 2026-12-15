type GuideMascotProps = {
  mood?: 'hello' | 'pointing' | 'happy';
  className?: string;
};

export function GuideMascot({ mood = 'hello', className = '' }: GuideMascotProps) {
  return (
    <svg
      aria-hidden="true"
      className={`guide-mascot guide-mascot--${mood} ${className}`.trim()}
      viewBox="0 0 180 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M65 197C51 185 47 166 50 144" stroke="#20312F" strokeWidth="8" strokeLinecap="round" />
      <path d="M116 197C130 185 134 166 131 144" stroke="#20312F" strokeWidth="8" strokeLinecap="round" />
      <path
        d="M45 216C47 198 57 189 72 189H110C126 189 137 199 139 216"
        fill="#0F514D"
        stroke="#20312F"
        strokeWidth="5"
      />
      <rect x="50" y="103" width="80" height="91" rx="36" fill="#FFF9EE" stroke="#20312F" strokeWidth="5" />
      <path
        d="M66 128H114V171C114 185 103 194 90 194C77 194 66 185 66 171V128Z"
        fill="#A7C4B5"
        stroke="#20312F"
        strokeWidth="4"
      />
      <circle cx="90" cy="78" r="43" fill="#F6D8A8" stroke="#20312F" strokeWidth="5" />
      <path
        d="M48 75C49 42 65 24 92 24C118 24 134 43 133 73C123 60 113 56 100 60C91 63 84 67 74 65C65 64 57 68 48 75Z"
        fill="#20312F"
        stroke="#20312F"
        strokeWidth="4"
      />
      <path d="M70 82C74 77 81 77 85 82" stroke="#20312F" strokeWidth="4" strokeLinecap="round" />
      <path d="M101 82C105 77 112 77 116 82" stroke="#20312F" strokeWidth="4" strokeLinecap="round" />
      <path d="M83 98C89 104 96 104 102 98" stroke="#20312F" strokeWidth="4" strokeLinecap="round" />
      <circle cx="68" cy="94" r="7" fill="#D7824A" opacity=".55" />
      <circle cx="118" cy="94" r="7" fill="#D7824A" opacity=".55" />
      <path d="M52 59C38 44 34 31 39 18C56 23 67 35 73 51" fill="#FFF9EE" stroke="#20312F" strokeWidth="4" />
      <path d="M128 59C142 44 146 31 141 18C124 23 113 35 107 51" fill="#FFF9EE" stroke="#20312F" strokeWidth="4" />
      <path d="M84 18V7H96V18" fill="#0F514D" stroke="#20312F" strokeWidth="4" />
      <circle cx="90" cy="7" r="5" fill="#E8B44F" stroke="#20312F" strokeWidth="4" />
      {mood === 'pointing' ? (
        <path d="M129 126C148 120 158 108 162 94" stroke="#20312F" strokeWidth="8" strokeLinecap="round" />
      ) : (
        <path d="M129 127C143 130 151 139 153 151" stroke="#20312F" strokeWidth="8" strokeLinecap="round" />
      )}
      <path d="M51 128C38 131 30 140 28 151" stroke="#20312F" strokeWidth="8" strokeLinecap="round" />
    </svg>
  );
}
