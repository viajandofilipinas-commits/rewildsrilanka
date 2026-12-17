import crypto from 'node:crypto';

function md5Upper(value) {
  return crypto.createHash('md5').update(String(value)).digest('hex').toUpperCase();
}

export function getPayHereConfig() {
  const merchantId = (process.env.PAYHERE_MERCHANT_ID || '').trim();
  const merchantSecret = (process.env.PAYHERE_MERCHANT_SECRET || '').trim();
  const sandbox = String(process.env.PAYHERE_SANDBOX || 'true').toLowerCase() !== 'false';

  return {
    configured: Boolean(merchantId && merchantSecret),
    merchantId,
    merchantSecret,
    sandbox,
    checkoutUrl: sandbox
      ? 'https://sandbox.payhere.lk/pay/checkout'
      : 'https://www.payhere.lk/pay/checkout',
  };
}

export function generatePayHereCheckoutHash({ merchantId, orderId, amount, currency, merchantSecret }) {
  const formattedAmount = Number(amount).toFixed(2);
  const hashedSecret = md5Upper(merchantSecret);
  return md5Upper(`${merchantId}${orderId}${formattedAmount}${currency}${hashedSecret}`);
}

export function verifyPayHereNotifySignature({
  merchant_id,
  order_id,
  payhere_amount,
  payhere_currency,
  status_code,
  md5sig,
  merchantSecret,
}) {
  if (!merchant_id || !order_id || !payhere_amount || !payhere_currency || !status_code || !md5sig) {
    return false;
  }
  const hashedSecret = md5Upper(merchantSecret);
  const localSig = md5Upper(
    `${merchant_id}${order_id}${payhere_amount}${payhere_currency}${status_code}${hashedSecret}`
  );

  const a = Buffer.from(localSig, 'utf8');
  const b = Buffer.from(String(md5sig).toUpperCase(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

