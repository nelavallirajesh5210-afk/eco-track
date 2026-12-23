import { useEffect, useState } from 'react';
import { getInitials } from '../utils/avatar';

interface UserAvatarProps {
  src?: string | null;
  displayName: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  sm: 'w-8 h-8 text-[11px]',
  md: 'w-9 h-9 text-[12px]',
  lg: 'w-12 h-12 text-[14px]',
  xl: 'w-24 h-24 text-[24px]',
};

export function UserAvatar({
  src,
  displayName,
  size = 'md',
  className = '',
}: UserAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const trimmedSrc = src?.trim() || '';
  const showImage = Boolean(trimmedSrc) && !imgFailed;
  const initials = getInitials(displayName);

  return (
    <div
      className={`rounded-full overflow-hidden shrink-0 flex items-center justify-center font-semibold select-none border border-[#DCE5DD] dark:border-[#2B4335] ${
        showImage
          ? 'bg-[#EEF3EE] dark:bg-[#17281F]'
          : 'bg-[#123D2A] text-[#C6F36B] dark:bg-[#1C4D36] dark:text-[#C6F36B]'
      } ${SIZE_CLASSES[size]} ${className}`}
    >
      {showImage ? (
        <img
          src={trimmedSrc}
          alt={`${displayName} profile avatar`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span aria-label={`${displayName} initials`}>{initials}</span>
      )}
    </div>
  );
}
