import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function Cart() {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  // 1. Fetch the user's cart from the database
  useEffect(() => {
    const fetchCart = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Please log in to view your cart.');
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/cart`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();

        if (!response.ok) throw new Error(data.message || 'Failed to fetch cart');
        
        console.log("Verified Backend Data:", data); 

        // TARGETED FIX: Accessing the array from data.data.cart
        const cartArray = data.data?.cart || [];
        setCartItems(cartArray);

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchCart();
  }, []);

  // 2. Calculate the total price
  const cartTotal = cartItems.reduce((total, item) => {
    // Reaching into the nested Product object provided by your Sequelize join
    const price = item.Product?.price || 0;
    return total + (price * item.quantity);
  }, 0);

  // 3. PayPal Checkout function
  const handleCheckout = async () => {
    setIsCheckingOut(true);
    try {
      const token = localStorage.getItem('token');
      
      const response = await fetch(`${import.meta.env.VITE_API_URL}/payments/create-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ items: cartItems }) 
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to initialize checkout');

      if (data.approval_url) {
        if (data.dbOrderId) {
          sessionStorage.setItem('pendingDbOrderId', data.dbOrderId);
        }
        window.location.href = data.approval_url;
      } else {
        throw new Error("No PayPal approval URL returned from server.");
      }

    } catch (err) {
      alert("Checkout Error: " + err.message);
      setIsCheckingOut(false);
    }
  };

  if (loading) return <div className="text-center p-10 text-gray-500">Loading your cart...</div>;
  if (error) return <div className="text-center p-10 text-red-500">{error}</div>;

  return (
    <div className="max-w-4xl mx-auto px-4">
      <h1 className="text-3xl font-serif text-gray-800 mb-8 border-b pb-4">Your Shopping Cart</h1>

      {cartItems.length === 0 ? (
        <div className="text-center p-10 bg-white rounded-lg shadow-sm border border-gray-100">
          <p className="text-gray-600 mb-4">Your cart is completely empty.</p>
          <Link to="/shop" className="bg-yellow-600 text-white px-6 py-2 rounded shadow hover:bg-yellow-700 transition">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Cart Items List */}
          <div className="md:col-span-2 space-y-4">
            {cartItems.map((item, index) => {
              // Extracting product info from the Sequelize join
              const product = item.Product || {};
              const name = product.name || "Jewelry Item";
              const price = product.price || 0;

              return (
                <div key={item.id || index} className="flex items-center justify-between bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                  <div className="flex items-center space-x-4">
                    <div className="h-16 w-16 bg-gray-100 rounded flex items-center justify-center overflow-hidden">
                      <img 
                        src={product.image_url} 
                        alt={name} 
                        className="h-full w-full object-cover"
                        onError={(e) => { e.target.src = "https://placehold.co/100x100?text=Jewelry" }} 
                      />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-800">{name}</h3>
                      <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                    </div>
                  </div>
                  <div className="font-bold text-gray-800">
                    ₹{parseFloat(price * item.quantity).toFixed(2)}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Checkout Summary Box */}
          <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 h-fit">
            <h2 className="text-xl font-bold text-gray-800 mb-4">Order Summary</h2>
            <div className="flex justify-between mb-2 text-gray-600">
              <span>Subtotal</span>
              <span>₹{cartTotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between mb-4 text-gray-600">
              <span>Shipping</span>
              <span className="text-green-600 font-semibold">Free</span>
            </div>
            <div className="border-t border-gray-300 my-4"></div>
            <div className="flex justify-between mb-6 text-lg font-bold text-gray-800">
              <span>Total</span>
              <span>₹{cartTotal.toFixed(2)}</span>
            </div>

            <button 
              onClick={handleCheckout}
              disabled={isCheckingOut}
              className={`w-full py-3 rounded text-white font-bold transition shadow-md flex justify-center items-center ${
                isCheckingOut ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {isCheckingOut ? 'Connecting to PayPal...' : 'Checkout with PayPal'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}