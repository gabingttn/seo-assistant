import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import './App.css'

type Message = {
  role: 'user' | 'assistant';
  content: string;
}

function App() {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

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
        body: JSON.stringify({ messages: newMessages }),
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
          <div className='thread'>
            {messages.map((message, index) => (
              <div className={`message ${message.role} answer`} key={index}>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
              </div>
            ))}
          </div>
          {isLoading && <p className="loading">Chargement...</p>}
          {error && <p className="error">{error}</p>}
          <div className="ask-form">
            <input
              className="ask-input"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Votre question…"
            />
            <button className="ask-button" onClick={handleAsk} disabled={isLoading || question.trim() === ""}>
              Ask
            </button>
          </div>



        </div>
      </main>
    </>
  )
}

export default App
