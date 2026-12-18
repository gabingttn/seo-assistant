import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import './App.css'

function App() {
  // États (inchangés) : la question tapée, la réponse reçue, le chargement
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  // Envoie la question au back et stocke la réponse (logique inchangée)
  const handleAsk = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      })
      const data = await response.json()
      setAnswer(data.answer)
    } catch (error) {
      console.error(error)
      setAnswer("Une erreur s'est produite.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    // En JSX on écrit "className" (et pas "class") pour lier le CSS
    <>
      {/* Bandeau bleu nuit en haut de page */}
      <header className="header">
        <h1>
          AdsUp Assistant<span>.</span>
        </h1>
        <p>Posez votre question, l'IA vous répond.</p>
      </header>

      <main className="main">
        {/* Carte blanche qui contient le formulaire et la réponse */}
        <div className="card">
          <div className="ask-form">
            {/* Champ contrôlé : sa valeur vient du state "question" */}
            <input
              className="ask-input"
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Votre question…"
            />
            <button className="ask-button" onClick={handleAsk} disabled={isLoading}>
              Ask
            </button>
          </div>

          {/* Affichage conditionnel : && n'affiche le bloc que si la condition est vraie */}
          {isLoading && <p className="loading">Chargement...</p>}

          {/* La div .answer porte le style des tableaux, listes et liens du Markdown */}
          {answer && (
            <div className="answer">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{answer}</ReactMarkdown>
            </div>
          )}
        </div>
      </main>
    </>
  )
}

export default App
