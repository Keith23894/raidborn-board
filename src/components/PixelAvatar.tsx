import React from 'react';
import type { AvatarId } from '../types/board';
import { getAvatarDataUrl } from '../utils/pixelSprites';

interface PixelAvatarProps {
  avatarId: AvatarId;
  size?: number;
  borderColor?: string;
}

export const PixelAvatar: React.FC<PixelAvatarProps> = ({
  avatarId,
  size = 32,
  borderColor = '#3a3f6b',
}) => {
  const src = getAvatarDataUrl(avatarId, 5);
  return (
    <img
      src={src}
      alt={avatarId}
      className="pixel-img"
      style={{
        width: size,
        height: size,
        border: `2px solid ${borderColor}`,
        background: '#0d0f1d',
        display: 'block',
        flexShrink: 0,
      }}
    />
  );
};
