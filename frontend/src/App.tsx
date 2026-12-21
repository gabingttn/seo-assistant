import { useState, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import './App.css'

type Message = {
  role: 'user' | 'assistant';
  content: string;
}

type Website = {
  id: number;
  name: string;
  url: string
}

function App() {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [websitesList, setWebsitesList] = useState<Website[]>([]);
  const [websiteId, setWebsiteId] = useState<number | null>(null);
  useEffect(() => {
    const loadWebsites = async () => {
      try {
        const response = await fetch('/websites');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data = await response.json();
        setWebsitesList(data.websites);
        if (data.websites.length > 0) {
          setWebsiteId(data.websites[0].id);
        }
      } catch (error) {
        console.error(error)
        setError('Could not load the websites');
      }
    };
    loadWebsites();
  }, []);

  // Envoie la question au back et stocke la réponse (logique inchangée)
  const handleAsk = async () => {
    setIsLoading(true)
    setError(null);
    const newMessages: Message[] = [...messages, { role: 'user', content: question }]
    setMessages(newMessages);
    setQuestion('');
    try {
      const response = await fetch('/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages, websiteId }),
      })

      if (!response.ok) {
        throw new Error(`Answer status : ${response.status}`);
      }

      const data = await response.json();
      setMessages([...newMessages, { role: 'assistant', content: data.answer }]);
    } catch (error) {
      console.error(error)
      setMessages(messages)
      setQuestion(question)
      setError('Oops, something went wrong! Try again');
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); // sinon le navigateur recharge la page
    handleAsk();
  };

  const handleWebsiteChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (messages.length > 0) {
      const ok = window.confirm('Changing the website is gonna erase the conversation. Change anyways ?');
      if (!ok) return; //
    }
    setWebsiteId(Number(e.target.value));
    setMessages([]);
    setError(null);
  };

  return (
    <>
      <header className="header">
        <h1>
          AdsUp Assistant<span>.</span>
        </h1>
        <p>Posez votre question, l'IA vous répond.</p>
      </header>

      <main className="main">
        <div className="card">
          <div className="website-select">
            <label htmlFor="website">Site</label>
            <select
              id="website"
              value={websiteId ?? ''}
              onChange={handleWebsiteChange}
              disabled={isLoading || websitesList.length === 0}
            >
              {websitesList.map((website) => (
                <option key={website.id} value={website.id}>{website.name}</option>
              ))}
            </select>
          </div>
          <div className='thread'>
            {messages.map((message, index) => (
              <div className={`message ${message.role} answer`} key={index}>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
              </div>
            ))}
          </div>
          {isLoading && <p className="loading">Chargement...</p>}
          {error && <p className="error">{error}</p>}
          <form className="ask-form" onSubmit={handleSubmit}>
            <input
              className="ask-input"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Votre question…"
            />
            <button className="ask-button" type="submit" disabled={isLoading || question.trim() === "" || !websiteId}>
              Ask
            </button>
          </form>



        </div>
      </main>
    </>
  )
}

export default App
