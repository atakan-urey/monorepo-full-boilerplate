// Next Imports
import Link from 'next/link'

// Third-party Imports
import classnames from 'classnames'

type DefaultSuggestionsType = {
  sectionLabel: string
  items: {
    label: string
    href: string
    icon?: string
  }[]
}

const defaultSuggestions: DefaultSuggestionsType[] = [
  {
    sectionLabel: 'Popular Searches',
    items: [
      {
        label: 'Home',
        href: '/home',
        icon: 'tabler-smart-home'
      },
      {
        label: 'About',
        href: '/about',
        icon: 'tabler-info-circle'
      }
    ]
  },
  {
    sectionLabel: 'Pages',
    items: [
      {
        label: 'Login',
        href: '/login',
        icon: 'tabler-login-2'
      },
      {
        label: 'Register',
        href: '/register',
        icon: 'tabler-user-plus'
      },
      {
        label: 'Forgot Password',
        href: '/forgot-password',
        icon: 'tabler-lock-check'
      },
      {
        label: 'Coming Soon',
        href: '/pages/misc/coming-soon',
        icon: 'tabler-clock-hour-3'
      }
    ]
  }
]

const DefaultSuggestions = ({ setOpen }: { setOpen: (value: boolean) => void }) => {
  return (
    <div className='flex grow flex-wrap gap-x-[48px] gap-y-8 plb-14 pli-16 overflow-y-auto overflow-x-hidden bs-full'>
      {defaultSuggestions.map((section, index) => (
        <div
          key={index}
          className='flex flex-col justify-center overflow-x-hidden gap-4 basis-full sm:basis-[calc((100%-3rem)/2)]'
        >
          <p className='text-xs leading-[1.16667] uppercase text-textDisabled tracking-[0.8px]'>
            {section.sectionLabel}
          </p>
          <ul className='flex flex-col gap-4'>
            {section.items.map((item, i) => (
              <li key={i} className='flex'>
                <Link
                  href={item.href}
                  className='flex items-center overflow-x-hidden cursor-pointer gap-2 hover:text-primary focus-visible:text-primary focus-visible:outline-0'
                  onClick={() => setOpen(false)}
                >
                  {item.icon && <i className={classnames(item.icon, 'flex text-xl shrink-0')} />}
                  <p className='text-[15px] leading-[1.4667] truncate'>{item.label}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

export default DefaultSuggestions
