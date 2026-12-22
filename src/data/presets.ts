export const preCheckItems = [
  { id: 'google', url: 'https://accounts.google.com.security-check.net/verify' },
  { id: 'paypal', url: 'https://paypal.com@account-update.co/login' },
  { id: 'apple', url: 'https://support.apple.com/en-us/billing' },
] as const

export const presets = [
  { label: 'Clean Login', url: preCheckItems[2].url },
  { label: 'Subdomain Spoof', url: 'https://accounts.google.com.amp.tinyurl.com/signin' },
  { label: '@ Userinfo Trap', url: 'https://facebook.com@evil-login.net/auth' },
  { label: 'Lookalike Homograph', url: 'https://p\u0430ypal.com/verify' },
  { label: 'Path Mimicry', url: 'https://evil-login.net/https://google.com/login' },
] as const
