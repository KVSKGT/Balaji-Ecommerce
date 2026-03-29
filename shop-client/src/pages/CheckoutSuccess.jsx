import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';

export default function CheckoutSuccess() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('token'); // PayPal's order ID from the URL
  const [status, setStatus] = useState(orderId ? 'processing' : 'error');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const capturePayment = async () => {
      try {
        const pendingDbOrderId = sessionStorage.getItem('pendingDbOrderId');
        const token = localStorage.getItem('token');
        const response = await fetch(`${import.meta.env.VITE_API_URL}/payments/capture-payment`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            paypal_order_id: orderId,
            db_order_id: pendingDbOrderId || undefined
          })
        });

        const data = await response.json().catch(() => ({}));

        if (response.ok) {
          sessionStorage.removeItem('pendingDbOrderId');
          setStatus('success');
        } else {
          setErrorMessage(data?.message || 'Payment capture failed.');
          setStatus('error');
        }
      } catch {
        setErrorMessage('Network error while confirming payment.');
        setStatus('error');
      }
    };

    if (orderId) capturePayment();
  }, [orderId]);

  return (
    <div className="max-w-md mx-auto mt-20 text-center p-8 bg-white rounded-xl shadow-lg border border-gray-100">
      {status === 'processing' && (
        <div className="animate-pulse">
          <div className="h-16 w-16 bg-yellow-100 rounded-full mx-auto mb-4 flex items-center justify-center">
             ⏳
          </div>
          <h2 className="text-2xl font-bold text-gray-800">Processing Payment...</h2>
          <p className="text-gray-500 mt-2">Please do not refresh the page.</p>
        </div>
      )}

      {status === 'success' && (
        <div>
          <div className="h-16 w-16 bg-green-100 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl">
             ✅
          </div>
          <h2 className="text-2xl font-bold text-gray-800">Payment Successful!</h2>
          <p className="text-gray-600 mt-2 mb-6">Your jewelry is being prepared. Check your email for the receipt!</p>
          <Link to="/orders" className="bg-gray-900 text-white px-6 py-2 rounded-lg hover:bg-gray-800 transition">
            View My Orders
          </Link>
        </div>
      )}

      {status === 'error' && (
        <div>
          <div className="h-16 w-16 bg-red-100 rounded-full mx-auto mb-4 flex items-center justify-center text-2xl">
             ❌
          </div>
          <h2 className="text-2xl font-bold text-red-600">Something went wrong</h2>
          <p className="text-gray-600 mt-2 mb-2">We couldn't verify your payment. Please contact support.</p>
          {errorMessage && <p className="text-sm text-red-500 mb-4">{errorMessage}</p>}
          <Link to="/cart" className="text-gray-500 underline">Return to Cart</Link>
        </div>
      )}
    </div>
  );
}