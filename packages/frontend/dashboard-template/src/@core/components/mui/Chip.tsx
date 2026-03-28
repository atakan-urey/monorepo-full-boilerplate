'use client'

// React Imports
import React from 'react'

// MUI Imports
import MuiChip from '@mui/material/Chip'
import { styled } from '@mui/material'
import type { ChipProps } from '@mui/material/Chip'

export type CustomChipProps = ChipProps & {
  round?: boolean
}

const Chip = styled(MuiChip)<CustomChipProps>(({ round }) => {
  return {
    ...(round && {
      borderRadius: 500
    })
  }
})

const CustomChip = (props: CustomChipProps) => <Chip {...props} />

export default CustomChip
