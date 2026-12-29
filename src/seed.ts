import { DEFAULT_RULES, type Product, type Settings } from './lib'

/** Used only for the split second before the real data arrives from the server. */
export const SETTINGS_FALLBACK: Settings = {
  shop: 'SR Commercial Kitchen & Hotel Equipments', tagline: 'Commercial kitchen & bakery equipment', phone: '9447445595', city: 'Malappuram',
  gstin: '32FHDPR0183N1Z2', upi: '', address: 'Kuttooli Road, Kizhuparamba, Malappuram 673639', autoAssign: true, rr: 0, waNumber: '8848445595', ads: [],
  startTime: '09:30', lateAfter: '09:45', officeLat: '', terms: '', state: 'Kerala', stateCode: '32', radius: 150, rules: DEFAULT_RULES,
  bank: { name: 'Canara Bank', account: '125007600094', ifsc: 'CNRB0001496', branch: 'Vattilapara' },
  warranty: 'We provide 3 years support for this equipment (includes 1 year free warranty. Extended support up to 3 years is available through AMC/Extended warranty as per terms and conditions)',
}
export const PRODUCTS_FALLBACK: Product[] = []
