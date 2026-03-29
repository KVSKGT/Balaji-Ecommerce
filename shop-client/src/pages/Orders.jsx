import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function Orders() {
  const [orders, setOrders] = useState([]);
  console.log("MY RAW ORDERS DATA:", orders);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchMyOrders = async () => {
      try {
        // Grab the JWT token from browser memory
        const token = localStorage.getItem('token'); 
        
        if (!token) {
          throw new Error('Please log in to view your orders.');
        }

        // Hit your Express backend using the Vite environment variable
        const response = await fetch(`${import.meta.env.VITE_API_URL}/orders/my-orders`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Failed to fetch orders');
        }

        // Save the database orders to React state
        setOrders(data.data.orders);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchMyOrders();
  }, []);

  if (loading) return <div className="text-center p-10 text-gray-500">Loading your beautiful jewelry...</div>;
  if (error) return <div className="text-center p-10 text-red-500">{error}</div>;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-serif text-gray-800 mb-8 border-b pb-4">My Order History</h1>
      
      {orders.length === 0 ? (
        <div className="text-center p-10 bg-white rounded-lg shadow-sm border border-gray-100">
          <p className="text-gray-600 mb-4">You haven't placed any orders yet.</p>
          <Link to="/shop" className="bg-yellow-600 text-white px-6 py-2 rounded shadow hover:bg-yellow-700 transition">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <div key={order.id} className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
              
              {/* Order Header */}
              <div className="bg-gray-50 px-6 py-4 border-b flex justify-between items-center">
                <div>
                  <p className="text-sm text-gray-500">Order ID: <span className="font-mono text-xs">{order.id}</span></p>
                  <p className="text-sm text-gray-500">Placed on: {new Date(order.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-800">₹{parseFloat(order.total).toFixed(2)}</p>
                  <span className={`inline-block px-3 py-1 text-xs font-semibold rounded-full mt-1 ${
                    order.status === 'PAID' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {order.status}
                  </span>
                </div>
              </div>

              {/* Order Items */}
              <div className="px-6 py-4">
                <ul className="divide-y divide-gray-100">
                  {order.OrderItems?.map((item) => (
                    <li key={item.product_id} className="py-3 flex justify-between items-center">
                      <div className="flex items-center space-x-4">
                        <div className="h-12 w-12 bg-gray-200 rounded object-cover flex items-center justify-center text-xs text-gray-400">
                          {item.Product?.image_url ? <img src={item.Product.image_url} alt="jewelry" className="h-full w-full object-cover rounded"/> : 'Img'}
                        </div>
                        <div>
                          <p className="text-gray-800 font-medium">{item.Product?.name || 'Unknown Item'}</p>
                          <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                        </div>
                      </div>
                      <p className="text-gray-600">₹{parseFloat(item.price_at_buy).toFixed(2)}</p>
                    </li>
                  ))}
                </ul>
              </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
}