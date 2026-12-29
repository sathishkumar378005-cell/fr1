import lathaLogo from '../assets/latha-logo.jpg';

interface BrandMarkProps {
  className?: string;
  inverted?: boolean;
  variant?: 'emblem' | 'full';
}

export function BrandMark({
  className = 'w-10 h-10',
  inverted = false,
  variant = 'emblem',
}: BrandMarkProps) {
  if (variant === 'full') {
    return (
      <div
        className={`overflow-hidden rounded-2xl bg-[#3B1018] shadow-lg ring-1 ring-[#D89624]/45 ${className}`}
      >
        <img
          src={lathaLogo}
          alt="Latha Oil Mill official logo"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden rounded-full bg-[#3B1018] shadow-sm ${
        inverted ? 'ring-1 ring-[#E5AA3E]/75' : 'ring-1 ring-[#B87A28]/60'
      } ${className}`}
    >
      <img
        src={lathaLogo}
        alt="Latha Oil Mill emblem"
        className="h-full w-full object-cover"
        style={{
          transformOrigin: 'center center',
          transform: 'scale(1.9) translateY(13%)',
        }}
      />
    </div>
  );
}
