import { Link } from 'react-router-dom';

export default function Navbar() {
  // We check if the token exists to decide whether to show "Logout" or "Login"
  const isAuthenticated = !!localStorage.getItem('token');

  const handleLogout = () => {
    // 1. Destroy the token
    localStorage.removeItem('token');
    // 2. Force a hard reload to the home page so the UI updates and clears the user data
    window.location.href = '/';
  };

  return (
    <nav className="bg-white shadow-md sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        
        {/* Logo / Brand */}
        <Link to="/" className="text-2xl font-serif text-yellow-600 font-bold tracking-wider">
          Sparkle & Shine
        </Link>

        {/* Navigation Links */}
        <div className="space-x-6 text-gray-700 font-medium flex items-center">
          <Link to="/shop" className="hover:text-yellow-600 transition">Shop</Link>
          <Link to="/cart" className="hover:text-yellow-600 transition flex items-center gap-1">
            {/* A simple cart icon using SVG */}
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
            </svg>
            Cart
          </Link>

          {/* Conditional Auth Rendering */}
          {isAuthenticated ? (
            <>
              <Link to="/orders" className="hover:text-yellow-600 transition">My Orders</Link>
              <button
                onClick={handleLogout}
                className="bg-gray-100 text-gray-800 px-4 py-2 rounded hover:bg-gray-200 transition text-sm font-semibold"
              >
                Logout
              </button>
            </>
          ) : (
            <Link to="/login" className="bg-yellow-600 text-white px-5 py-2 rounded shadow hover:bg-yellow-700 transition text-sm font-semibold">
              Login
            </Link>
          )}
        </div>

      </div>
    </nav>
  );
}