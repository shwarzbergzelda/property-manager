import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import Properties from './pages/Properties';
import Tenants from './pages/Tenants';
import Maintenance from './pages/Maintenance';
import Inspections from './pages/Inspections';
import WorkOrders from './pages/WorkOrders';
import Contact from './pages/Contact';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <div className="app-layout">
        <aside className="sidebar">
          <div className="sidebar-logo">
            <span>🏠</span>
            <span>PropManager</span>
          </div>
          <nav>
            <NavLink to="/" end>Properties</NavLink>
            <NavLink to="/tenants">Tenants</NavLink>
            <NavLink to="/maintenance">Maintenance</NavLink>
            <NavLink to="/inspections">Inspections</NavLink>
            <NavLink to="/workorders">Work Orders</NavLink>
            <NavLink to="/contact">Contact</NavLink>
          </nav>
        </aside>
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Properties />} />
            <Route path="/tenants" element={<Tenants />} />
            <Route path="/maintenance" element={<Maintenance />} />
            <Route path="/inspections" element={<Inspections />} />
            <Route path="/workorders" element={<WorkOrders />} />
            <Route path="/contact" element={<Contact />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;