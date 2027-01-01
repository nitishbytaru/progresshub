jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
require('./node_modules/@react-native-google-signin/google-signin/jest/build/jest/setup.js');
// Google Play's payments, with nothing for sale.
jest.mock('react-native-iap', () => ({
  initConnection: jest.fn(async () => true), endConnection: jest.fn(async () => true), fetchProducts: jest.fn(async () => []), getAvailablePurchases: jest.fn(async () => []),
  finishTransaction: jest.fn(async () => undefined), requestPurchase: jest.fn(async () => null), purchaseUpdatedListener: jest.fn(() => ({ remove() {} })), purchaseErrorListener: jest.fn(() => ({ remove() {} })),
}));
