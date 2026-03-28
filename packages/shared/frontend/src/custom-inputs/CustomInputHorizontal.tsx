import Grid from '@mui/material/Grid';
import Radio from '@mui/material/Radio';
import Checkbox from '@mui/material/Checkbox';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import { styled } from '@mui/material/styles';

import type { CustomInputHorizontalProps } from './types';

const Root = styled('div', {
  name: 'MuiCustomInputHorizontal',
  slot: 'Root',
})(({ theme }) => ({
  blockSize: '100%',
  display: 'flex',
  gap: theme.spacing(1),
  borderRadius: 'var(--mui-shape-borderRadius)',
  cursor: 'pointer',
  position: 'relative',
  alignItems: 'flex-start',
  border: '1px solid var(--mui-palette-customColors-inputBorder)',
  padding: theme.spacing(4),
  color: 'var(--mui-palette-text-primary)',
  transition: theme.transitions.create(['border-color'], {
    duration: theme.transitions.duration.shorter,
  }),

  '&:hover': {
    borderColor: 'var(--mui-palette-action-active)',
  },
  '&.active': {
    borderColor: 'var(--mui-palette-primary-main)',
  },
  '&.active i, &.active svg': {
    color: 'var(--mui-palette-primary-main) !important',
  },
}));

const Title = styled(Typography, {
  name: 'MuiCustomInputHorizontal',
  slot: 'Title',
})(({ theme }) => ({
  fontWeight: theme.typography.fontWeightMedium,
  color: 'var(--mui-palette-text-primary) !important',
}));

const Meta = styled(Typography, {
  name: 'MuiCustomInputHorizontal',
  slot: 'Meta',
})(({ theme }) => ({
  ...theme.typography.body2,
  color: 'var(--mui-palette-text-disabled) !important',
}));

const Content = styled(Typography, {
  name: 'MuiCustomInputHorizontal',
  slot: 'Content',
})(({ theme }) => ({
  ...theme.typography.body2,
}));

const RadioInput = styled(Radio, {
  name: 'MuiCustomInputHorizontal',
  slot: 'Input',
})(({ theme }) => ({
  marginBlockStart: theme.spacing(-0.25),
  marginInlineStart: theme.spacing(-0.25),
}));

const CheckboxInput = styled(Checkbox, {
  name: 'MuiCustomInputHorizontal',
  slot: 'Input',
})(({ theme }) => ({
  marginBlockStart: theme.spacing(-0.25),
  marginInlineStart: theme.spacing(-0.25),
}));

export function CustomInputHorizontal(props: CustomInputHorizontalProps) {
  const { type, data, name, selected, gridProps, handleChange, color = 'primary' } = props;

  const { meta, title, value, content } = data;

  const isActive = type === 'radio' ? selected === value : selected.includes(value);

  const renderData = () => {
    if (meta && title && content) {
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', blockSize: '100%', inlineSize: '100%', gap: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', inlineSize: '100%', marginBlockStart: 1.5 }}>
            {typeof title === 'string' ? <Title>{title}</Title> : title}
            {typeof meta === 'string' ? <Meta>{meta}</Meta> : meta}
          </Box>
          {typeof content === 'string' ? <Content>{content}</Content> : content}
        </Box>
      );
    } else if (meta && title && !content) {
      return (
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', inlineSize: '100%', marginBlockStart: 1.5 }}>
          {typeof title === 'string' ? <Title>{title}</Title> : title}
          {typeof meta === 'string' ? <Meta>{meta}</Meta> : meta}
        </Box>
      );
    } else if (!meta && title && content) {
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', blockSize: '100%', gap: 1, marginBlockStart: 1.5 }}>
          {typeof title === 'string' ? <Title>{title}</Title> : title}
          {typeof content === 'string' ? <Content>{content}</Content> : content}
        </Box>
      );
    } else if (!meta && !title && content) {
      return typeof content === 'string' ? <Content sx={{ marginBlockStart: 1.5 }}>{content}</Content> : content;
    } else if (!meta && title && !content) {
      return typeof title === 'string' ? <Title sx={{ marginBlockStart: 1.5 }}>{title}</Title> : title;
    } else {
      return null;
    }
  };

  if (!data) {
    return null;
  }

  return (
    <Grid {...gridProps}>
      <Root
        onClick={() => handleChange(value)}
        className={isActive ? 'active' : undefined}
      >
        {type === 'radio' ? (
          <RadioInput
            name={name}
            color={color}
            value={value}
            onChange={handleChange}
            checked={selected === value}
          />
        ) : (
          <CheckboxInput
            color={color}
            name={`${name}-${value}`}
            checked={selected.includes(value)}
            onChange={() => handleChange(value)}
          />
        )}
        {renderData()}
      </Root>
    </Grid>
  );
}
