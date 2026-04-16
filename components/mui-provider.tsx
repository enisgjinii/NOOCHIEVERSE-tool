'use client'

import { CssBaseline, ThemeProvider, createTheme } from '@mui/material'
import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter'
import { ReactNode, useMemo } from 'react'

type MuiProviderProps = {
  children: ReactNode
}

export function MuiProvider({ children }: MuiProviderProps) {
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: 'light',
          primary: {
            main: '#0b0b0b',
            contrastText: '#ffffff',
          },
          text: {
            primary: '#0b0b0b',
            secondary: '#4a4a4a',
          },
          divider: '#141414',
          background: {
            default: '#ffffff',
            paper: '#ffffff',
          },
        },
        shape: {
          borderRadius: 4,
        },
        typography: {
          fontFamily: 'var(--font-agrandir), Arial, sans-serif',
          fontWeightRegular: 500,
          fontWeightMedium: 600,
          fontWeightBold: 700,
          button: {
            textTransform: 'uppercase',
            letterSpacing: 0,
            fontWeight: 600,
          },
        },
        components: {
          MuiPaper: {
            styleOverrides: {
              root: {
                border: '1px solid #000000',
                boxShadow: 'none',
              },
            },
          },
          MuiCard: {
            styleOverrides: {
              root: {
                border: '1px solid #000000',
                boxShadow: 'none',
              },
            },
          },
          MuiButton: {
            styleOverrides: {
              root: {
                borderWidth: '1px !important',
                borderStyle: 'solid',
                borderColor: '#000000',
                borderRadius: 4,
              },
            },
          },
          MuiChip: {
            styleOverrides: {
              root: {
                border: '1px solid #000000',
                borderRadius: 4,
              },
            },
          },
          MuiIconButton: {
            styleOverrides: {
              root: {
                borderRadius: 4,
              },
            },
          },
          MuiFab: {
            styleOverrides: {
              root: {
                borderRadius: 6,
              },
            },
          },
          MuiToggleButton: {
            styleOverrides: {
              root: {
                borderRadius: 4,
              },
            },
          },
        },
      }),
    []
  )

  return (
    <AppRouterCacheProvider>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </AppRouterCacheProvider>
  )
}
