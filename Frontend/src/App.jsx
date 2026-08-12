import React, { useState, useEffect } from 'react';
import './App.css';

const API_URL = 'http://localhost:7000/api';

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isAdminRegister, setIsAdminRegister] = useState(false);
  const [adminCode, setAdminCode] = useState('');

  const [text, setText] = useState('');
  const [stats, setStats] = useState({ words: 0, chars: 0, vowels: 0 });
  const [history, setHistory] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState('');

  const clearAuthFields = () => {
    setUsername('');
    setEmail('');
    setPassword('');
    setIsAdminRegister(false);
    setAdminCode('');
  };

  const clearAnalysis = () => {
    setText('');
    setStats({ words: 0, chars: 0, vowels: 0 });
    setHistory([]);
  };

  useEffect(() => {
    if (currentUser) {
      clearAnalysis();
      if (currentUser.role === 'admin') {
        fetchUsers();
      } else {
        fetchHistory(currentUser.id);
      }
    } else {
      clearAuthFields();
      clearAnalysis();
    }
  }, [currentUser]);

  const handleRegister = async () => {
    try {
      const res = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          email,
          password,
          adminCode: isAdminRegister ? adminCode : ''
        })
      });
      const data = await res.json();
      if (res.ok) {
        alert('Compte créé avec succès ! Vous pouvez à présent vous connecter.');
        clearAuthFields();
      } else {
        alert(data.error);
      }
    } catch {
      alert('Erreur réseau');
    }
  };

  const handleLogin = async () => {
    try {
      const res = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: username || email, password })
      });
      const data = await res.json();
      if (res.ok) {
        setCurrentUser(data.user);
        localStorage.setItem('user', JSON.stringify(data.user));
      } else {
        alert(data.error);
      }
    } catch {
      alert('Erreur réseau');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('user');
  };

  const handleAnalyze = async () => {
    if (!text.trim()) return;

    try {
      const response = await fetch(`${API_URL}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, user_id: currentUser.id })
      });

      const data = await response.json();
      if (response.ok) {
        setStats({
          words: data.words,
          chars: data.characters,
          vowels: data.vowels
        });

        const targetUser = (currentUser.role === 'admin' && selectedUserId) ? selectedUserId : currentUser.id;
        fetchHistory(targetUser);
      } else {
        alert(data.error);
      }
    } catch {
      alert('Erreur de communication avec le serveur.');
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch(`${API_URL}/users?requesterId=${currentUser.id}`);
      if (!res.ok) return;
      const users = await res.json();
      setUsersList(users);
      if (users.length > 0) {
        setSelectedUserId(users[0].id);
        fetchHistory(users[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchHistory = async (userId) => {
    try {
      const res = await fetch(`${API_URL}/history/${userId}?requesterId=${currentUser.id}`);
      if (!res.ok) {
        setHistory([]);
        return;
      }
      const data = await res.json();
      setHistory(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditHistory = async (item) => {
    const newText = prompt('Modifier le texte', item.text);
    if (!newText || newText.trim() === '') return;

    try {
      const resp = await fetch(`${API_URL}/history/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: newText, requesterId: currentUser.id })
      });
      if (resp.ok) {
        const targetUser = (currentUser.role === 'admin' && selectedUserId) ? selectedUserId : currentUser.id;
        fetchHistory(targetUser);
      } else {
        alert('Échec mise à jour');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteHistory = async (id) => {
    if (!window.confirm('Supprimer cette entrée ?')) return;
    try {
      const resp = await fetch(`${API_URL}/history/${id}?requesterId=${currentUser.id}`, {
        method: 'DELETE'
      });
      if (resp.ok) {
        const targetUser = (currentUser.role === 'admin' && selectedUserId) ? selectedUserId : currentUser.id;
        fetchHistory(targetUser);
      } else {
        alert('Échec suppression');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleTextChange = (e) => {
    const val = e.target.value;
    setText(val);
    if (val.trim() === '') {
      setStats({ words: 0, chars: 0, vowels: 0 });
    }
  };

  return (
    <div className="container">
      {!currentUser ? (
        <div id="auth-section">
          <h1>Authentification</h1>
          <div className="auth-box">
            <input
              type="text"
              placeholder="Nom d'utilisateur"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="off"
            />
            <input
              type="email"
              placeholder="Email (requis pour l'inscription)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="off"
            />
            <input
              type="password"
              placeholder="Mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="off"
            />

            <div style={{ display: 'flex', flexDirection: 'column-reverse', alignItems: 'center', gap: '0.5rem', margin: '0.5rem 0' }}>
              <input
                type="checkbox"
                id="admin-checkbox"
                checked={isAdminRegister}
                onChange={(e) => setIsAdminRegister(e.target.checked)}
              />
              <label htmlFor="admin-checkbox" style={{ margin: 0, textAlign: 'center' }}>
                S'inscrire en tant qu'admin
              </label>
            </div>

            {isAdminRegister && (
              <input
                type="text"
                placeholder="Code admin"
                value={adminCode}
                onChange={(e) => setAdminCode(e.target.value)}
                style={{ marginTop: '0.5rem' }}
                autoComplete="off"
              />
            )}

            <button onClick={handleLogin}>Se connecter</button>
            <button className="btn-secondary" onClick={handleRegister}>
              S'inscrire
            </button>
          </div>
        </div>
      ) : (
        <div id="app-section">
          <div className="user-header">
            <div>
              <strong>{currentUser.username}</strong>
              <br />
              <small style={{ color: '#64748b' }}>
                {currentUser.email} {currentUser.role ? `— ${currentUser.role}` : ''}
              </small>
            </div>
            <button
              className="btn-secondary"
              onClick={handleLogout}
              style={{ width: 'auto', margin: 0, padding: '0.4rem 0.8rem' }}
            >
              Déconnexion
            </button>
          </div>

          <h1>Analyseur de Texte</h1>
          <textarea
            placeholder="Saisissez ou collez votre texte ici..."
            value={text}
            onChange={handleTextChange}
            autoComplete="off"
          />
          <button onClick={handleAnalyze} disabled={!text.trim()}>
            Analyser le texte
          </button>

          <div className="results">
            <div className="stat-box">
              <span className="stat-number">{stats.words}</span>
              <span className="stat-label">Mots</span>
            </div>
            <div className="stat-box">
              <span className="stat-number">{stats.chars}</span>
              <span className="stat-label">Caractères</span>
            </div>
            <div className="stat-box">
              <span className="stat-number">{stats.vowels}</span>
              <span className="stat-label">Voyelles</span>
            </div>
          </div>

          <div className="history-section">
            <h2>Mon Historique</h2>

            {currentUser.role === 'admin' && (
              <div style={{ marginBottom: '1rem' }}>
                <label htmlFor="user-select">Voir l'historique de : </label>
                <select
                  id="user-select"
                  value={selectedUserId}
                  onChange={(e) => {
                    setSelectedUserId(e.target.value);
                    fetchHistory(e.target.value);
                  }}
                >
                  {usersList.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.username} ({u.email})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div id="history-list">
              {history.map((item) => {
                const canEdit = currentUser.role === 'admin' || currentUser.id === item.user_id;
                return (
                  <div key={item.id} className="history-item">
                    <strong>
                      "{item.text.length > 40 ? `${item.text.substring(0, 40)}...` : item.text}"
                    </strong>
                    <br />
                    📊 Mots: {item.word_count} | Caractères: {item.char_count} | Voyelles: {item.vowel_count}
                    <small>📅 {new Date(item.created_at).toLocaleString('fr-FR')}</small>
                    {canEdit && (
                      <div style={{ marginTop: '0.5rem' }}>
                        <button
                          style={{ width: 'auto', marginRight: '0.5rem', padding: '0.2rem 0.5rem' }}
                          onClick={() => handleEditHistory(item)}
                        >
                          Modifier
                        </button>
                        <button
                          className="btn-secondary"
                          style={{ width: 'auto', padding: '0.2rem 0.5rem' }}
                          onClick={() => handleDeleteHistory(item.id)}
                        >
                          Supprimer
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}