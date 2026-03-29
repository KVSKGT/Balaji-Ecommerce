import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Orders from './pages/Orders';
import Shop from './pages/Shop';
import Cart from './pages/Cart';
import CheckoutSuccess from './pages/CheckoutSuccess';

function App() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      <Navbar /> 
      
      <main className="container mx-auto px-4 py-8">
        <Routes>
          {/* Home Page */}
          <Route path="/" element={<h1 className="text-3xl font-serif text-center mt-10">Welcome to Sparkle & Shine</h1>} />
          
          {/* Shop & Cart */}
          <Route path="/shop" element={<Shop />} /> 
          <Route path="/cart" element={<Cart />} /> 
          {/* Payment Callback - This is where PayPal sends the user back */}
          <Route path="/checkout-success" element={<CheckoutSuccess />} />
          <Route path="/checkout/success" element={<CheckoutSuccess />} />
          
          {/* Auth & Profile */}
          <Route path="/login" element={<h1 className="text-3xl font-serif text-center mt-10">Login Page (Coming Soon)</h1>} />
          <Route path="/orders" element={<Orders />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;