import MuiChip from '@mui/material/Chip';
import { styled } from '@mui/material/styles';
import type { ChipProps } from '@mui/material/Chip';

export type CustomChipProps = ChipProps & {
  round?: boolean;
};

const StyledChip = styled(MuiChip, {
  shouldForwardProp: (prop) => prop !== 'round',
})<CustomChipProps>(({ round }) => ({
  ...(round && {
    borderRadius: 500,
  }),
}));

export function CustomChip(props: CustomChipProps) {
  return <StyledChip {...props} />;
}
