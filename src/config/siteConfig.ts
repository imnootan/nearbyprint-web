export const siteConfig = {
  brandName: 'NearbyPrint',
  domain: 'https://nearbyprint.in',
  tagline: 'Print from anywhere in the shop. Zero cables. Zero Wi-Fi passwords.',
  creator: {
    name: 'Nootan Kumar',
    role: 'Creator & Lead Developer',
    email: 'imnootan@outlook.in',
    githubUrl: 'https://github.com/imnootan',
    githubHandle: '@imnootan',
    instagramHandle: '@imnootan',
    instagramUrl: 'https://instagram.com/imnootan',
  },
  support: {
    upiId: 'nootan@ybl',
    qrImagePath: '/donate-qr.png',
  },
  github: {
    repoOwner: 'imnootan',
    repoName: 'nearbyprint-web',
    releasesApiUrl: 'https://api.github.com/repos/imnootan/nearbyprint-web/releases/latest',
    releasesPageUrl: 'https://github.com/imnootan/nearbyprint-web/releases/latest',
    fallbackVersion: 'v0.2.0',
    fallbackWindowsUrl: 'https://github.com/imnootan/nearbyprint-web/releases/latest',
    fallbackMacUrl: 'https://github.com/imnootan/nearbyprint-web/releases/latest',
  },
  adsense: {
    // Replace with your approved AdSense publisher ID (e.g. 'ca-pub-1234567890123456')
    clientId: '',
    defaultSlot: '0000000000',
  },
} as const

export function navigateTo(path: string) {
  if (typeof window === 'undefined') return
  if (window.location.pathname + window.location.search === path) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  window.history.pushState({}, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const DEFAULT_ADMIN_EMAILS = ['menootankumar@gmail.com']

function parseAdminEmails(): string[] {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
  const raw = env?.VITE_ADMIN_EMAILS
  if (!raw || !raw.trim()) {
    return DEFAULT_ADMIN_EMAILS
  }
  const parsed = raw
    .split(',')
    .map(email => email.trim().toLowerCase())
    .filter(Boolean)
  return parsed.length > 0 ? parsed : DEFAULT_ADMIN_EMAILS
}

export const ADMIN_EMAILS: string[] = parseAdminEmails()

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false
  return ADMIN_EMAILS.includes(email.trim().toLowerCase())
}
