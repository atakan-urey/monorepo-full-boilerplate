type SearchData = {
  id: string
  name: string
  url: string
  icon: string
  section: string
  shortcut?: string
}

const data: SearchData[] = [
  {
    id: '1',
    name: 'Home',
    url: '/home',
    icon: 'tabler-smart-home',
    section: 'Pages'
  },
  {
    id: '2',
    name: 'About',
    url: '/about',
    icon: 'tabler-info-circle',
    section: 'Pages'
  },
  {
    id: '3',
    name: 'Login',
    url: '/login',
    icon: 'tabler-login-2',
    section: 'Auth'
  },
  {
    id: '4',
    name: 'Register',
    url: '/register',
    icon: 'tabler-user-plus',
    section: 'Auth'
  },
  {
    id: '5',
    name: 'Forgot Password',
    url: '/forgot-password',
    icon: 'tabler-lock-check',
    section: 'Auth'
  },
  {
    id: '6',
    name: 'Coming Soon',
    url: '/pages/misc/coming-soon',
    icon: 'tabler-clock-hour-3',
    section: 'Misc'
  },
  {
    id: '7',
    name: 'Under Maintenance',
    url: '/pages/misc/under-maintenance',
    icon: 'tabler-settings-cog',
    section: 'Misc'
  },
  {
    id: '8',
    name: 'Not Authorized - 401',
    url: '/pages/misc/401-not-authorized',
    icon: 'tabler-user-cancel',
    section: 'Misc'
  }
]

export default data
