import './App.css'
import { useState } from 'react'

function App() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');

  const handleAsk = async () => {
    try {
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
  }

  return (
    <>
      <h1>Assistant SEO</h1>
      <input value={question} onChange={(e) => setQuestion(e.target.value)}></input>
      <button onClick={handleAsk}>Ask</button>
      <p>{answer}</p>
    </>
  )
}

export default App
