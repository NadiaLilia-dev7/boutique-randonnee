interface MountainIconProps {
  className?: string;
}

function MountainIcon({ className }: MountainIconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path d="M2 20 9.5 6l4.5 8 3-4.5L22 20z" />
    </svg>
  );
}

export default MountainIcon;
