import { Avatar } from '@mui/material';
import React from 'react';
import { useOsmProfileAvatarUrl } from '../UserProfile/useOsmProfileAvatarUrl';

const hue = (name: string) =>
  [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 360;

export const UserAvatar = ({
  user,
  size = 36,
}: {
  user: string;
  size?: number;
}) => {
  const { imageUrl } = useOsmProfileAvatarUrl(user);
  return (
    <Avatar
      src={imageUrl ?? undefined}
      alt={user}
      sx={{
        width: size,
        height: size,
        fontSize: size * 0.45,
        fontWeight: 700,
        bgcolor: `hsl(${hue(user)}, 45%, 45%)`,
      }}
    >
      {user.slice(0, 1).toUpperCase()}
    </Avatar>
  );
};
