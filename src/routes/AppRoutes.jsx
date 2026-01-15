import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';


import LoginPage from '../pages/Login/LoginPage';
import ClientesPage from '../pages/Clientes/ClientesPage';


const AppRoutes = () => {
  return (
    <Routes>
      {/* Login coordenador */}
      <Route path="/" element={<LoginPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/clientes" element={<ClientesPage />} />


      {/* Qualquer rota inválida redireciona para login */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
};

export default AppRoutes;
