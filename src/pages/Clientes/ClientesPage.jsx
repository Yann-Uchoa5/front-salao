import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { FaSearch, FaTimes, FaUser, FaCalendar, FaDollarSign, FaCut, FaFlask, FaSpinner, FaPlus, FaAddressBook, FaSignOutAlt, FaSave, FaEdit } from 'react-icons/fa';
import studioImage from '../../assets/studio.jpeg';
import './ClientesPage.css';

const ClientesPage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  const [clientes, setClientes] = useState([]);
  const [clientesFiltrados, setClientesFiltrados] = useState([]);
  const [clienteSelecionada, setClienteSelecionada] = useState(null);
  const [procedimentos, setProcedimentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingProcedimentos, setLoadingProcedimentos] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [modalAberto, setModalAberto] = useState(false);
  const [error, setError] = useState('');
  const [uploadingFoto, setUploadingFoto] = useState(null); // ID da cliente que está fazendo upload
  const [fileInputRef, setFileInputRef] = useState(null);
  const [modalCriarCliente, setModalCriarCliente] = useState(false);
  const [modalCriarProcedimento, setModalCriarProcedimento] = useState(false);
  const [letraSelecionada, setLetraSelecionada] = useState('');
  const [nomeNovaCliente, setNomeNovaCliente] = useState('');
  const [criandoCliente, setCriandoCliente] = useState(false);
  const [criandoProcedimento, setCriandoProcedimento] = useState(false);
  const [erroModalCliente, setErroModalCliente] = useState('');
  const [erroModalProcedimento, setErroModalProcedimento] = useState('');
  const [editandoNomeCliente, setEditandoNomeCliente] = useState(false);
  const [nomeEditadoCliente, setNomeEditadoCliente] = useState('');
  const [salvandoNomeCliente, setSalvandoNomeCliente] = useState(false);
  const [editandoProcedimento, setEditandoProcedimento] = useState(null);
  const [salvandoProcedimento, setSalvandoProcedimento] = useState(false);
  
  // Formulário de procedimento
  const [formProcedimento, setFormProcedimento] = useState({
    data_procedimento: new Date().toISOString().split('T')[0],
    tipo_procedimento: '',
    valor_procedimento: '',
    qtd_tonalizante: '',
    observacao: '',
    corte: false
  });

  // Buscar todos os clientes
  useEffect(() => {
    buscarClientes();
  }, []);

  // Filtrar clientes quando o termo de busca mudar
  useEffect(() => {
    if (searchTerm.trim() === '') {
      setClientesFiltrados(clientes);
    } else {
      const filtrados = clientes.filter(cliente =>
        cliente.nome.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setClientesFiltrados(filtrados);
    }
  }, [searchTerm, clientes]);

  const buscarClientes = async () => {
    try {
      setLoading(true);
      setError('');
      console.log('Buscando clientes...');
      console.log('Base URL:', api.defaults.baseURL);
      
      // O backend limita a 100 registros por vez (le=100), então fazemos requisições paginadas
      let todosClientes = [];
      let skip = 0;
      const limit = 100; // Máximo permitido pelo backend
      let temMais = true;

      while (temMais) {
        const response = await api.get('/clientes/', {
          params: {
            skip: skip,
            limit: limit
          }
        });
        
        const clientesBatch = response.data || [];
        todosClientes = [...todosClientes, ...clientesBatch];
        
        // Se retornou menos que o limit, não há mais dados
        if (clientesBatch.length < limit) {
          temMais = false;
        } else {
          skip += limit;
        }
      }
      
      console.log('Total de clientes carregados:', todosClientes.length);
      
      if (Array.isArray(todosClientes)) {
        setClientes(todosClientes);
        setClientesFiltrados(todosClientes);
      } else {
        console.error('Resposta não é um array:', todosClientes);
        setError('Formato de dados inválido recebido do servidor.');
      }
    } catch (err) {
      console.error('Erro completo ao buscar clientes:', err);
      console.error('Status:', err.response?.status);
      console.error('Dados do erro:', err.response?.data);
      
      if (err.response?.status === 401) {
        setError('Sessão expirada. Faça login novamente.');
        setTimeout(() => {
          logout();
          navigate('/login');
        }, 2000);
      } else if (err.response?.status === 403) {
        setError('Você não tem permissão para acessar esta página.');
      } else if (err.response?.status === 404) {
        setError('Endpoint não encontrado. Verifique a configuração da API.');
      } else if (err.response?.status === 422) {
        const detalhes = err.response?.data?.detail;
        let mensagemErro = 'Erro de validação nos parâmetros da requisição.';
        
        if (Array.isArray(detalhes)) {
          mensagemErro = detalhes.map(d => d.msg || JSON.stringify(d)).join(', ');
        } else if (typeof detalhes === 'string') {
          mensagemErro = detalhes;
        }
        
        setError(mensagemErro);
      } else {
        setError(`Erro ao carregar clientes: ${err.response?.data?.detail || err.message || 'Erro desconhecido'}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const buscarProcedimentos = async (clienteId) => {
    try {
      setLoadingProcedimentos(true);
      setError('');
      const response = await api.get(`/clientes/${clienteId}/historico`);
      setProcedimentos(response.data.procedimentos || []);
      setClienteSelecionada(response.data);
      setModalAberto(true);
    } catch (err) {
      console.error('Erro ao buscar procedimentos:', err);
      setError(`Erro ao carregar procedimentos: ${err.response?.data?.detail || err.message || 'Erro desconhecido'}`);
    } finally {
      setLoadingProcedimentos(false);
    }
  };

  const handleClienteClick = (cliente) => {
    buscarProcedimentos(cliente.id);
  };

  const handleUploadClick = (e, cliente) => {
    e.stopPropagation(); // Previne que abra o modal
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (event) => {
      const file = event.target.files[0];
      if (file) {
        fazerUploadFoto(cliente.id, file);
      }
    };
    input.click();
  };

  const fazerUploadFoto = async (clienteId, file) => {
    try {
      setUploadingFoto(clienteId);
      setError('');

      // Validar tamanho do arquivo (5MB máximo)
      if (file.size > 5 * 1024 * 1024) {
        setError('Arquivo muito grande. Tamanho máximo: 5MB');
        setUploadingFoto(null);
        return;
      }

      // Validar tipo do arquivo
      const tiposPermitidos = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!tiposPermitidos.includes(file.type)) {
        setError('Tipo de arquivo não permitido. Use: JPG, PNG, GIF ou WEBP');
        setUploadingFoto(null);
        return;
      }

      // Criar FormData para enviar o arquivo
      const formData = new FormData();
      formData.append('file', file);

      // Fazer upload
      const response = await api.post(`/clientes/${clienteId}/foto`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // Atualizar a lista de clientes com a nova foto
      // O backend retorna o cliente atualizado com caminho_foto
      const clienteAtualizado = response.data;
      const timestamp = Date.now(); // Para forçar recarregamento da imagem

      setClientes(prevClientes => 
        prevClientes.map(cliente => 
          cliente.id === clienteId 
            ? { ...cliente, caminho_foto: clienteAtualizado.caminho_foto, fotoTimestamp: timestamp }
            : cliente
        )
      );

      setClientesFiltrados(prevClientes => 
        prevClientes.map(cliente => 
          cliente.id === clienteId 
            ? { ...cliente, caminho_foto: clienteAtualizado.caminho_foto, fotoTimestamp: timestamp }
            : cliente
        )
      );

      // Atualizar também o cliente selecionado no modal se estiver aberto
      if (clienteSelecionada && clienteSelecionada.id === clienteId) {
        setClienteSelecionada({
          ...clienteSelecionada,
          caminho_foto: clienteAtualizado.caminho_foto,
          fotoTimestamp: timestamp
        });
      }

      console.log('Foto enviada com sucesso!', clienteAtualizado);
    } catch (err) {
      console.error('Erro ao fazer upload da foto:', err);
      if (err.response?.status === 400) {
        setError(err.response.data?.detail || 'Erro ao fazer upload da foto. Verifique o arquivo.');
      } else if (err.response?.status === 404) {
        setError('Cliente não encontrado.');
      } else {
        setError(`Erro ao fazer upload: ${err.response?.data?.detail || err.message || 'Erro desconhecido'}`);
      }
    } finally {
      setUploadingFoto(null);
    }
  };

  const handleFecharModal = () => {
    setModalAberto(false);
    setClienteSelecionada(null);
    setProcedimentos([]);
  };

  const handleAbrirModalCriarCliente = (letra) => {
    setLetraSelecionada(letra);
    setNomeNovaCliente('');
    setModalCriarCliente(true);
  };

  const handleFecharModalCriarCliente = () => {
    setModalCriarCliente(false);
    setNomeNovaCliente('');
    setLetraSelecionada('');
    setErroModalCliente('');
  };

  const criarCliente = async () => {
    setErroModalCliente('');
    
    if (!nomeNovaCliente.trim()) {
      setErroModalCliente('Nome da cliente é obrigatório');
      return;
    }

    const nomeTrimmed = nomeNovaCliente.trim();
    const primeiraLetraNome = nomeTrimmed.charAt(0).toUpperCase();
    
    // Se não for letra, coloca em "#"
    const letraNome = /[A-ZÀÁÂÃÉÊÍÓÔÕÚÇ]/.test(primeiraLetraNome) ? primeiraLetraNome : '#';
    
    // Se uma letra foi selecionada (botão dentro da seção), validar
    if (letraSelecionada && letraSelecionada !== '') {
      const letraEsperada = letraSelecionada === '#' ? '#' : letraSelecionada;
      
      if (letraNome !== letraEsperada) {
        setErroModalCliente(`O nome deve começar com a letra "${letraSelecionada}". O nome "${nomeTrimmed}" começa com "${primeiraLetraNome}".`);
        return;
      }
    } else {
      // Se não há letra selecionada (botão do topo), usar a letra do nome
      setLetraSelecionada(letraNome);
    }

    try {
      setCriandoCliente(true);
      setErroModalCliente('');
      
      const response = await api.post('/clientes/', {
        nome: nomeTrimmed
      });

      // Adicionar nova cliente à lista
      const novaCliente = response.data;
      setClientes(prev => [...prev, novaCliente].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')));
      setClientesFiltrados(prev => [...prev, novaCliente].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')));

      // Fechar modal e abrir modal da cliente criada
      handleFecharModalCriarCliente();
      buscarProcedimentos(novaCliente.id);
      
    } catch (err) {
      console.error('Erro ao criar cliente:', err);
      setErroModalCliente(`Erro ao criar cliente: ${err.response?.data?.detail || err.message || 'Erro desconhecido'}`);
    } finally {
      setCriandoCliente(false);
    }
  };

  const handleAbrirModalCriarProcedimento = () => {
    setFormProcedimento({
      data_procedimento: new Date().toISOString().split('T')[0],
      tipo_procedimento: '',
      valor_procedimento: '',
      qtd_tonalizante: '',
      observacao: '',
      corte: false
    });
    setModalCriarProcedimento(true);
  };

  const handleFecharModalCriarProcedimento = () => {
    setModalCriarProcedimento(false);
    setEditandoProcedimento(null);
    setErroModalProcedimento('');
    setFormProcedimento({
      data_procedimento: new Date().toISOString().split('T')[0],
      tipo_procedimento: '',
      valor_procedimento: '',
      qtd_tonalizante: '',
      observacao: '',
      corte: false
    });
  };

  const criarProcedimento = async () => {
    if (!clienteSelecionada) return;

    setErroModalProcedimento('');

    if (!formProcedimento.tipo_procedimento.trim() || !formProcedimento.valor_procedimento) {
      setErroModalProcedimento('Tipo e valor do procedimento são obrigatórios');
      return;
    }

    try {
      setCriandoProcedimento(true);
      setErroModalProcedimento('');

      const dadosProcedimento = {
        cliente_id: clienteSelecionada.id,
        data_procedimento: formProcedimento.data_procedimento,
        tipo_procedimento: formProcedimento.tipo_procedimento.trim(),
        valor_procedimento: parseFloat(formProcedimento.valor_procedimento),
        qtd_tonalizante: formProcedimento.qtd_tonalizante ? parseFloat(formProcedimento.qtd_tonalizante) : null,
        observacao: formProcedimento.observacao.trim() || null,
        corte: formProcedimento.corte
      };

      await api.post('/procedimentos/', dadosProcedimento);

      // Atualizar lista de procedimentos
      await buscarProcedimentos(clienteSelecionada.id);
      
      handleFecharModalCriarProcedimento();
      
    } catch (err) {
      console.error('Erro ao criar procedimento:', err);
      setErroModalProcedimento(`Erro ao criar procedimento: ${err.response?.data?.detail || err.message || 'Erro desconhecido'}`);
    } finally {
      setCriandoProcedimento(false);
    }
  };

  const handleEditarNomeCliente = () => {
    if (clienteSelecionada) {
      setNomeEditadoCliente(clienteSelecionada.nome);
      setEditandoNomeCliente(true);
    }
  };

  const handleSalvarNomeCliente = async () => {
    if (!clienteSelecionada || !nomeEditadoCliente.trim()) {
      setError('Nome da cliente é obrigatório');
      return;
    }

    try {
      setSalvandoNomeCliente(true);
      setError('');

      const response = await api.put(`/clientes/${clienteSelecionada.id}`, {
        nome: nomeEditadoCliente.trim()
      });

      // Atualizar cliente na lista
      const clienteAtualizado = response.data;
      setClientes(prev => prev.map(c => c.id === clienteAtualizado.id ? clienteAtualizado : c));
      setClientesFiltrados(prev => prev.map(c => c.id === clienteAtualizado.id ? clienteAtualizado : c));
      
      // Atualizar cliente selecionado
      setClienteSelecionada(clienteAtualizado);
      setEditandoNomeCliente(false);
      
    } catch (err) {
      console.error('Erro ao atualizar nome da cliente:', err);
      setError(`Erro ao atualizar nome: ${err.response?.data?.detail || err.message || 'Erro desconhecido'}`);
    } finally {
      setSalvandoNomeCliente(false);
    }
  };

  const handleEditarProcedimento = (procedimento) => {
    setFormProcedimento({
      data_procedimento: procedimento.data_procedimento,
      tipo_procedimento: procedimento.tipo_procedimento,
      valor_procedimento: procedimento.valor_procedimento.toString(),
      qtd_tonalizante: procedimento.qtd_tonalizante ? procedimento.qtd_tonalizante.toString() : '',
      observacao: procedimento.observacao || '',
      corte: procedimento.corte || false
    });
    setEditandoProcedimento(procedimento.id);
    setModalCriarProcedimento(true);
  };

  const handleSalvarProcedimento = async () => {
    if (!clienteSelecionada || !editandoProcedimento) return;

    setErroModalProcedimento('');

    if (!formProcedimento.tipo_procedimento.trim() || !formProcedimento.valor_procedimento) {
      setErroModalProcedimento('Tipo e valor do procedimento são obrigatórios');
      return;
    }

    try {
      setSalvandoProcedimento(true);
      setErroModalProcedimento('');

      const dadosProcedimento = {
        data_procedimento: formProcedimento.data_procedimento,
        tipo_procedimento: formProcedimento.tipo_procedimento.trim(),
        valor_procedimento: parseFloat(formProcedimento.valor_procedimento),
        qtd_tonalizante: formProcedimento.qtd_tonalizante ? parseFloat(formProcedimento.qtd_tonalizante) : null,
        observacao: formProcedimento.observacao.trim() || null,
        corte: formProcedimento.corte
      };

      await api.put(`/procedimentos/${editandoProcedimento}`, dadosProcedimento);

      // Atualizar lista de procedimentos
      await buscarProcedimentos(clienteSelecionada.id);
      
      setEditandoProcedimento(null);
      handleFecharModalCriarProcedimento();
      
    } catch (err) {
      console.error('Erro ao atualizar procedimento:', err);
      setErroModalProcedimento(`Erro ao atualizar procedimento: ${err.response?.data?.detail || err.message || 'Erro desconhecido'}`);
    } finally {
      setSalvandoProcedimento(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Organizar clientes por letra inicial
  const organizarPorLetra = (clientesList) => {
    if (!Array.isArray(clientesList) || clientesList.length === 0) {
      return { organizados: {}, letrasOrdenadas: [] };
    }

    const organizados = {};
    
    clientesList.forEach(cliente => {
      if (!cliente.nome) return;
      
      const primeiraLetra = cliente.nome.charAt(0).toUpperCase();
      const letra = /[A-ZÀÁÂÃÉÊÍÓÔÕÚÇ]/.test(primeiraLetra) ? primeiraLetra : '#';
      
      if (!organizados[letra]) {
        organizados[letra] = [];
      }
      organizados[letra].push(cliente);
    });

    // Ordenar as letras
    const letrasOrdenadas = Object.keys(organizados).sort((a, b) => {
      if (a === '#') return 1;
      if (b === '#') return -1;
      return a.localeCompare(b, 'pt-BR');
    });

    // Ordenar clientes dentro de cada letra
    Object.keys(organizados).forEach(letra => {
      organizados[letra].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    });

    return { organizados, letrasOrdenadas };
  };

  const { organizados, letrasOrdenadas } = organizarPorLetra(clientesFiltrados);

  const formatarData = (dataString) => {
    if (!dataString) return 'N/A';
    try {
      const data = new Date(dataString);
      return data.toLocaleDateString('pt-BR');
    } catch {
      return dataString;
    }
  };

  const formatarMoeda = (valor) => {
    if (valor === null || valor === undefined) return 'R$ 0,00';
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(valor);
  };

  const getFotoUrl = (cliente) => {
    if (!cliente.caminho_foto) return null;
    return `${api.defaults.baseURL}/clientes/${cliente.id}/foto`;
  };

  return (
    <div className="clientes-page">
      <div className="clientes-container">
        <header className="clientes-header">
          <div className="header-logo">
            <img src={studioImage} alt="Studio" className="studio-logo" />
            <h1 className="studio-name">Leila Lima</h1>
          </div>
          <div className="user-info">
            {user && (
              <div className="user-details">
                <p className="user-email">{user.email}</p>
                <p className="user-role">{user.role}</p>
              </div>
            )}
            <button onClick={handleLogout} className="logout-btn">
              <FaSignOutAlt />
              <span>Sair</span>
            </button>
          </div>
        </header>

        {/* Barra de busca */}
        <div className="search-container">
          <div className="search-box">
            <FaSearch className="search-icon" />
            <input
              type="text"
              placeholder="Buscar cliente por nome..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="clear-search-btn"
                aria-label="Limpar busca"
              >
                <FaTimes />
              </button>
            )}
          </div>
          {clientes.length > 0 && (
            <p className="search-results">
              {clientesFiltrados.length} {clientesFiltrados.length === 1 ? 'cliente encontrado' : 'clientes encontrados'}
            </p>
          )}
        </div>

        {/* Mensagem de erro */}
        {error && (
          <div className="error-message">
            <FaTimes className="error-icon" />
            <span>{error}</span>
            <button onClick={() => setError('')} className="error-close">×</button>
          </div>
        )}

        {/* Conteúdo principal */}
        <main className="clientes-content">
          {loading ? (
            <div className="loading-container">
              <FaSpinner className="spinner" />
              <p>Carregando clientes...</p>
            </div>
          ) : letrasOrdenadas.length === 0 ? (
            <div className="empty-state">
              <FaUser className="empty-icon" />
              <h3>Nenhum cliente encontrado</h3>
              <p>
                {searchTerm 
                  ? 'Tente buscar com outro termo.' 
                  : 'Não há clientes cadastrados ainda.'}
              </p>
              {!searchTerm && (
                <button onClick={buscarClientes} className="retry-btn">
                  Atualizar
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="agenda-title-section">
                <div className="header-title">
                  <FaAddressBook className="header-icon" />
                  <h1>Agenda de Clientes</h1>
                  <button
                    className="btn-adicionar-cliente-topo"
                    onClick={() => {
                      // Abre modal sem letra específica, o usuário digita o nome e a letra é detectada automaticamente
                      setLetraSelecionada('');
                      setNomeNovaCliente('');
                      setErroModalCliente('');
                      setModalCriarCliente(true);
                    }}
                    title="Adicionar novo cliente"
                  >
                    <FaPlus />
                    <span>Adicionar Cliente</span>
                  </button>
                </div>
                <p className="subtitle">Gerencie seus clientes e visualize o histórico de procedimentos</p>
              </div>
              <div className="agenda-container">
                {letrasOrdenadas.map(letra => (
                <div key={letra} className="letra-section">
                  <div className="letra-header">
                    <h2 className="letra-title">{letra}</h2>
                    <span className="contador">{organizados[letra].length}</span>
                    <button
                      className="btn-adicionar-cliente"
                      onClick={() => handleAbrirModalCriarCliente(letra)}
                      title="Adicionar cliente"
                    >
                      <FaPlus />
                    </button>
                  </div>
                  <div className="clientes-grid">
                    {organizados[letra].map(cliente => (
                      <div
                        key={cliente.id}
                        className="cliente-card"
                        onClick={() => handleClienteClick(cliente)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleClienteClick(cliente);
                          }
                        }}
                      >
                        <div className="cliente-avatar">
                          {getFotoUrl(cliente) ? (
                            <img
                              key={`${cliente.id}-${cliente.fotoTimestamp || cliente.caminho_foto || 'no-photo'}`}
                              src={`${getFotoUrl(cliente)}${cliente.fotoTimestamp ? `?t=${cliente.fotoTimestamp}` : ''}`}
                              alt={cliente.nome}
                              onError={(e) => {
                                e.target.style.display = 'none';
                                const placeholder = e.target.nextElementSibling;
                                if (placeholder) placeholder.style.display = 'flex';
                              }}
                            />
                          ) : null}
                          <div 
                            className="avatar-placeholder" 
                            style={{ display: getFotoUrl(cliente) ? 'none' : 'flex' }}
                          >
                            {cliente.nome.charAt(0).toUpperCase()}
                          </div>
                        </div>
                        <div className="cliente-info">
                          <h3>{cliente.nome}</h3>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                ))}
              </div>
            </>
          )}
        </main>

        {/* Modal de Procedimentos */}
        {modalAberto && (
          <div className="modal-overlay" onClick={handleFecharModal}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div className="modal-title-section">
                  <div className="modal-avatar-section">
                    {getFotoUrl(clienteSelecionada) ? (
                      <img
                        key={`modal-${clienteSelecionada?.id}-${clienteSelecionada?.fotoTimestamp || clienteSelecionada?.caminho_foto || 'no-photo'}`}
                        src={`${getFotoUrl(clienteSelecionada)}${clienteSelecionada?.fotoTimestamp ? `?t=${clienteSelecionada.fotoTimestamp}` : ''}`}
                        alt={clienteSelecionada?.nome}
                        className="modal-avatar"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          const placeholder = e.target.nextElementSibling;
                          if (placeholder) placeholder.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div 
                      className="modal-avatar-placeholder" 
                      style={{ display: getFotoUrl(clienteSelecionada) ? 'none' : 'flex' }}
                    >
                      {clienteSelecionada?.nome?.charAt(0).toUpperCase()}
                    </div>
                    {uploadingFoto === clienteSelecionada?.id ? (
                      <div className="modal-upload-overlay">
                        <FaSpinner className="upload-spinner" />
                      </div>
                    ) : clienteSelecionada ? (
                      <button
                        className="modal-upload-foto-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUploadClick(e, clienteSelecionada);
                        }}
                        title="Alterar foto de perfil"
                        aria-label="Alterar foto de perfil"
                      >
                        <FaPlus />
                      </button>
                    ) : null}
                  </div>
                  <div className="modal-nome-section">
                    {editandoNomeCliente ? (
                      <div className="edit-nome-container">
                        <input
                          type="text"
                          value={nomeEditadoCliente}
                          onChange={(e) => setNomeEditadoCliente(e.target.value)}
                          className="edit-nome-input"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleSalvarNomeCliente();
                            } else if (e.key === 'Escape') {
                              setEditandoNomeCliente(false);
                            }
                          }}
                        />
                        <button
                          className="icon-btn-save"
                          onClick={handleSalvarNomeCliente}
                          disabled={salvandoNomeCliente}
                          title="Salvar"
                        >
                          {salvandoNomeCliente ? <FaSpinner className="spinner" /> : <FaSave />}
                        </button>
                        <button
                          className="icon-btn-cancel"
                          onClick={() => setEditandoNomeCliente(false)}
                          title="Cancelar"
                        >
                          <FaTimes />
                        </button>
                      </div>
                    ) : (
                      <div className="nome-with-edit">
                        <h2>{clienteSelecionada?.nome}</h2>
                        <FaEdit
                          className="icon-edit"
                          onClick={handleEditarNomeCliente}
                          title="Editar nome"
                        />
                      </div>
                    )}
                    {procedimentos.length > 0 && (
                      <p className="modal-subtitle">
                        {procedimentos.length} {procedimentos.length === 1 ? 'procedimento registrado' : 'procedimentos registrados'}
                      </p>
                    )}
                  </div>
                </div>
                <button 
                  className="modal-close-btn" 
                  onClick={handleFecharModal}
                  aria-label="Fechar modal"
                >
                  <FaTimes />
                </button>
              </div>

              <div className="modal-body">
                <div className="modal-actions">
                  <button
                    className="btn-adicionar-procedimento"
                    onClick={handleAbrirModalCriarProcedimento}
                  >
                    <FaPlus />
                    <span>Adicionar Procedimento</span>
                  </button>
                </div>
                {loadingProcedimentos ? (
                  <div className="loading-container">
                    <FaSpinner className="spinner" />
                    <p>Carregando procedimentos...</p>
                  </div>
                ) : procedimentos.length === 0 ? (
                  <div className="empty-state">
                    <FaCalendar className="empty-icon" />
                    <h3>Nenhum procedimento registrado</h3>
                    <p>Esta cliente ainda não possui procedimentos cadastrados.</p>
                  </div>
                ) : (
                  <div className="procedimentos-list">
                    {procedimentos.map(procedimento => (
                      <div key={procedimento.id} className="procedimento-card">
                        <div className="procedimento-header">
                          <div className="procedimento-data">
                            <FaCalendar className="icon" />
                            <span>{formatarData(procedimento.data_procedimento)}</span>
                          </div>
                          <div className="procedimento-header-right">
                            <div className="procedimento-valor">
                              <FaDollarSign className="icon" />
                              <span>{formatarMoeda(procedimento.valor_procedimento)}</span>
                            </div>
                            <FaEdit
                              className="icon-edit-procedimento"
                              onClick={() => handleEditarProcedimento(procedimento)}
                              title="Editar procedimento"
                            />
                          </div>
                        </div>
                        
                        <div className="procedimento-body">
                          <div className="procedimento-tipo">
                            <strong>Tipo:</strong> {procedimento.tipo_procedimento}
                          </div>
                          
                          <div className="procedimento-detalhes">
                            {procedimento.qtd_tonalizante && (
                              <div className="procedimento-detalhe">
                                <FaFlask className="icon" />
                                <span>Tonalizante: {procedimento.qtd_tonalizante}ml</span>
                              </div>
                            )}
                            
                            {procedimento.corte && (
                              <div className="procedimento-detalhe corte-badge">
                                <FaCut className="icon" />
                                <span>Corte realizado</span>
                              </div>
                            )}
                          </div>
                          
                          {procedimento.observacao && (
                            <div className="procedimento-observacao">
                              <strong>Observações:</strong>
                              <p>{procedimento.observacao}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Modal Criar Cliente */}
        {modalCriarCliente && (
          <div className="modal-overlay" onClick={handleFecharModalCriarCliente}>
            <div className="modal-content modal-form" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>{letraSelecionada && letraSelecionada !== '' ? `Nova Cliente - Letra ${letraSelecionada}` : 'Nova Cliente'}</h2>
                <button className="modal-close-btn" onClick={handleFecharModalCriarCliente}>
                  <FaTimes />
                </button>
              </div>
              <div className="modal-body">
                {erroModalCliente && (
                  <div className="error-message-modal">
                    <FaTimes className="error-icon" />
                    <span>{erroModalCliente}</span>
                  </div>
                )}
                <form onSubmit={(e) => { e.preventDefault(); criarCliente(); }}>
                  <div className="form-group">
                    <label htmlFor="nome-cliente">Nome da Cliente *</label>
                    <input
                      id="nome-cliente"
                      type="text"
                      value={nomeNovaCliente}
                      onChange={(e) => {
                        setNomeNovaCliente(e.target.value);
                        setErroModalCliente('');
                      }}
                      placeholder="Digite o nome da cliente"
                      required
                      autoFocus
                    />
                    {letraSelecionada && letraSelecionada !== '' && (
                      <p className="form-hint">O nome deve começar com a letra "{letraSelecionada}"</p>
                    )}
                    {(!letraSelecionada || letraSelecionada === '') && (
                      <p className="form-hint">Digite o nome da cliente. A letra será detectada automaticamente.</p>
                    )}
                  </div>
                  <div className="form-actions">
                    <button type="button" onClick={handleFecharModalCriarCliente} className="btn-cancelar">
                      Cancelar
                    </button>
                    <button type="submit" className="btn-salvar" disabled={criandoCliente}>
                      {criandoCliente ? <FaSpinner className="spinner" /> : <FaSave />}
                      <span>{criandoCliente ? 'Criando...' : 'Criar'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Modal Criar Procedimento */}
        {modalCriarProcedimento && clienteSelecionada && (
          <div className="modal-overlay" onClick={handleFecharModalCriarProcedimento}>
            <div className="modal-content modal-form" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>{editandoProcedimento ? 'Editar Procedimento' : 'Novo Procedimento'} - {clienteSelecionada.nome}</h2>
                <button className="modal-close-btn" onClick={handleFecharModalCriarProcedimento}>
                  <FaTimes />
                </button>
              </div>
              <div className="modal-body">
                {erroModalProcedimento && (
                  <div className="error-message-modal">
                    <FaTimes className="error-icon" />
                    <span>{erroModalProcedimento}</span>
                  </div>
                )}
                <form onSubmit={(e) => { 
                  e.preventDefault(); 
                  if (editandoProcedimento) {
                    handleSalvarProcedimento();
                  } else {
                    criarProcedimento();
                  }
                }}>
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="data-procedimento">Data *</label>
                      <input
                        id="data-procedimento"
                        type="date"
                        value={formProcedimento.data_procedimento}
                        onChange={(e) => setFormProcedimento({...formProcedimento, data_procedimento: e.target.value})}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="tipo-procedimento">Tipo de Procedimento *</label>
                      <input
                        id="tipo-procedimento"
                        type="text"
                        value={formProcedimento.tipo_procedimento}
                        onChange={(e) => setFormProcedimento({...formProcedimento, tipo_procedimento: e.target.value})}
                        placeholder="Ex: Coloração, Alisamento..."
                        required
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="valor-procedimento">Valor (R$) *</label>
                      <input
                        id="valor-procedimento"
                        type="number"
                        step="0.01"
                        min="0"
                        value={formProcedimento.valor_procedimento}
                        onChange={(e) => setFormProcedimento({...formProcedimento, valor_procedimento: e.target.value})}
                        placeholder="0.00"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="qtd-tonalizante">Quantidade Tonalizante (ml)</label>
                      <input
                        id="qtd-tonalizante"
                        type="number"
                        step="0.1"
                        min="0"
                        value={formProcedimento.qtd_tonalizante}
                        onChange={(e) => setFormProcedimento({...formProcedimento, qtd_tonalizante: e.target.value})}
                        placeholder="Opcional"
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label htmlFor="observacao">Observações</label>
                    <textarea
                      id="observacao"
                      value={formProcedimento.observacao}
                      onChange={(e) => setFormProcedimento({...formProcedimento, observacao: e.target.value})}
                      placeholder="Observações sobre o procedimento..."
                      rows="3"
                    />
                  </div>
                  <div className="form-group checkbox-group">
                    <label>
                      <input
                        type="checkbox"
                        checked={formProcedimento.corte}
                        onChange={(e) => setFormProcedimento({...formProcedimento, corte: e.target.checked})}
                      />
                      <span>Corte realizado</span>
                    </label>
                  </div>
                  <div className="form-actions">
                    <button type="button" onClick={handleFecharModalCriarProcedimento} className="btn-cancelar">
                      Cancelar
                    </button>
                    <button type="submit" className="btn-salvar" disabled={criandoProcedimento || salvandoProcedimento}>
                      {(criandoProcedimento || salvandoProcedimento) ? <FaSpinner className="spinner" /> : <FaSave />}
                      <span>{(criandoProcedimento || salvandoProcedimento) ? (editandoProcedimento ? 'Salvando...' : 'Criando...') : (editandoProcedimento ? 'Salvar' : 'Criar')}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClientesPage;
