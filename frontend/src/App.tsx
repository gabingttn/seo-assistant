import './App.css';
import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

function App() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleAsk = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/ask', {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question })
      })

      if (!response.ok) {
        throw new Error(`Answer status : ${response.status}`);
      }

      const result = await response.json();

      setAnswer(result.answer);
    }
    catch (error) {
      setAnswer('Oops, something went wrong!!')
      console.error(error);
    }
    finally{
      setIsLoading(false);
    }
  }

  return (
    <>
      <h1>Assistant SEO</h1>
      <input value={question} onChange={(e) => setQuestion(e.target.value)}></input>
      <button onClick={handleAsk} disabled={isLoading}>Ask</button>
      <p>{isLoading && 'Chargement...'}</p>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{answer}</ReactMarkdown>
    </>
  )
}

export default App
