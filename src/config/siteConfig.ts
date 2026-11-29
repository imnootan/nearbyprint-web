export const siteConfig = {
  brandName: 'NearbyPrint',
  domain: 'https://nearbyprint.in',
  tagline: 'Print from anywhere in the shop. Zero cables. Zero Wi-Fi passwords.',
  creator: {
    name: 'Nootan Kumar',
    role: 'Creator & Lead Developer',
    email: 'imnootan@gmail.com',
    githubUrl: 'https://github.com/imnootan',
    githubHandle: '@imnootan',
    instagramHandle: '@withnootan',
    instagramUrl: 'https://instagram.com/withnootan',
  },
  github: {
    repoOwner: 'imnootan',
    repoName: 'nearbyprint',
    releasesApiUrl: 'https://api.github.com/repos/imnootan/nearbyprint/releases/latest',
    releasesPageUrl: 'https://github.com/imnootan/nearbyprint/releases/latest',
    fallbackVersion: 'v1.4.0',
    fallbackWindowsUrl: 'https://github.com/imnootan/nearbyprint/releases/latest',
    fallbackMacUrl: 'https://github.com/imnootan/nearbyprint/releases/latest',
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
