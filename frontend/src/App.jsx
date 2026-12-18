import { useEffect, useState } from "react"
import "./App.css"
 
// La API vive en el mismo servidor que la página, en el puerto 8000
const API = `http://${window.location.hostname}:8000`
 
// Pasa céntimos a euros SOLO para mostrarlos (el dinero siempre se guarda en céntimos)
function formatEuros(cents) {
  return (cents / 100).toLocaleString("es-ES", { style: "currency", currency: "EUR" })
}
 
// Fecha de hoy en formato AAAA-MM-DD (el que usa el campo de fecha)
function todayISO() {
  return new Date().toLocaleDateString("sv-SE")
}
 
// Mes en formato AAAA-MM (por ejemplo "2026-12")
function currentMonth() {
  return todayISO().slice(0, 7)
}
 
// Mueve un mes hacia delante (+1) o hacia atrás (-1)
function shiftMonth(month, delta) {
  const [year, m] = month.split("-").map(Number)
  const d = new Date(year, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}
 
function monthLabel(month) {
  const [year, m] = month.split("-").map(Number)
  const label = new Date(year, m - 1, 1).toLocaleDateString("es-ES", { month: "long", year: "numeric" })
  return label.charAt(0).toUpperCase() + label.slice(1) // "diciembre de 2026" -> "Diciembre de 2026"
}
 
function formatDate(isoDate) {
  const date = new Date(isoDate)
  if (isNaN(date)) return ""
  return date.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })
}
 
/* ---------- Iconos (SVG sencillos) ---------- */
function Icon({ name }) {
  const paths = {
    home: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
    list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
    debt: "M12 2v20M17 6.5C16 5 14.2 4.5 12 4.5c-2.8 0-4.5 1.3-4.5 3.2 0 4.8 9.5 2.2 9.5 7 0 2-1.9 3.3-5 3.3-2.3 0-4.2-.7-5.2-2.3",
    chat: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z",
    chip: "M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3M6 5h12a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM9 9h6v6H9z",
  }
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}
 
/* ---------- Pantalla: Movimientos ---------- */
function Movimientos() {
  const [transactions, setTransactions] = useState([])
  const [description, setDescription] = useState("")
  const [amount, setAmount] = useState("")
  const [kind, setKind] = useState("expense")
  const [date, setDate] = useState(todayISO())
  const [month, setMonth] = useState(currentMonth())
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
 
    if (!description || !(amountCents > 0) || !date) {
      setError("Pon una descripción, un importe mayor que 0 y una fecha")
      return
    }
 
    fetch(`${API}/transactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        description,
        amount_cents: amountCents,
        kind,
        occurred_at: `${date}T12:00:00+00:00`, // fecha del pago, a mediodía para evitar cambios de día
      }),
    })
      .then(response => {
        if (!response.ok) throw new Error("fallo")
        return response.json()
      })
      .then(() => {
        setDescription("")
        setAmount("")
        setDate(todayISO())
        setError("")
        loadTransactions() // vuelve a pedir la lista, ya con el movimiento nuevo
      })
      .catch(() => setError("No se pudo guardar el movimiento"))
  }
 
  // Solo los del mes elegido, más recientes primero
  const sorted = transactions
    .filter(tx => String(tx.occurred_at).slice(0, 7) === month)
    .sort((a, b) => String(b.occurred_at).localeCompare(String(a.occurred_at)))
 
  return (
    <div>
      <header className="page-header">
        <h1>Movimientos</h1>
        <p className="subtitle">Todos tus ingresos y gastos en un solo lugar</p>
      </header>
 
      <form className="glass form" onSubmit={handleSubmit}>
        <h3 className="card-title">Nuevo movimiento</h3>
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
        <input type="date" value={date} onChange={event => setDate(event.target.value)} />
        <select value={kind} onChange={event => setKind(event.target.value)}>
          <option value="expense">Gasto</option>
          <option value="income">Ingreso</option>
        </select>
        <button type="submit">Añadir</button>
        {error && <p className="error">{error}</p>}
      </form>
 
      <section className="glass">
        <div className="card-head">
          <div>
            <h3 className="card-title">Historial</h3>
            <span className="count">{sorted.length} movimientos</span>
          </div>
          <div className="month-nav">
            <button type="button" aria-label="Mes anterior" onClick={() => setMonth(shiftMonth(month, -1))}>‹</button>
            <span className="month-label">{monthLabel(month)}</span>
            <button
              type="button"
              aria-label="Mes siguiente"
              disabled={month >= currentMonth()}
              onClick={() => setMonth(shiftMonth(month, 1))}
            >›</button>
          </div>
        </div>
 
        {sorted.length === 0 && (
          <p className="empty">No hay movimientos en este mes.</p>
        )}
 
        {sorted.map(tx => (
          <div className="row" key={tx.external_id}>
            <div className="avatar">{tx.description.charAt(0).toUpperCase()}</div>
            <div className="row-main">
              <span className="row-title">{tx.description}</span>
              <span className="row-sub">{formatDate(tx.occurred_at)}</span>
            </div>
            <span className={tx.amount_cents < 0 ? "amount negative" : "amount positive"}>
              {tx.amount_cents > 0 ? "+" : ""}{formatEuros(tx.amount_cents)}
            </span>
          </div>
        ))}
      </section>
    </div>
  )
}
 
function Pendiente({ name }) {
  return (
    <div>
      <header className="page-header">
        <h1>{name}</h1>
        <p className="subtitle">Esta pantalla llegará más adelante</p>
      </header>
    </div>
  )
}
 
/* ---------- App: menú + pantalla activa ---------- */
function App() {
  const [page, setPage] = useState("Movimientos")
  const pages = [
    { name: "Principal", icon: "home" },
    { name: "Movimientos", icon: "list" },
    { name: "Deudas y préstamos", icon: "debt" },
    { name: "Chat", icon: "chat" },
    { name: "Costes de IA", icon: "chip" },
  ]
 
  return (
    <div className="layout">
      <nav className="glass menu">
        <div className="brand">
          <div className="logo">A</div>
          <span>Atlansys</span>
        </div>
        {pages.map(item => (
          <button
            key={item.name}
            className={item.name === page ? "active" : ""}
            onClick={() => setPage(item.name)}
          >
            <Icon name={item.icon} />
            {item.name}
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
 