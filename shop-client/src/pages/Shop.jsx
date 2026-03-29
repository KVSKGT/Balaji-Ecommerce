import { useState, useEffect } from 'react';

export default function Shop() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addingToCart, setAddingToCart] = useState(null); // Tracks loading state for individual buttons

  // 1. Fetch all jewelry when the page loads
  // 1. Fetch all jewelry when the page loads
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL}/products`);
        const data = await response.json();

        if (!response.ok) throw new Error(data.message || 'Failed to fetch products');
        
        // --- THE BULLETPROOF FIX ---
        // Let's print exactly what the backend sent so we can see it in the console
        console.log("Raw Backend Data:", data); 

        // Smartly extract the array, regardless of how the backend formatted it
        let productsArray = [];
        if (Array.isArray(data)) {
          productsArray = data;
        } else if (data.data && Array.isArray(data.data)) {
          productsArray = data.data;
        } else if (data.products && Array.isArray(data.products)) {
          productsArray = data.products;
        } else if (data.data && data.data.products && Array.isArray(data.data.products)) {
          productsArray = data.data.products;
        }

        setProducts(productsArray); 
        // ---------------------------

      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);
  // 2. Handle adding an item to the database cart
  const handleAddToCart = async (productId) => {
    const token = localStorage.getItem('token');
    
    if (!token) {
      alert("Please log in to add items to your cart!");
      return;
    }

    setAddingToCart(productId); // Start loading spinner for this specific button

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/cart`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ product_id: productId, quantity: 1 })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to add to cart');

      alert("✨ Added to your cart!"); // A simple alert for now, we can make it a nice toast notification later!
    } catch (err) {
      alert(err.message);
    } finally {
      setAddingToCart(null); // Stop loading spinner
    }
  };

  if (loading) return <div className="text-center p-10 text-gray-500 text-lg">Loading the jewelry collection...</div>;
  if (error) return <div className="text-center p-10 text-red-500">{error}</div>;

  return (
    <div className="max-w-6xl mx-auto px-4">
      <h1 className="text-4xl font-serif text-gray-800 mb-2 text-center">Our Collection</h1>
      <p className="text-gray-500 text-center mb-10">Discover your perfect piece of elegance.</p>

      {/* Tailwind Responsive Grid: 1 column on mobile, 3 on tablets, 4 on desktop */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
        {products.map((product) => (
          <div key={product.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition-shadow duration-300 border border-gray-100 flex flex-col">
            
            {/* Product Image Placeholder */}
            <div className="h-64 bg-gray-100 flex items-center justify-center overflow-hidden relative group">
              {product.image_url ? (
                <img 
                    src={product.image_url} 
                    alt={product.name} 
                    onError={(e) => { e.target.onerror = null; e.target.src = "https://placehold.co/400x400/eeeeee/999999?text=Image+Not+Found" }}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" 
                    />
              ) : (
                <span className="text-gray-400 font-serif italic">No Image</span>
              )}
            </div>

            {/* Product Details */}
            <div className="p-5 flex flex-col flex-grow">
              <h2 className="text-lg font-bold text-gray-800 mb-1">{product.name}</h2>
              <p className="text-sm text-gray-500 mb-4 line-clamp-2">{product.description || 'A beautiful piece for any occasion.'}</p>
              
              <div className="mt-auto flex justify-between items-center">
                <span className="text-xl font-bold text-yellow-600">₹{parseFloat(product.price).toFixed(2)}</span>
                
                <button 
                  onClick={() => handleAddToCart(product.id)}
                  disabled={addingToCart === product.id || product.stock === 0}
                  className={`px-4 py-2 rounded text-sm font-semibold transition ${
                    product.stock === 0 
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                      : 'bg-gray-900 text-white hover:bg-yellow-600 shadow'
                  }`}
                >
                  {product.stock === 0 ? 'Out of Stock' : (addingToCart === product.id ? 'Adding...' : 'Add to Cart')}
                </button>
              </div>
            </div>

          </div>
        ))}
      </div>
    </div>
  );
}