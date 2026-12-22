export const postCheckItems = [
  { id: 'document', url: 'https://docusign.com.document-review.co.uk/sign' },
  { id: 'oauth', url: 'https://accounts.google.com@auth-relay.net/oauth' },
  { id: 'dispute', url: 'https://p\u0430ypal.com/activity/dispute', verifyBrand: { name: 'PayPal', genuine: false } },
  { id: 'orders', url: 'https://cloud-verify.org/https://amazon.com/orders' },
  { id: 'personal', url: 'https://online.sbi.co.in/personal/login' },
  { id: 'billing', url: 'https://billing.netflix.com/account' },
] as const
