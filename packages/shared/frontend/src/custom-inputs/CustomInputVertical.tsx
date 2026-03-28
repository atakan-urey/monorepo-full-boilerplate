import Grid from '@mui/material/Grid';
import Radio from '@mui/material/Radio';
import Checkbox from '@mui/material/Checkbox';
import Typography from '@mui/material/Typography';
import { styled } from '@mui/material/styles';

import type { CustomInputVerticalProps } from './types';

const Root = styled('div', {
  name: 'MuiCustomInputVertical',
  slot: 'Root',
})(({ theme }) => ({
  display: 'flex',
  blockSize: '100%',
  cursor: 'pointer',
  position: 'relative',
  alignItems: 'center',
  gap: theme.spacing(2),
  flexDirection: 'column',
  padding: theme.spacing(4),
  borderRadius: 'var(--mui-shape-borderRadius)',
  border: '1px solid var(--mui-palette-customColors-inputBorder)',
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
  '&.active > svg, &.active > i': {
    color: 'var(--mui-palette-primary-main) !important',
  },
  '&.radio-only .MuiRadio-root': {
    marginTop: theme.spacing(-2),
  },
  '&.checkbox-only .MuiCheckbox-root': {
    marginTop: theme.spacing(-2),
  },
}));

const Title = styled(Typography, {
  name: 'MuiCustomInputVertical',
  slot: 'Title',
})(({ theme }) => ({
  fontWeight: theme.typography.fontWeightMedium,
  color: 'var(--mui-palette-text-primary) !important',
}));

const Content = styled(Typography, {
  name: 'MuiCustomInputVertical',
  slot: 'Content',
})(({ theme }) => ({
  ...theme.typography.body2,
  textAlign: 'center',
}));

const RadioInput = styled(Radio, {
  name: 'MuiCustomInputVertical',
  slot: 'Input',
})(({ theme }) => ({
  marginBottom: theme.spacing(-2),
}));

const CheckboxInput = styled(Checkbox, {
  name: 'MuiCustomInputVertical',
  slot: 'Input',
})(({ theme }) => ({
  marginBottom: theme.spacing(-2),
}));

export function CustomInputVertical(props: CustomInputVerticalProps) {
  const { type, data, name, selected, gridProps, handleChange, color = 'primary' } = props;

  const { title, value, content, asset } = data;

  if (!data) {
    return null;
  }

  const isActive = type === 'radio' ? selected === value : selected.includes(value);
  const isInputOnly = !asset && !title && !content;

  const classNames = [
    isActive ? 'active' : '',
    type === 'radio' && isInputOnly ? 'radio-only' : '',
    type === 'checkbox' && isInputOnly ? 'checkbox-only' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Grid {...gridProps}>
      <Root
        onClick={() => handleChange(value)}
        className={classNames || undefined}
      >
        {asset ?? null}
        {title ? (typeof title === 'string' ? <Title>{title}</Title> : title) : null}
        {content ? (typeof content === 'string' ? <Content>{content}</Content> : content) : null}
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
      </Root>
    </Grid>
  );
}
