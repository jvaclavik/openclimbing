import { HomepageOpenClimbing } from './HomepageOpenClimbing';

type Props = {
  onClick: () => void;
};

export const Homepage = ({ onClick }: Props) => (
  <HomepageOpenClimbing onClose={onClick} />
);
