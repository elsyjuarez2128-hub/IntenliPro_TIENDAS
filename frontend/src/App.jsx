import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Login from './pages/Login.jsx';
import Catalogo from './pages/Catalogo.jsx';
import Carrito from './pages/Carrito.jsx';
import Pago from './pages/Pago.jsx';
import Comprobante from './pages/Comprobante.jsx';
import Dashboard from './pages/Dashboard.jsx';
import MiCuenta from './pages/MiCuenta.jsx';

export default function App() {
  return (
    <>
      <Navbar />
      <main className="contenedor">
        <Routes>
          <Route path="/" element={<Catalogo />} />
          <Route path="/login" element={<Login />} />
          <Route path="/carrito" element={<Carrito />} />
          <Route path="/pago" element={<ProtectedRoute><Pago /></ProtectedRoute>} />
          <Route path="/comprobante/:id" element={<ProtectedRoute><Comprobante /></ProtectedRoute>} />
          <Route path="/cuenta" element={<ProtectedRoute><MiCuenta /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute rol="admin"><Dashboard /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
