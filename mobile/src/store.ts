import { endConnection, fetchProducts, finishTransaction, getAvailablePurchases, initConnection, purchaseErrorListener, purchaseUpdatedListener, requestPurchase, type Purchase } from 'react-native-iap';

/**
 * Google Play's own payments. One thing is for sale: the data export, bought once and kept. The price is set in Play Console.
 * Play itself says who owns it, and the file only ever holds the buyer's own logs, so there is no server check.
 */
export const EXPORT = 'data_export';
export type Bought = 'done' | 'pending' | 'cancelled' | 'failed';

/** Google refunds a purchase the app doesn't confirm within three days. */
const confirm = async (p: Purchase) => {
  if (!('isAcknowledgedAndroid' in p) || !p.isAcknowledgedAndroid) await finishTransaction({ purchase: p, isConsumable: false });
};

/** Whether it is bought on this Google account, and what it costs there. No price: the store has nothing to sell. */
export async function exportOffer(): Promise<{ state: 'owned' | 'pending' | 'open'; price: string | null }> {
  await initConnection();
  const mine = (await getAvailablePurchases()).find(p => p.productId === EXPORT);
  if (mine?.purchaseState === 'purchased') {
    // Owned either way; an unconfirmed one is tried again the next time the window opens.
    await confirm(mine).catch(() => undefined);
    return { state: 'owned', price: null };
  }
  if (mine?.purchaseState === 'pending') return { state: 'pending', price: null };
  const products = await fetchProducts({ skus: [EXPORT], type: 'in-app' });
  return { state: 'open', price: products?.find(p => p.id === EXPORT)?.displayPrice ?? null };
}

/** Opens Google's payment window and waits for its answer. */
export function buyExport(): Promise<Bought> {
  return new Promise(resolve => {
    const done = (r: Bought) => {
      bought.remove();
      failed.remove();
      resolve(r);
    };
    const bought = purchaseUpdatedListener(p => {
      if (p.productId !== EXPORT) return;
      if (p.purchaseState === 'pending') return done('pending');
      if (p.purchaseState !== 'purchased') return done('failed');
      confirm(p).catch(() => undefined).then(() => done('done'));
    });
    const answer = (code?: string) => {
      if (code === 'already-owned') return exportOffer().then(o => done(o.state === 'owned' ? 'done' : 'failed'), () => done('failed'));
      done(code === 'user-cancelled' ? 'cancelled' : code === 'pending' ? 'pending' : 'failed');
    };
    const failed = purchaseErrorListener(e => { answer(e.code); });
    requestPurchase({ type: 'in-app', request: { google: { skus: [EXPORT] } } }).catch(e => answer(e?.code));
  });
}

export const closeStore = () => endConnection().catch(() => undefined);
