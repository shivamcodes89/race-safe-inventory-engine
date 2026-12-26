import { useEffect, useMemo, useState } from 'react'
import './App.css'

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api'

function formatQuantity(quantity) {
  return BigInt(quantity).toLocaleString('en-IN')
}

function ProductCard({ product }) {
  const available = BigInt(product.inventory.availableQuantity)
  const availability = available === 0n
    ? 'Out of stock'
    : available <= 5n
      ? `${formatQuantity(available)} left`
      : 'In stock'
  const initials = product.name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()

  return (
    <article className="product-card">
      <div className="product-art" aria-hidden="true">
        <span>{initials}</span>
        <span className="product-sku">{product.sku}</span>
      </div>
      <div className="product-details">
        <div className="product-heading">
          <h2>{product.name}</h2>
          <span
            className={`stock-badge ${available <= 5n ? 'stock-low' : ''}`}
            aria-label={`${availability}, ${formatQuantity(available)} available`}
          >
            <span className="stock-dot" />
            {availability}
          </span>
        </div>
        <p className="product-description">
          {product.description || 'A quality item, ready when you are.'}
        </p>
        <div className="product-footer">
          <span className="price-label">Price</span>
          <strong className="product-price">{product.price}</strong>
        </div>
      </div>
    </article>
  )
}

function App() {
  const [products, setProducts] = useState([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadProducts() {
      setStatus('loading')
      setError('')

      try {
        const response = await fetch(`${API_BASE_URL}/products`, {
          signal: controller.signal,
        })
        const body = await response.json()

        if (!response.ok) {
          throw new Error(body.error?.message || 'Could not load the catalogue.')
        }
        if (!Array.isArray(body.products)) {
          throw new Error('The catalogue response was not valid.')
        }

        setProducts(body.products)
        setStatus('ready')
      } catch (loadError) {
        if (controller.signal.aborted) return
        setError(loadError instanceof Error ? loadError.message : 'Could not load the catalogue.')
        setStatus('error')
      }
    }

    loadProducts()
    return () => controller.abort()
  }, [retryCount])

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return products

    return products.filter((product) =>
      `${product.name} ${product.sku} ${product.description}`
        .toLowerCase()
        .includes(normalizedQuery),
    )
  }, [products, query])

  return (
    <main className="storefront">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Stockroom home">
          <span className="brand-mark" aria-hidden="true">S</span>
          <span>stockroom</span>
        </a>
        <span className="topbar-note">
          <span className="live-dot" />
          Live inventory
        </span>
      </header>

      <section className="catalogue" aria-labelledby="catalogue-title">
        <div className="catalogue-intro">
          <p className="eyebrow">THE EVERYDAY EDIT</p>
          <h1 id="catalogue-title">Good things,<br />in stock.</h1>
          <p className="intro-copy">
            Thoughtful essentials, with availability updated from live stock.
          </p>
        </div>

        <div className="catalogue-toolbar">
          <label className="search-box">
            <span className="search-icon" aria-hidden="true">⌕</span>
            <span className="visually-hidden">Search products</span>
            <input
              type="search"
              placeholder="Search the catalogue"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <button
                className="clear-search"
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </label>
          <p className="result-count" aria-live="polite">
            {status === 'ready'
              ? `${visibleProducts.length} ${visibleProducts.length === 1 ? 'item' : 'items'}`
              : 'Catalogue'}
          </p>
        </div>

        {status === 'loading' && (
          <div className="catalogue-message" role="status">
            <span className="loading-spinner" />
            <p>Loading the latest products…</p>
          </div>
        )}

        {status === 'error' && (
          <div className="catalogue-message message-error" role="alert">
            <h2>Catalogue unavailable</h2>
            <p>{error}</p>
            <button type="button" className="retry-button" onClick={() => setRetryCount((count) => count + 1)}>
              Try again
            </button>
          </div>
        )}

        {status === 'ready' && visibleProducts.length > 0 && (
          <div className="product-grid">
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {status === 'ready' && visibleProducts.length === 0 && (
          <div className="catalogue-message">
            <h2>{products.length ? 'No matching products' : 'A little quiet in here'}</h2>
            <p>
              {products.length
                ? 'Try a different name or SKU.'
                : 'There are no active products in the catalogue yet.'}
            </p>
          </div>
        )}
      </section>

      <footer className="page-footer">
        <span>Stockroom</span>
        <span>Availability reflects current unreserved stock.</span>
      </footer>
    </main>
  )
}

export default App
