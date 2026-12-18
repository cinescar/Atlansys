import { useEffect, useState } from "react"
import "./App.css"

// La API vive en el mismo servidor que la página, en el puerto 8000
const API = `http://${window.location.hostname}:8000`

// Pasa céntimos a euros SOLO para mostrarlos (el dinero siempre se guarda en céntimos)
function formatEuros(cents) {
  return (cents / 100).toLocaleString("es-ES", { style: "currency", currency: "EUR" })
}

function Movimientos() {
  const [transactions, setTransactions] = useState([])
  const [description, setDescription] = useState("")
  const [amount, setAmount] = useState("")
  const [kind, setKind] = useState("expense")
  const [error, setError] = useState("")

  function loadTransactions() {
    fetch(`${API}/transactions`)
      .then(response => response.json())
      .then(data => setTransactions(data))
  }

  // Al aparecer la página, carga los movimientos de la base de datos
  useEffect(() => {
    loadTransactions()
  }, [])

  function handleSubmit(event) {
    event.preventDefault() // evita que el formulario recargue la página
    const amountCents = Math.round(parseFloat(amount.replace(",", ".")) * 100)

    if (!description || !(amountCents > 0)) {
      setError("Pon una descripción y un importe mayor que 0")
      return
    }

    fetch(`${API}/transactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description, amount_cents: amountCents, kind }),
    })
      .then(response => {
        if (!response.ok) throw new Error("fallo")
        return response.json()
      })
      .then(() => {
        setDescription("")
        setAmount("")
        setError("")
        loadTransactions() // vuelve a pedir la lista, ya con el movimiento nuevo
      })
      .catch(() => setError("No se pudo guardar el movimiento"))
  }

  return (
    <div>
      <h1>Movimientos</h1>

      <form className="glass form" onSubmit={handleSubmit}>
        <input
          placeholder="Descripción"
          value={description}
          onChange={event => setDescription(event.target.value)}
        />
        <input
          placeholder="Importe en € (ej. 12,50)"
          value={amount}
          onChange={event => setAmount(event.target.value)}
        />
        <select value={kind} onChange={event => setKind(event.target.value)}>
          <option value="expense">Gasto</option>
          <option value="income">Ingreso</option>
        </select>
        <button type="submit">Añadir</button>
        {error && <p className="error">{error}</p>}
      </form>

      <div className="glass">
        {transactions.length === 0 && <p>Todavía no hay movimientos.</p>}
        {transactions.map(tx => (
          <div className="row" key={tx.external_id}>
            <span>{tx.description}</span>
            <span className={tx.amount_cents < 0 ? "negative" : "positive"}>
              {formatEuros(tx.amount_cents)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function Pendiente({ name }) {
  return (
    <div>
      <h1>{name}</h1>
      <div className="glass"><p>Esta pantalla llegará más adelante.</p></div>
    </div>
  )
}

function App() {
  const [page, setPage] = useState("Movimientos")
  const pages = ["Principal", "Movimientos", "Deudas y préstamos", "Chat", "Costes de IA"]

  return (
    <div className="layout">
      <nav className="glass menu">
        <h2>Atlansys</h2>
        {pages.map(name => (
          <button
            key={name}
            className={name === page ? "active" : ""}
            onClick={() => setPage(name)}
          >
            {name}
          </button>
        ))}
      </nav>

      <main>
        {page === "Movimientos" ? <Movimientos /> : <Pendiente name={page} />}
      </main>
    </div>
  )
}

export default App
