import React, { useState } from 'react';
import axios from 'axios';
import api from '../../services/api';
import { useNavigate, Link } from 'react-router-dom';
import { FaRegEnvelope, FaLock, FaEye, FaEyeSlash, FaSpinner } from 'react-icons/fa';
import studioImage from '../../assets/studio.jpeg';
import { useAuth } from '../../context/AuthContext';
import './LoginPage.css';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [touched, setTouched] = useState({ email: false, password: false });
  const navigate = useNavigate();
  const { setUserFromLogin } = useAuth();

  // Validation functions
  const validateEmail = (email) => {
    if (!email) {
      return 'Email é obrigatório';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return 'Formato de email inválido';
    }
    return '';
  };

  const validatePassword = (password) => {
    if (!password) {
      return 'Senha é obrigatória';
    }
    return '';
  };

  // Handle input changes with validation
  const handleEmailChange = (e) => {
    const value = e.target.value;
    setEmail(value);
    if (touched.email) {
      setEmailError(validateEmail(value));
    }
  };

  const handlePasswordChange = (e) => {
    const value = e.target.value;
    setPassword(value);
    if (touched.password) {
      setPasswordError(validatePassword(value));
    }
  };

  // Handle field blur (when user leaves the field)
  const handleEmailBlur = () => {
    setTouched((prev) => ({ ...prev, email: true }));
    setEmailError(validateEmail(email));
  };

  const handlePasswordBlur = () => {
    setTouched((prev) => ({ ...prev, password: true }));
    setPasswordError(validatePassword(password));
  };

  // Check if form is valid
  const isFormValid = () => {
    const emailValid = !validateEmail(email);
    const passwordValid = !validatePassword(password);
    return emailValid && passwordValid;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validate all fields before submission
    const emailValidationError = validateEmail(email);
    const passwordValidationError = validatePassword(password);

    if (emailValidationError || passwordValidationError) {
      setTouched({ email: true, password: true });
      setEmailError(emailValidationError);
      setPasswordError(passwordValidationError);
      return;
    }

    setLoading(true);

    try {
      // 🔹 Envia no formato JSON
      const response = await api.post(
        '/auth/login/json',
        {
          email,
          password,
        }
      );

      const { access_token, role } = response.data;

      // Salva token
      localStorage.setItem('accessToken', access_token);

      // Salva user no contexto
      setUserFromLogin({ email, role });

      // Redireciona para página de clientes para testar o login
      navigate('/clientes', { replace: true });
      
      // TODO: Redirecionar baseado na role quando as páginas estiverem prontas
      // if (role === 'coordenador') {
      //   navigate('/dashboard/coordenador', { replace: true });
      // } else if (role === 'educador') {
      //   navigate('/dashboard/educador', { replace: true });
      // } else if (role === 'assistente') {
      //   navigate('/assistencia', { replace: true });
      // } else {
      //   setError('Tipo de usuário inválido.');
      //   localStorage.removeItem('accessToken');
      // }
    } catch (err) {
      console.error('Erro no login:', err);
      if (err.response?.status === 401) {
        setError('Email ou senha incorretos. Verifique suas credenciais.');
      } else if (err.response?.status === 404) {
        setError('Credenciais inválidas ou recurso não encontrado. Tente novamente.');
      } else if (err.response?.status === 400) {
        setError('Dados inválidos. Verifique o formato do email.');
      } else if (err.response?.status >= 500) {
        setError('Erro no servidor. Tente novamente mais tarde.');
      } else if (err.message === 'Network Error') {
        setError('Erro de conexão. Verifique sua internet e tente novamente.');
      } else {
        setError('Erro inesperado. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        {/* Lado Esquerdo - Branding */}
        <div className="login-branding">
          <div className="branding-content">
            <div className="branding-logo">
              <img src={studioImage} alt="Studio Leila Lima" className="studio-logo" />
              <h1 className="studio-name">Leila Lima</h1>
            </div>
            <h2 className="branding-title">Bem-vindo(a)!</h2>
            <p className="branding-subtitle">
              Insira suas credenciais para acessar o sistema de gestão.
            </p>
          </div>
        </div>

        {/* Lado Direito - Formulário */}
        <div className="login-form-container">
          <div className="login-form-wrapper">
            <h2 className="form-title">Entrar</h2>
            <form onSubmit={handleSubmit} className="login-form">
              {/* Email */}
              <div className="form-group">
                <label htmlFor="email">E-mail</label>
                <div className="input-wrapper">
                  <FaRegEnvelope className="input-icon" />
                  <input
                    id="email"
                    type="email"
                    placeholder="Digite seu e-mail"
                    value={email}
                    onChange={handleEmailChange}
                    onBlur={handleEmailBlur}
                    required
                    disabled={loading}
                    className={`form-input ${emailError && touched.email ? 'input-error' : ''}`}
                  />
                </div>
                {emailError && touched.email && (
                  <p className="error-message">{emailError}</p>
                )}
              </div>

              {/* Senha */}
              <div className="form-group">
                <label htmlFor="password">Senha</label>
                <div className="input-wrapper">
                  <FaLock className="input-icon" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Digite sua senha"
                    value={password}
                    onChange={handlePasswordChange}
                    onBlur={handlePasswordBlur}
                    required
                    disabled={loading}
                    className={`form-input form-input-password ${passwordError && touched.password ? 'input-error' : ''}`}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => !loading && setShowPassword(!showPassword)}
                    disabled={loading}
                  >
                    {showPassword ? (
                      <FaEyeSlash className="toggle-icon" />
                    ) : (
                      <FaEye className="toggle-icon" />
                    )}
                  </button>
                </div>
                {passwordError && touched.password && (
                  <p className="error-message">{passwordError}</p>
                )}
              </div>

              {/* Esqueci Senha */}
              <div className="forgot-password">
                <Link to="/recuperacao-senha/solicitar" className="forgot-link">
                  Esqueci minha senha
                </Link>
              </div>

              {/* Erro Geral */}
              {error && (
                <div className="error-alert">
                  <span>{error}</span>
                </div>
              )}

              {/* Botão */}
              <button
                type="submit"
                disabled={loading || !isFormValid()}
                className="submit-button"
              >
                {loading ? (
                  <>
                    <FaSpinner className="spinner" />
                    <span>Entrando...</span>
                  </>
                ) : (
                  'Entrar'
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;