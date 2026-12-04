export const SITE_ORIGIN = 'https://alon.pixelvantage.online'
export const PARENT_URL = 'https://pixelvantage.online/'
export const HOME_TITLE = 'Alon — The next wave of Filipino music'
export const HOME_DESCRIPTION = 'Alon is an independent Filipino music platform by PixelVantage Studio. Every Filipino artist deserves to be heard.'

export const PUBLIC_PAGES: Record<string, { title: string; description: string }> = {
  '/': { title: HOME_TITLE, description: HOME_DESCRIPTION },
  '/about': { title: 'About Alon', description: 'Learn about Alon and its mission for independent Filipino music.' },
  '/artists': { title: 'For Artists', description: 'Learn how independent Filipino artists can apply to join Alon.' },
  '/listeners': { title: 'Listener Waitlist', description: 'Join the waitlist for updates on Alon’s development and launch.' },
  '/founding-artists': { title: 'Founding Artists', description: 'Explore approved, published profiles of the artists and bands who joined Alon during its founding period.' },
  '/development-updates': { title: 'Development Updates', description: 'See Alon’s development roadmap and release notes.' },
  '/faq': { title: 'Frequently Asked Questions', description: 'Find answers about Alon, artist applications and community support.' },
  '/support': { title: 'Support Alon', description: 'Learn about voluntary contributions to Alon’s development and see verified campaign progress.' },
  '/contact': { title: 'Contact and Support', description: 'Contact the Alon team about the platform, applications or privacy.' },
  '/partnerships': { title: 'Partnerships', description: 'Learn about Alon’s partnerships and how to get in touch.' },
  '/sponsorships': { title: 'Sponsorships', description: 'Find out how to send a sponsorship inquiry to Alon.' },
  '/privacy': { title: 'Privacy Policy', description: 'Read about Alon’s handling of personal information and how to send a privacy inquiry.' },
  '/terms': { title: 'Terms of Use', description: 'Read the terms for using Alon.' },
  '/cookies': { title: 'Cookie Policy', description: 'Review Alon’s browser storage inventory and consent choices.' },
  '/copyright': { title: 'Copyright and Takedown Policy', description: 'Read Alon’s copyright information and submit a complaint.' },
}

export function pageTitle(path: string, title: string) {
  return path === '/' ? title : `${title} | Alon`
}
