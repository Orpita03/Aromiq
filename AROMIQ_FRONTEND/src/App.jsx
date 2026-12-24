import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Search, Menu, X, ArrowRight, ArrowUpRight, ArrowLeft,
  Plus, Trash2, ShoppingBag, Minus, ShoppingCart, CheckCircle2,
  Truck, Package, MapPin, Clock, XCircle, Heart, Home as HomeIcon,
  Compass, User, Edit3, Sparkles
} from 'lucide-react'

const FRAGRANCE_FAMILIES = ['Amber', 'Woody', 'Gourmand', 'Fresh', 'Floral', 'Spicy', 'Sweet']
const OCCASIONS = ['Daily', 'Office', 'Date Night', 'Evening', 'Summer']

const ORDER_STATUSES = [
  'Pending', 'Confirmed', 'Processing', 'Shipped',
  'Out for Delivery', 'Delivered', 'Cancelled'
]

const PAYMENT_STATUSES = [
  'Pay on delivery', 'Awaiting manual verification', 'Paid', 'Refunded'
]

function formatMoney(amount) {
  return `৳ ${Number(amount || 0).toLocaleString('en-BD')}`
}

function getInitials(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(word => word[0])
    .join('')
    .slice(0, 3)
    .toUpperCase()
}

function loadFromStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) : fallback
  } catch {
    return fallback
  }
}

async function readJson(res) {
  try {
    return await res.json()
  } catch {
    return {}
  }
}

// match score for discover page
function getMatchPercent(perfume, filters) {
  let checks = 0
  let score = 0

  if (filters.accords.length > 0) {
    checks += 2
    const perfumeNotes = (perfume.notes || []).map(n => String(n).trim().toLowerCase())
    const matched = filters.accords.filter(a => perfumeNotes.includes(a.toLowerCase())).length
    score += (matched / filters.accords.length) * 2
  }

  if (filters.occasion && filters.occasion !== 'Any Occasion') {
    checks += 1
    if (String(perfume.occasion || '').toLowerCase() === filters.occasion.toLowerCase()) score += 1
  }

  if (filters.style && filters.style !== 'Any Style') {
    checks += 1
    if (String(perfume.family || '').toLowerCase() === filters.style.toLowerCase()) score += 1
  }

  if (filters.longLasting) {
    checks += 1
    if ((perfume.longevity || 4) >= 4) score += 1
  }

  if (filters.strongProjection) {
    checks += 1
    if ((perfume.projection || 4) >= 4) score += 1
  }

  if (checks === 0) {
    return Math.min(98, 72 + (perfume.longevity || 4) * 3 + (perfume.projection || 4) * 2)
  }

  return Math.round((score / checks) * 100)
}

// Header & layout

function Header({ cartCount, favCount, user, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="header">
      <Link className="logo" to="/" onClick={closeMenu}>
        <span className="logo-main">AROMIQ</span>
        <small className="logo-sub">FIND YOUR SIGNATURE</small>
      </Link>

      <div className="mobile-top-actions">
        <Link to="/favourites" className="mobile-icon-btn" aria-label="Favourites" onClick={closeMenu}>
          <Heart size={19} />
          {favCount > 0 && <span className="mini-dot">{favCount}</span>}
        </Link>
        <button
          className="mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>

      <nav className={menuOpen ? 'nav open' : 'nav'}>
        <NavLink to="/" end onClick={closeMenu}>Home</NavLink>
        <NavLink to="/discover" onClick={closeMenu}>Discover</NavLink>
        <NavLink to="/catalogue" onClick={closeMenu}>Explore</NavLink>
        <NavLink to="/track" onClick={closeMenu}>Track order</NavLink>
        {user?.role === 'customer' && <NavLink to="/my-orders" onClick={closeMenu}>My orders</NavLink>}
        {user?.role === 'admin' && <NavLink to="/admin" onClick={closeMenu}>Admin</NavLink>}

        <NavLink className="icon-nav-pill" to="/favourites" onClick={closeMenu}>
          <Heart size={14} /> Favourites
          {favCount > 0 && <span className="nav-badge">{favCount}</span>}
        </NavLink>

        <NavLink className="icon-nav-pill cart-nav" to="/cart" onClick={closeMenu}>
          <ShoppingBag size={14} /> Cart
          <span className="cart-count">{cartCount}</span>
        </NavLink>

        {user ? (
          <>
            <span className="nav-user">
              {user.name || (user.role === 'admin' ? 'Admin' : user.email)}
            </span>
            <button
              className="nav-cta nav-button"
              onClick={() => { closeMenu(); onLogout() }}
            >
              Sign out
            </button>
          </>
        ) : (
          <NavLink className="nav-cta" to="/login" onClick={closeMenu}>Log in</NavLink>
        )}
      </nav>
    </header>
  )
}

// mobile bottom nav
function MobileBottomNav({ cartCount, user }) {
  const accountPath = user?.role === 'admin'
    ? '/admin'
    : user?.role === 'customer'
      ? '/my-orders'
      : '/login'

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
      <NavLink to="/" end>
        <HomeIcon size={19} />
        <span>Home</span>
      </NavLink>
      <NavLink to="/discover">
        <Compass size={19} />
        <span>Discover</span>
      </NavLink>
      <NavLink to="/catalogue">
        <Search size={19} />
        <span>Explore</span>
      </NavLink>
      <NavLink to="/cart" className="mobile-cart-link">
        <ShoppingBag size={19} />
        {cartCount > 0 && <span className="mobile-cart-badge">{cartCount}</span>}
        <span>Cart</span>
      </NavLink>
      <NavLink to={accountPath}>
        <User size={19} />
        <span>{user ? 'Account' : 'Log in'}</span>
      </NavLink>
    </nav>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <b>AROMIQ<span>.</span></b>
      <p>Find the fragrance that feels like you.</p>
      <small>© 2026 AROMIQ. Student project demonstration.</small>
    </footer>
  )
}

function PerfumeCard({ perfume, onAddToCart, cart = [], favourites = [], onToggleFavourite, matchPercent = null }) {
  const existing = cart.find(item => String(item.id) === String(perfume.id))
  const quantityInCart = existing ? existing.quantity : 0
  const isFav = favourites.includes(String(perfume.id))

  return (
    <article className="perfume-card">
      <div className={perfume.image ? 'perfume-photo has-photo' : 'perfume-photo'}>
        <Link to={`/perfume/${perfume.id}`} className="photo-link">
          {perfume.image ? (
            <img src={perfume.image} alt={perfume.name} />
          ) : (
            <div className="bottle">
              <span>{getInitials(perfume.name)}</span>
            </div>
          )}
        </Link>

        <button
          type="button"
          className={isFav ? 'fav-heart active' : 'fav-heart'}
          onClick={() => onToggleFavourite(perfume.id)}
          aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
        >
          <Heart size={16} fill={isFav ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="card-body">
        <small className="card-brand">{perfume.brand} · {perfume.family}</small>
        <h3>
          <Link to={`/perfume/${perfume.id}`}>{perfume.name}</Link>
        </h3>
        <p className="card-desc">{perfume.description}</p>
        <div className="card-price">Price: <strong>{formatMoney(perfume.price)}</strong></div>

        <div className="note-pills">
          {(perfume.notes || []).slice(0, 4).map(note => (
            <span className="note-pill" key={note}>{note}</span>
          ))}
        </div>

        <div className="card-footer-row">
          {matchPercent !== null ? (
            <span className="match-score">{matchPercent}% Match</span>
          ) : (
            <span className="card-occasion">{perfume.occasion || 'Daily'}</span>
          )}
          <Link className="details-link-btn" to={`/perfume/${perfume.id}`}>Details</Link>
        </div>

        <button className="add-cart-button" onClick={() => onAddToCart(perfume)}>
          <ShoppingCart size={15} /> Add to cart
          {quantityInCart > 0 && <span className="added-quantity">{quantityInCart}</span>}
        </button>
      </div>
    </article>
  )
}

// Home page

function Home({ perfumes, onAddToCart, cart, favourites, onToggleFavourite }) {
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">A MORE PERSONAL FRAGRANCE JOURNEY</p>
          <h1>Find the Scent that<br />feels like <em>you.</em></h1>
          <p className="hero-text">
            Discover fragrances that match your taste, your budget, and the moments you want to
            remember. Choose your favourite accords and let Aromiq find your next signature scent.
          </p>
          <div className="hero-actions">
            <Link className="button gold" to="/discover">
              Discover my scent <ArrowUpRight size={16} />
            </Link>
            <Link className="button outline" to="/catalogue">Browse</Link>
          </div>
        </div>

        <div className="hero-art-card">
          <div className="hero-ring ring-outer" />
          <div className="hero-ring ring-inner" />
          <div className="hero-bottle">
            <div className="cap" />
            <div className="bottle-label">
              AROMIQ
              <small>EXTRAIT DE PARFUM</small>
            </div>
          </div>
          <div className="art-caption-center">COMPOSED FOR YOUR CHARACTER</div>
        </div>
      </section>

      <section className="benefits-strip">
        <div className="benefit-card">
          <small>01</small>
          <h3>Your Scent, your rules</h3>
          <p>Choose multiple fragrance accords and tailor results to your preferences.</p>
        </div>
        <div className="benefit-card">
          <small>02</small>
          <h3>Find your best match</h3>
          <p>Explore ranked recommendations based on scent notes and performance.</p>
        </div>
        <div className="benefit-card">
          <small>03</small>
          <h3>Shop within your budget</h3>
          <p>Use the price range filter to narrow down your shortlist and buy directly.</p>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">A FEW WAYS TO GET YOU STARTED</p>
            <h2>Explore popular fragrances</h2>
            <p className="section-sub">Open a fragrance for its notes, scent profile, and direct purchase options.</p>
          </div>
          <Link to="/catalogue" className="button outline small-btn">
            View Catalogue <ArrowRight size={15} />
          </Link>
        </div>

        <div className="cards">
          {perfumes.slice(0, 3).map(perfume => (
            <PerfumeCard
              key={perfume.id}
              perfume={perfume}
              onAddToCart={onAddToCart}
              cart={cart}
              favourites={favourites}
              onToggleFavourite={onToggleFavourite}
            />
          ))}
        </div>
      </section>
    </>
  )
}

// Discover page

function Discover({ perfumes, onAddToCart, cart, favourites, onToggleFavourite }) {
  const [selectedAccords, setSelectedAccords] = useState([])
  const [occasion, setOccasion] = useState('Any Occasion')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [style, setStyle] = useState('Any Style')
  const [longLasting, setLongLasting] = useState(false)
  const [strongProjection, setStrongProjection] = useState(false)
  const resultsRef = useRef(null)

  // collect unique accords from current perfumes
  const allAccords = []
  for (const perfume of perfumes) {
    for (const note of perfume.notes || []) {
      const clean = String(note).trim()
      const exists = allAccords.some(a => a.toLowerCase() === clean.toLowerCase())
      if (clean && !exists) allAccords.push(clean)
    }
  }
  allAccords.sort((a, b) => a.localeCompare(b))

  // drop selected accords if removed
  useEffect(() => {
    setSelectedAccords(old =>
      old.filter(selected => allAccords.some(a => a.toLowerCase() === selected.toLowerCase()))
    )
  }, [perfumes])

  function toggleAccord(accord) {
    if (selectedAccords.includes(accord)) {
      setSelectedAccords(selectedAccords.filter(a => a !== accord))
    } else {
      setSelectedAccords([...selectedAccords, accord])
    }
  }

  function resetPreferences() {
    setSelectedAccords([])
    setOccasion('Any Occasion')
    setMinPrice('')
    setMaxPrice('')
    setStyle('Any Style')
    setLongLasting(false)
    setStrongProjection(false)
  }

  const filters = { accords: selectedAccords, occasion, style, longLasting, strongProjection }

  // filter and sort by match score
  const rankedMatches = perfumes
    .filter(perfume => {
      if (minPrice !== '' && perfume.price < Number(minPrice)) return false
      if (maxPrice !== '' && perfume.price > Number(maxPrice)) return false

      if (selectedAccords.length > 0) {
        const perfumeNotes = (perfume.notes || []).map(n => String(n).trim().toLowerCase())
        const hasAnyAccord = selectedAccords.some(a => perfumeNotes.includes(a.toLowerCase()))
        if (!hasAnyAccord) return false
      }

      if (occasion !== 'Any Occasion' && String(perfume.occasion || '').toLowerCase() !== occasion.toLowerCase()) {
        return false
      }

      if (style !== 'Any Style' && String(perfume.family || '').toLowerCase() !== style.toLowerCase()) {
        return false
      }

      if (longLasting && (perfume.longevity || 4) < 4) return false
      if (strongProjection && (perfume.projection || 4) < 4) return false

      return true
    })
    .map(perfume => ({
      perfume,
      match: getMatchPercent(perfume, filters)
    }))
    .sort((a, b) => b.match - a.match)

  return (
    <main className="page">
      <p className="eyebrow"><Sparkles size={14} /> The scent finder</p>
      <h1>What do you love to <em>smell?</em></h1>
      <p className="intro">Choose the accords that speak to you. We'll find your closest matches.</p>

      <div className="discover-layout">
        <aside className="profile-sidebar">
          <h2>Your scent profile</h2>
          <p className="sidebar-sub">Select one or more fragrance families and preferences.</p>

          <div className="sidebar-group">
            <span className="sidebar-label">CHOOSE ACCORDS</span>
            <div className="sidebar-chips">
              {allAccords.map(accord => (
                <button
                  key={accord}
                  type="button"
                  className={selectedAccords.includes(accord) ? 'pill-chip selected' : 'pill-chip'}
                  onClick={() => toggleAccord(accord)}
                >
                  {accord}
                </button>
              ))}
            </div>
          </div>

          <div className="sidebar-group">
            <label className="sidebar-label" htmlFor="occasion-select">OCCASION</label>
            <select id="occasion-select" value={occasion} onChange={e => setOccasion(e.target.value)}>
              <option value="Any Occasion">Any Occasion</option>
              {OCCASIONS.map(item => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>

          <div className="sidebar-group">
            <span className="sidebar-label">PRICE (BDT)</span>
            <div className="price-range-row">
              <input
                type="number"
                min="0"
                placeholder="Min"
                value={minPrice}
                onChange={e => setMinPrice(e.target.value)}
              />
              <input
                type="number"
                min="0"
                placeholder="Max"
                value={maxPrice}
                onChange={e => setMaxPrice(e.target.value)}
              />
            </div>
          </div>

          <div className="sidebar-group">
            <label className="sidebar-label" htmlFor="style-select">STYLE</label>
            <select id="style-select" value={style} onChange={e => setStyle(e.target.value)}>
              <option value="Any Style">Any Style</option>
              {FRAGRANCE_FAMILIES.map(item => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>

          <div className="sidebar-group">
            <span className="sidebar-label">PERFORMANCE</span>
            <label className="check-row">
              <span>Long-lasting preferred</span>
              <input type="checkbox" checked={longLasting} onChange={e => setLongLasting(e.target.checked)} />
            </label>
            <label className="check-row">
              <span>Strong projection preferred</span>
              <input type="checkbox" checked={strongProjection} onChange={e => setStrongProjection(e.target.checked)} />
            </label>
          </div>

          <div className="sidebar-actions">
            <button
              type="button"
              className="button gold full-width"
              onClick={() => resultsRef.current?.scrollIntoView({ behavior: 'smooth' })}
            >
              Find my matches ({rankedMatches.length})
            </button>
            <button type="button" className="button outline full-width" onClick={resetPreferences}>
              Reset preferences
            </button>
          </div>
        </aside>

        <section className="discover-results" ref={resultsRef}>
          {rankedMatches.length === 0 ? (
            <div className="empty-cart">
              <Sparkles size={32} />
              <h2>No exact matches found</h2>
              <p className="intro">Try clearing one or two filters to broaden your fragrance results.</p>
              <button type="button" className="button gold" onClick={resetPreferences}>
                Reset preferences
              </button>
            </div>
          ) : (
            <div className="cards two-col">
              {rankedMatches.map(({ perfume, match }) => (
                <PerfumeCard
                  key={perfume.id}
                  perfume={perfume}
                  onAddToCart={onAddToCart}
                  cart={cart}
                  favourites={favourites}
                  onToggleFavourite={onToggleFavourite}
                  matchPercent={match}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

// Perfume details page

function PerfumeDetails({ perfumes, onAddToCart, cart, favourites, onToggleFavourite }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [quantity, setQuantity] = useState(1)

  const perfume = perfumes.find(p => String(p.id) === String(id))

  if (!perfume) {
    return (
      <main className="page narrow">
        <p className="eyebrow">FRAGRANCE DETAILS</p>
        <h1>Perfume not <em>found</em></h1>
        <p className="intro">This fragrance may have been removed or is still loading.</p>
        <Link className="button gold" to="/catalogue">Back to catalogue</Link>
      </main>
    )
  }

  const isFav = favourites.includes(String(perfume.id))
  const inCartQty = cart.find(item => String(item.id) === String(perfume.id))?.quantity || 0

  function handleAddMultiple() {
    onAddToCart(perfume, quantity)
  }

  function handleBuyNow() {
    onAddToCart(perfume, quantity)
    navigate('/checkout')
  }

  return (
    <main className="page">
      <Link className="back-link" to="/catalogue">
        <ArrowLeft size={15} /> Back to catalogue
      </Link>

      <div className="detail-panel">
        <div className="detail-top-grid">
          <div className="detail-image-box">
            {perfume.image ? (
              <img src={perfume.image} alt={perfume.name} />
            ) : (
              <div className="bottle detail-bottle">
                <span>{getInitials(perfume.name)}</span>
              </div>
            )}
          </div>

          <div className="detail-info">
            <small className="card-brand">{perfume.brand} · {perfume.family}</small>
            <h1>{perfume.name}</h1>
            <p className="detail-desc">{perfume.description}</p>
            <div className="detail-price">Price: <strong>{formatMoney(perfume.price)}</strong></div>

            <div className="detail-section">
              <span className="detail-label">Fragrance notes</span>
              <div className="note-pills">
                {(perfume.notes || []).map(note => (
                  <span className="note-pill" key={note}>{note}</span>
                ))}
              </div>
            </div>

            <div className="detail-section">
              <span className="detail-label">Scent profile</span>
              <ul className="profile-facts">
                <li>Occasion: <b>{perfume.occasion || 'Daily'}</b></li>
                <li>Longevity: <b>{perfume.longevity || 4}/5</b></li>
                <li>Projection: <b>{perfume.projection || 4}/5</b></li>
              </ul>
            </div>

            <button
              type="button"
              className={isFav ? 'button outline fav-detail-btn' : 'button gold fav-detail-btn'}
              onClick={() => onToggleFavourite(perfume.id)}
            >
              <Heart size={16} fill={isFav ? 'currentColor' : 'none'} />
              {isFav ? 'Saved in favourites' : 'Add to favourites'}
            </button>
          </div>
        </div>

        {/* buying section */}
        <div className="detail-buy-section">
          <p className="eyebrow">BUY DIRECTLY FROM AROMIQ</p>

          <div className="buy-controls-row">
            <div className="buy-qty-box">
              <span>Quantity</span>
              <div className="qty-control">
                <button type="button" onClick={() => setQuantity(q => Math.max(1, q - 1))} aria-label="Decrease quantity">
                  <Minus size={14} />
                </button>
                <span>{quantity}</span>
                <button type="button" onClick={() => setQuantity(q => q + 1)} aria-label="Increase quantity">
                  <Plus size={14} />
                </button>
              </div>
            </div>

            <div className="buy-subtotal">
              <small>Total</small>
              <strong>{formatMoney(perfume.price * quantity)}</strong>
            </div>

            <div className="buy-buttons">
              <button type="button" className="button gold" onClick={handleBuyNow}>
                Buy now <ArrowRight size={15} />
              </button>
              <button type="button" className="button outline" onClick={handleAddMultiple}>
                <ShoppingCart size={15} /> Add to cart {inCartQty > 0 ? `(${inCartQty})` : ''}
              </button>
            </div>
          </div>

          <div className="buy-highlights">
            <div className="buy-highlight-card">
              <small>Direct Store Price</small>
              <strong>{formatMoney(perfume.price)}</strong>
              <span>100% authentic AROMIQ bottle</span>
            </div>
            <div className="buy-highlight-card">
              <small>Payment Methods</small>
              <strong>COD · bKash · Nagad</strong>
              <span>Pay on delivery or mobile wallet</span>
            </div>
            <div className="buy-highlight-card">
              <small>Order Tracking</small>
              <strong>Live 6-step updates</strong>
              <span>Track delivery anytime after checkout</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

// Catalogue page

function Catalogue({ perfumes, onAddToCart, cart, favourites, onToggleFavourite }) {
  const [search, setSearch] = useState('')
  const [family, setFamily] = useState('All')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sortBy, setSortBy] = useState('recommended')

  const filtered = perfumes
    .filter(perfume => {
      const matchesFamily = family === 'All' || perfume.family === family
      const searchable = `${perfume.name} ${perfume.brand} ${perfume.family} ${(perfume.notes || []).join(' ')}`.toLowerCase()
      const matchesSearch = searchable.includes(search.toLowerCase())
      const matchesMin = minPrice === '' || perfume.price >= Number(minPrice)
      const matchesMax = maxPrice === '' || perfume.price <= Number(maxPrice)
      return matchesFamily && matchesSearch && matchesMin && matchesMax
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price
      if (sortBy === 'price-desc') return b.price - a.price
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name)
      return 0
    })

  return (
    <main className="page">
      <p className="eyebrow">Explore the collection</p>
      <h1>Fragrance <em>catalogue</em></h1>
      <p className="intro">Search by name, notes, or fragrance family.</p>

      <div className="catalogue-bar">
        <label className="search">
          <Search size={17} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search perfumes, notes, families..."
          />
        </label>

        <select className="bar-select" value={family} onChange={e => setFamily(e.target.value)}>
          <option value="All">All families</option>
          {FRAGRANCE_FAMILIES.map(f => <option key={f} value={f}>{f}</option>)}
        </select>

        <input
          className="bar-price"
          type="number"
          min="0"
          placeholder="Min ৳"
          value={minPrice}
          onChange={e => setMinPrice(e.target.value)}
        />

        <input
          className="bar-price"
          type="number"
          min="0"
          placeholder="Max ৳"
          value={maxPrice}
          onChange={e => setMaxPrice(e.target.value)}
        />

        <select className="bar-select" value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="recommended">Sort: Recommended</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
          <option value="name-asc">Name: A to Z</option>
        </select>
      </div>

      <p className="muted">{filtered.length} fragrance{filtered.length === 1 ? '' : 's'} shown</p>

      <div className="cards">
        {filtered.map(perfume => (
          <PerfumeCard
            key={perfume.id}
            perfume={perfume}
            onAddToCart={onAddToCart}
            cart={cart}
            favourites={favourites}
            onToggleFavourite={onToggleFavourite}
          />
        ))}
      </div>
    </main>
  )
}

// Favourites page

function Favourites({ perfumes, favourites, onToggleFavourite, onAddToCart, cart }) {
  const savedPerfumes = perfumes.filter(p => favourites.includes(String(p.id)))

  return (
    <main className="page">
      <p className="eyebrow"><Heart size={14} /> SAVED SCENTS</p>
      <h1>Your <em>favourites</em></h1>
      <p className="intro">Revisit the fragrances you saved and add them to your cart whenever you're ready.</p>

      {savedPerfumes.length === 0 ? (
        <div className="empty-cart">
          <Heart size={34} />
          <h2>No favourites saved yet</h2>
          <p className="intro">Tap the heart icon on any fragrance card to save it here.</p>
          <Link className="button gold" to="/catalogue">
            Explore catalogue <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="cards">
          {savedPerfumes.map(perfume => (
            <PerfumeCard
              key={perfume.id}
              perfume={perfume}
              onAddToCart={onAddToCart}
              cart={cart}
              favourites={favourites}
              onToggleFavourite={onToggleFavourite}
            />
          ))}
        </div>
      )}
    </main>
  )
}

// Cart & checkout

function Cart({ cart, setCart }) {
  const navigate = useNavigate()
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)

  function changeQty(id, delta) {
    setCart(old => old.map(item => {
      if (String(item.id) !== String(id)) return item
      return { ...item, quantity: Math.max(1, item.quantity + delta) }
    }))
  }

  function removeItem(id) {
    setCart(old => old.filter(item => String(item.id) !== String(id)))
  }

  return (
    <main className="page">
      <p className="eyebrow">YOUR SELECTION</p>
      <h1>Shopping <em>cart</em></h1>
      <p className="intro">Review your fragrances before proceeding to checkout.</p>

      {cart.length === 0 ? (
        <div className="empty-cart">
          <ShoppingBag size={34} />
          <h2>Your cart is empty</h2>
          <p className="intro">Explore the catalogue and add a fragrance you love.</p>
          <Link className="button gold" to="/catalogue">
            Explore catalogue <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {cart.map(item => (
              <div className="cart-item" key={item.id}>
                <div className="cart-mini-bottle">
                  {item.image ? <img src={item.image} alt={item.name} /> : getInitials(item.name)}
                </div>

                <div className="cart-item-info">
                  <small>{item.brand}</small>
                  <h3><Link to={`/perfume/${item.id}`}>{item.name}</Link></h3>
                  <p>{(item.notes || []).join(' · ')}</p>
                  <strong>{formatMoney(item.price)}</strong>
                </div>

                <div className="cart-item-actions">
                  <div className="qty-control">
                    <button onClick={() => changeQty(item.id, -1)} aria-label="Decrease quantity">
                      <Minus size={14} />
                    </button>
                    <span>{item.quantity}</span>
                    <button onClick={() => changeQty(item.id, 1)} aria-label="Increase quantity">
                      <Plus size={14} />
                    </button>
                  </div>
                  <button className="remove-button" onClick={() => removeItem(item.id)}>
                    <Trash2 size={15} /> Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="order-summary">
            <h2>Order summary</h2>
            <div><span>Subtotal</span><strong>{formatMoney(subtotal)}</strong></div>
            <div><span>Delivery</span><span>Calculated later</span></div>
            <div className="summary-total"><span>Total</span><strong>{formatMoney(subtotal)}</strong></div>
            <button className="button gold checkout-button" onClick={() => navigate('/checkout')}>
              Proceed to checkout <ArrowRight size={16} />
            </button>
            <p>Delivery charges will be confirmed before dispatch.</p>
          </aside>
        </div>
      )}
    </main>
  )
}

function Checkout({ cart, setCart, setLastOrder, user }) {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: user?.role === 'customer' ? user.name || '' : '',
    phone: user?.role === 'customer' ? user.phone || '' : '',
    email: user?.role === 'customer' ? user.email || '' : '',
    address: user?.role === 'customer' ? user.address || '' : '',
    city: 'Chattogram',
    payment: 'COD',
    sender: '',
    transaction: ''
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (user?.role === 'customer') {
      setForm(old => ({
        ...old,
        name: old.name || user.name || '',
        phone: old.phone || user.phone || '',
        email: old.email || user.email || '',
        address: old.address || user.address || ''
      }))
    }
  }, [user])

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const updateField = e => setForm({ ...form, [e.target.name]: e.target.value })

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          customer: {
            name: form.name,
            phone: form.phone,
            email: form.email,
            address: form.address,
            city: form.city
          },
          payment: form.payment,
          sender: form.sender,
          transaction: form.transaction,
          items: cart.map(item => ({ id: item.id, quantity: item.quantity }))
        })
      })

      const data = await readJson(res)
      if (!res.ok) {
        setError(data.error || 'Could not place order.')
        setSubmitting(false)
        return
      }

      localStorage.setItem('aromiq_last_order', JSON.stringify(data))
      setLastOrder(data)
      setCart([])
      navigate('/order-success')
    } catch {
      setError('Could not connect to server. Make sure the backend is running.')
      setSubmitting(false)
    }
  }

  if (cart.length === 0) {
    return (
      <main className="page narrow">
        <p className="eyebrow">CHECKOUT</p>
        <h1>Your cart is <em>empty</em></h1>
        <p className="intro">Add a fragrance to your cart before checkout.</p>
        <Link className="button gold" to="/catalogue">Browse perfumes</Link>
      </main>
    )
  }

  return (
    <main className="page">
      <p className="eyebrow">ALMOST YOURS</p>
      <h1>Secure <em>checkout</em></h1>
      <p className="intro">Enter your delivery details and choose a payment method.</p>

      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={handleSubmit}>
          <section className="checkout-section">
            <h2>Contact & delivery</h2>
            <div className="form-grid">
              <label>
                Full name
                <input name="name" required value={form.name} onChange={updateField} placeholder="Your full name" />
              </label>
              <label>
                Mobile number
                <input name="phone" required value={form.phone} onChange={updateField} placeholder="01XXXXXXXXX" />
              </label>
              <label>
                Email address (optional)
                <input name="email" type="email" value={form.email} onChange={updateField} placeholder="you@example.com" />
              </label>
              <label>
                City
                <input name="city" required value={form.city} onChange={updateField} />
              </label>
              <label className="full-field">
                Full delivery address
                <textarea name="address" required value={form.address} onChange={updateField} placeholder="House, road, area, district" />
              </label>
            </div>
          </section>

          <section className="checkout-section">
            <h2>Payment method</h2>
            <div className="payment-options">
              <label className={form.payment === 'COD' ? 'payment-option chosen' : 'payment-option'}>
                <input type="radio" name="payment" value="COD" checked={form.payment === 'COD'} onChange={updateField} />
                <span><b>Cash on Delivery</b><small>Pay when your order arrives</small></span>
              </label>
              <label className={form.payment === 'bKash' ? 'payment-option chosen' : 'payment-option'}>
                <input type="radio" name="payment" value="bKash" checked={form.payment === 'bKash'} onChange={updateField} />
                <span><b>bKash</b><small>Manual payment confirmation</small></span>
              </label>
              <label className={form.payment === 'Nagad' ? 'payment-option chosen' : 'payment-option'}>
                <input type="radio" name="payment" value="Nagad" checked={form.payment === 'Nagad'} onChange={updateField} />
                <span><b>Nagad</b><small>Manual payment confirmation</small></span>
              </label>
            </div>

            {form.payment !== 'COD' && (
              <div className="manual-payment-note">
                <b>{form.payment} payment instructions</b>
                <p>
                  Send the order total to your store's {form.payment} merchant/personal number,
                  then enter the sender number and transaction ID below.
                </p>
                <label>
                  Sender mobile number
                  <input name="sender" value={form.sender} onChange={updateField} required placeholder="01XXXXXXXXX" />
                </label>
                <label>
                  Transaction ID
                  <input name="transaction" value={form.transaction} onChange={updateField} required placeholder="Enter transaction ID" />
                </label>
              </div>
            )}
          </section>

          {error && <p className="form-error">{error}</p>}

          <button className="button gold place-order" type="submit" disabled={submitting}>
            {submitting ? 'Placing order...' : <>Place order <ArrowRight size={16} /></>}
          </button>
        </form>

        <aside className="order-summary checkout-summary">
          <h2>Your order</h2>
          {cart.map(item => (
            <div className="checkout-product" key={item.id}>
              <span>{item.name} × {item.quantity}</span>
              <strong>{formatMoney(item.price * item.quantity)}</strong>
            </div>
          ))}
          <div className="summary-total">
            <span>Total</span>
            <strong>{formatMoney(subtotal)}</strong>
          </div>
          <p>By placing your order, you confirm that the delivery information is correct.</p>
        </aside>
      </div>
    </main>
  )
}

function OrderSuccess({ lastOrder }) {
  const order = lastOrder || loadFromStorage('aromiq_last_order', null)

  return (
    <main className="page narrow success-page">
      <CheckCircle2 size={54} />
      <p className="eyebrow">ORDER RECEIVED</p>
      <h1>Thank <em>you!</em></h1>

      {order ? (
        <>
          <p className="intro">
            Your order has been saved on the server. Keep your order number for reference.
          </p>
          <div className="success-order">
            <span>Order number</span><strong>{order.id}</strong>
            <span>Payment method</span><strong>{order.payment}</strong>
            <span>Payment status</span><strong>{order.paymentStatus}</strong>
            <span>Order total</span><strong>{formatMoney(order.total)}</strong>
          </div>
        </>
      ) : (
        <p className="intro">Your order confirmation is not available in this browser session.</p>
      )}

      <div className="success-actions">
        {order && (
          <Link className="button outline" to={`/track?orderId=${encodeURIComponent(order.id)}`}>
            <Truck size={16} /> Track this order
          </Link>
        )}
        <Link className="button gold" to="/catalogue">
          Continue shopping <ArrowRight size={16} />
        </Link>
      </div>
    </main>
  )
}

// Order tracking & my orders

function OrderTrackingCard({ order, onOrderUpdated, guestPhone = '' }) {
  const [showCancelForm, setShowCancelForm] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [cancelError, setCancelError] = useState('')

  const progress = order.progress || { isCancelled: false, percentage: 0, steps: [] }
  const tracking = order.tracking || {}
  const history = Array.isArray(order.statusHistory) ? [...order.statusHistory].reverse() : []
  const hasCourierInfo = tracking.courier || tracking.trackingNumber || tracking.estimatedDelivery || tracking.currentLocation

  async function handleCancel(e) {
    e.preventDefault()
    setCancelError('')
    setCancelling(true)

    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}/cancel`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          phone: guestPhone || order.customer?.phone || undefined,
          reason: cancelReason.trim() || undefined
        })
      })

      const data = await readJson(res)
      if (!res.ok) {
        setCancelError(data.error || 'Could not cancel order.')
        return
      }

      setShowCancelForm(false)
      setCancelReason('')
      if (onOrderUpdated) onOrderUpdated(data)
    } catch {
      setCancelError('Could not connect to server.')
    } finally {
      setCancelling(false)
    }
  }

  let badgeClass = 'status-badge'
  if (progress.isCancelled) badgeClass = 'status-badge cancelled'
  else if (order.orderStatus === 'Delivered') badgeClass = 'status-badge delivered'

  return (
    <article className="tracking-card">
      <div className="tracking-header">
        <div>
          <small className="tracking-eyebrow">ORDER #{order.id}</small>
          <h3>{order.orderStatus}</h3>
          <span className="tracking-date">
            <Clock size={12} /> Placed {new Date(order.createdAt).toLocaleString()}
          </span>
        </div>
        <div className="tracking-total">
          <strong>{formatMoney(order.total)}</strong>
          <span className={badgeClass}>{order.payment} · {order.paymentStatus}</span>
        </div>
      </div>

      {progress.isCancelled ? (
        <div className="cancelled-banner">
          <XCircle size={16} /> This order has been cancelled.
        </div>
      ) : (
        <div className="progress-block">
          <div className="progress-bar-track">
            <div className="progress-bar-fill" style={{ width: `${progress.percentage || 0}%` }} />
          </div>
          <div className="progress-steps">
            {(progress.steps || []).map(step => (
              <div
                key={step.status}
                className={`progress-step${step.completed ? ' completed' : ''}${step.current ? ' current' : ''}`}
              >
                <span className="step-dot" />
                <small>{step.status}</small>
              </div>
            ))}
          </div>
        </div>
      )}

      {hasCourierInfo && (
        <div className="tracking-meta-grid">
          {tracking.courier && <div><small>Courier</small><b>{tracking.courier}</b></div>}
          {tracking.trackingNumber && <div><small>Tracking number</small><b>{tracking.trackingNumber}</b></div>}
          {tracking.currentLocation && <div><small>Current location</small><b><MapPin size={12} /> {tracking.currentLocation}</b></div>}
          {tracking.estimatedDelivery && <div><small>Estimated delivery</small><b>{tracking.estimatedDelivery}</b></div>}
        </div>
      )}

      <div className="tracking-items">
        <h4><Package size={14} /> Items</h4>
        {(order.items || []).map(item => (
          <div className="tracking-item-row" key={item.id}>
            <span>{item.name} × {item.quantity}</span>
            <strong>{formatMoney(item.price * item.quantity)}</strong>
          </div>
        ))}
      </div>

      {order.customer && (
        <div className="tracking-customer">
          <small>
            <b>Recipient:</b> {order.customer.name}
            {order.customer.city ? ` · ${order.customer.city}` : ''}
            {order.customer.address ? ` · ${order.customer.address}` : ''}
            {order.customer.phone ? ` · ${order.customer.phone}` : ''}
          </small>
        </div>
      )}

      {history.length > 0 && (
        <div className="tracking-history">
          <h4>Status timeline</h4>
          <ul>
            {history.map((entry, idx) => (
              <li key={`${entry.timestamp}-${idx}`}>
                <div>
                  <b>{entry.status}</b>
                  {entry.location && <span className="history-loc"> · {entry.location}</span>}
                  <p>{entry.note}</p>
                </div>
                <small>{new Date(entry.timestamp).toLocaleString()}</small>
              </li>
            ))}
          </ul>
        </div>
      )}

      {order.orderStatus === 'Pending' && (
        <div className="cancel-order-area">
          {!showCancelForm ? (
            <button type="button" className="remove-button" onClick={() => setShowCancelForm(true)}>
              <XCircle size={14} /> Cancel order
            </button>
          ) : (
            <form className="cancel-order-form" onSubmit={handleCancel}>
              <input
                value={cancelReason}
                onChange={e => setCancelReason(e.target.value)}
                placeholder="Optional reason for cancellation"
              />
              <div className="cancel-order-actions">
                <button type="submit" className="button outline" disabled={cancelling}>
                  {cancelling ? 'Cancelling...' : 'Confirm cancellation'}
                </button>
                <button
                  type="button"
                  className="clear"
                  onClick={() => { setShowCancelForm(false); setCancelError('') }}
                >
                  Keep order
                </button>
              </div>
              {cancelError && <p className="form-error">{cancelError}</p>}
            </form>
          )}
        </div>
      )}
    </article>
  )
}

function TrackOrder({ user }) {
  const [searchParams] = useSearchParams()
  const initialOrderId = searchParams.get('orderId') || ''

  const [orderId, setOrderId] = useState(initialOrderId)
  const [phone, setPhone] = useState(user?.role === 'customer' ? user.phone || '' : '')
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user?.role === 'customer' && user.phone) {
      setPhone(old => old || user.phone)
    }
  }, [user])

  async function lookupOrder(idToFind, phoneToCheck) {
    const cleanId = idToFind.trim()
    if (!cleanId) {
      setError('Please enter your order number.')
      return
    }

    setError('')
    setLoading(true)

    try {
      const query = phoneToCheck.trim() ? `?phone=${encodeURIComponent(phoneToCheck.trim())}` : ''
      const res = await fetch(`/api/orders/track/${encodeURIComponent(cleanId)}${query}`, {
        credentials: 'include'
      })
      const data = await readJson(res)
      if (!res.ok) {
        setOrder(null)
        setError(data.error || 'Could not find that order.')
        return
      }
      setOrder(data)
    } catch {
      setOrder(null)
      setError('Could not connect to server.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (initialOrderId && user) {
      lookupOrder(initialOrderId, user.phone || '')
    }
  }, [initialOrderId, user])

  function handleSubmit(e) {
    e.preventDefault()
    lookupOrder(orderId, phone)
  }

  return (
    <main className="page narrow">
      <p className="eyebrow"><Truck size={15} /> DELIVERY TRACKING</p>
      <h1>Track your <em>order</em></h1>
      <p className="intro">
        {user
          ? 'Enter your order number to check live delivery progress.'
          : 'Enter your order number and the mobile number used at checkout.'}
      </p>

      <form className="track-form" onSubmit={handleSubmit}>
        <label>
          Order number
          <input
            required
            value={orderId}
            onChange={e => setOrderId(e.target.value)}
            placeholder="e.g. ARQ12345678"
          />
        </label>
        <label>
          Mobile number {user ? '(optional if this is your order)' : ''}
          <input
            required={!user}
            value={phone}
            onChange={e => setPhone(e.target.value)}
            placeholder="01XXXXXXXXX"
          />
        </label>
        <button className="button gold" type="submit" disabled={loading}>
          {loading ? 'Checking...' : <>Track order <ArrowRight size={16} /></>}
        </button>
      </form>

      {error && <p className="form-error" role="alert">{error}</p>}
      {order && <OrderTrackingCard order={order} guestPhone={phone} onOrderUpdated={setOrder} />}
    </main>
  )
}

function MyOrders({ user, authLoading }) {
  const [orders, setOrders] = useState([])
  const [statusFilter, setStatusFilter] = useState('All')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function fetchMyOrders() {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/orders/my-orders', { credentials: 'include' })
      const data = await readJson(res)
      if (!res.ok) {
        setError(data.error || 'Could not load your orders.')
        return
      }
      setOrders(Array.isArray(data) ? data : [])
    } catch {
      setError('Could not connect to server.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user?.role === 'customer') fetchMyOrders()
  }, [user])

  if (authLoading) {
    return (
      <main className="page narrow">
        <p className="eyebrow">CHECKING SESSION</p>
        <h1>Loading <em>orders...</em></h1>
      </main>
    )
  }

  if (user?.role !== 'customer') {
    return (
      <main className="page narrow">
        <p className="eyebrow">CUSTOMER ACCOUNT</p>
        <h1>Sign in to view <em>your orders</em></h1>
        <p className="intro">
          Sign in to your customer account to view your order history, or track a guest order using your order number.
        </p>
        <div className="hero-actions">
          <Link className="button gold" to="/login">
            Customer sign in <ArrowRight size={16} />
          </Link>
          <Link className="button outline" to="/track">Track guest order</Link>
        </div>
      </main>
    )
  }

  const visibleOrders = statusFilter === 'All'
    ? orders
    : orders.filter(order => order.orderStatus === statusFilter)

  return (
    <main className="page">
      <p className="eyebrow">YOUR HISTORY</p>
      <h1>My <em>orders</em></h1>
      <p className="intro">Follow delivery progress, view courier updates, or cancel pending orders.</p>

      <div className="my-orders-toolbar">
        <div className="accords" style={{ margin: 0 }}>
          {['All', ...ORDER_STATUSES].map(status => (
            <button
              key={status}
              type="button"
              className={statusFilter === status ? 'chip selected' : 'chip'}
              onClick={() => setStatusFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>
        <button type="button" className="clear" onClick={fetchMyOrders} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && <p className="form-error">{error}</p>}

      {!loading && visibleOrders.length === 0 ? (
        <div className="empty-cart">
          <Package size={34} />
          <h2>{orders.length === 0 ? 'No orders yet' : `No ${statusFilter.toLowerCase()} orders`}</h2>
          <p className="intro">Explore the catalogue to place your first fragrance order.</p>
          <Link className="button gold" to="/catalogue">
            Explore catalogue <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="tracking-list">
          {visibleOrders.map(order => (
            <OrderTrackingCard
              key={order.id}
              order={order}
              onOrderUpdated={updated =>
                setOrders(old => old.map(o => String(o.id) === String(updated.id) ? updated : o))
              }
            />
          ))}
        </div>
      )}
    </main>
  )
}

// Login / Signup / Admin login

function AuthPage({ onLogin, user, defaultTab = 'login' }) {
  const navigate = useNavigate()
  const [mode, setMode] = useState(defaultTab)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  useEffect(() => {
    setMode(defaultTab)
    setError('')
  }, [defaultTab])

  if (user?.role === 'admin') {
    return (
      <main className="page narrow">
        <p className="eyebrow">ADMIN ACCESS</p>
        <h1>You are <em>signed in</em></h1>
        <p className="intro">Your administrator session is active.</p>
        <Link className="button gold" to="/admin">
          Open admin dashboard <ArrowRight size={17} />
        </Link>
      </main>
    )
  }

  if (user?.role === 'customer') {
    return (
      <main className="page narrow">
        <p className="eyebrow">CUSTOMER ACCOUNT</p>
        <h1>Welcome <em>back</em></h1>
        <p className="intro">You are signed in as {user.email}.</p>
        <div className="hero-actions">
          <Link className="button gold" to="/my-orders">View my orders <ArrowRight size={16} /></Link>
          <Link className="button outline" to="/catalogue">Explore catalogue</Link>
        </div>
      </main>
    )
  }

  function switchTab(nextMode) {
    setMode(nextMode)
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (mode === 'signup') {
      if (password.length < 8) {
        setError('Password must contain at least 8 characters.')
        return
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        return
      }
    }

    setSubmitting(true)
    try {
      let endpoint = '/api/auth/customer-login'
      let payload = { email, password }

      if (mode === 'signup') {
        endpoint = '/api/auth/signup'
        payload = { name, email, phone, address, password }
      } else if (mode === 'admin') {
        endpoint = '/api/auth/admin-login'
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      })
      const data = await readJson(res)
      if (!res.ok) {
        setError(data.error || 'Authentication failed.')
        return
      }

      onLogin(data.user)
      navigate(mode === 'admin' ? '/admin' : '/', { replace: true })
    } catch {
      setError('Could not connect to server.')
    } finally {
      setSubmitting(false)
    }
  }

  let buttonText = 'Log in'
  if (mode === 'signup') buttonText = 'Create Account'
  if (mode === 'admin') buttonText = 'Sign in to Admin'

  return (
    <main className="page auth-page">
      <div className="auth-wrapper">
        <p className="eyebrow">Your personal fragrance wardrobe</p>
        <h1>Welcome to <em>Aromiq</em></h1>
        <p className="intro">
          Log in or create an account to save your favourite scents and track your orders.
          Administrators can use Admin login to manage the store.
        </p>

        <div className="auth-card">
          <div className="auth-tabs">
            <button
              type="button"
              className={mode === 'login' ? 'auth-tab active' : 'auth-tab'}
              onClick={() => switchTab('login')}
            >
              Log in
            </button>
            <button
              type="button"
              className={mode === 'signup' ? 'auth-tab active' : 'auth-tab'}
              onClick={() => switchTab('signup')}
            >
              Create Account
            </button>
            <button
              type="button"
              className={mode === 'admin' ? 'auth-tab active' : 'auth-tab'}
              onClick={() => switchTab('admin')}
            >
              Admin login
            </button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'signup' && (
              <label>
                NAME
                <input
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Your full name"
                  autoComplete="name"
                />
              </label>
            )}

            <label>
              EMAIL
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder={mode === 'admin' ? 'admin@aromiq.com' : 'you@example.com'}
                autoComplete="username"
              />
            </label>

            {mode === 'signup' && (
              <>
                <label>
                  PHONE NUMBER
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    autoComplete="tel"
                  />
                </label>
                <label>
                  DELIVERY ADDRESS
                  <input
                    required
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    placeholder="House, road, area, city"
                    autoComplete="street-address"
                  />
                </label>
              </>
            )}

            <label>
              PASSWORD
              <input
                type="password"
                required
                minLength={mode === 'signup' ? 8 : undefined}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter your password'}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              />
            </label>

            {mode === 'signup' && (
              <label>
                CONFIRM PASSWORD
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                />
              </label>
            )}

            {error && <p className="form-error" role="alert">{error}</p>}

            <button className="button gold full-width" type="submit" disabled={submitting}>
              {submitting ? 'Please wait...' : buttonText}
            </button>
          </form>
        </div>
      </div>
    </main>
  )
}

// Admin panel

function AdminTrackingForm({ order, onSaved }) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    paymentStatus: order.paymentStatus || 'Pay on delivery',
    courier: order.tracking?.courier || '',
    trackingNumber: order.tracking?.trackingNumber || '',
    estimatedDelivery: order.tracking?.estimatedDelivery || '',
    currentLocation: order.tracking?.currentLocation || '',
    note: ''
  })

  useEffect(() => {
    setForm(old => ({
      ...old,
      paymentStatus: order.paymentStatus || 'Pay on delivery',
      courier: order.tracking?.courier || '',
      trackingNumber: order.tracking?.trackingNumber || '',
      estimatedDelivery: order.tracking?.estimatedDelivery || '',
      currentLocation: order.tracking?.currentLocation || ''
    }))
  }, [
    order.paymentStatus,
    order.tracking?.courier,
    order.tracking?.trackingNumber,
    order.tracking?.estimatedDelivery,
    order.tracking?.currentLocation
  ])

  const updateField = e => setForm({ ...form, [e.target.name]: e.target.value })

  async function handleSave(e) {
    e.preventDefault()
    setError('')
    setSaving(true)

    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}/tracking`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form)
      })
      const updated = await readJson(res)
      if (!res.ok) {
        setError(updated.error || 'Could not save tracking update.')
        return
      }
      setForm({ ...form, note: '' })
      setOpen(false)
      onSaved(updated)
    } catch {
      setError('Could not connect to server.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="admin-tracking-editor">
      <button type="button" className="clear" onClick={() => setOpen(!open)}>
        {open ? 'Hide tracking details' : 'Edit tracking & payment'}
      </button>

      {open && (
        <form className="admin-tracking-form" onSubmit={handleSave}>
          <select name="paymentStatus" className="admin-status-select" value={form.paymentStatus} onChange={updateField}>
            {PAYMENT_STATUSES.map(status => <option key={status} value={status}>{status}</option>)}
          </select>
          <input name="courier" value={form.courier} onChange={updateField} placeholder="Courier (e.g. Pathao, Steadfast)" />
          <input name="trackingNumber" value={form.trackingNumber} onChange={updateField} placeholder="Tracking number" />
          <input name="estimatedDelivery" value={form.estimatedDelivery} onChange={updateField} placeholder="ETA (e.g. 24 Dec 2026)" />
          <input name="currentLocation" value={form.currentLocation} onChange={updateField} placeholder="Current hub / location" />
          <input name="note" value={form.note} onChange={updateField} placeholder="Optional timeline note" />
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="button gold" disabled={saving}>
            {saving ? 'Saving...' : 'Save tracking update'}
          </button>
        </form>
      )}
    </div>
  )
}

function Admin({ perfumes, setPerfumes }) {
  const [tab, setTab] = useState('dashboard')
  const [adminSearch, setAdminSearch] = useState('')
  const [orders, setOrders] = useState([])
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [ordersError, setOrdersError] = useState('')

  // perfume form state
  const [editingId, setEditingId] = useState(null)
  const [name, setName] = useState('')
  const [brand, setBrand] = useState('AROMIQ EDITION')
  const [family, setFamily] = useState('Amber')
  const [occasion, setOccasion] = useState('Evening')
  const [notes, setNotes] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('1450')
  const [longevity, setLongevity] = useState('4')
  const [projection, setProjection] = useState('4')
  const [imageFile, setImageFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [removeExistingImage, setRemoveExistingImage] = useState(false)
  const [formError, setFormError] = useState('')
  const [formSuccess, setFormSuccess] = useState('')
  const [savingPerfume, setSavingPerfume] = useState(false)
  const fileInputRef = useRef(null)

  // free preview blob url
  useEffect(() => {
    return () => {
      if (preview && preview.startsWith('blob:')) URL.revokeObjectURL(preview)
    }
  }, [preview])

  async function fetchOrders() {
    setLoadingOrders(true)
    setOrdersError('')
    try {
      const res = await fetch('/api/orders', { credentials: 'include' })
      const data = await readJson(res)
      if (!res.ok) {
        setOrdersError(data.error || 'Could not load orders.')
        return
      }
      setOrders(Array.isArray(data) ? [...data].reverse() : [])
    } catch {
      setOrdersError('Could not connect to server.')
    } finally {
      setLoadingOrders(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  function clearForm() {
    setEditingId(null)
    setName('')
    setBrand('AROMIQ EDITION')
    setFamily('Amber')
    setOccasion('Evening')
    setNotes('')
    setDescription('')
    setPrice('1450')
    setLongevity('4')
    setProjection('4')
    setImageFile(null)
    setPreview('')
    setRemoveExistingImage(false)
    setFormError('')
    setFormSuccess('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function startEditing(perfume) {
    setEditingId(perfume.id)
    setName(perfume.name || '')
    setBrand(perfume.brand || 'AROMIQ EDITION')
    setFamily(perfume.family || 'Amber')
    setOccasion(perfume.occasion || 'Daily')
    setNotes((perfume.notes || []).join(', '))
    setDescription(perfume.description || '')
    setPrice(String(perfume.price || 1400))
    setLongevity(String(perfume.longevity || 4))
    setProjection(String(perfume.projection || 4))
    setImageFile(null)
    setPreview(perfume.image || '')
    setRemoveExistingImage(false)
    setFormError('')
    setFormSuccess('')
    if (fileInputRef.current) fileInputRef.current.value = ''
    setTab('manage')
  }

  function chooseImage(e) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setFormError('Please choose an image file.')
      e.target.value = ''
      return
    }
    if (file.size > 1500000) {
      setFormError('Image is too large. Please use an image under 1.5 MB.')
      e.target.value = ''
      return
    }

    setImageFile(file)
    setPreview(URL.createObjectURL(file))
    setRemoveExistingImage(false)
    setFormError('')
  }

  async function handleSavePerfume(e) {
    e.preventDefault()
    if (!name.trim() || savingPerfume) return

    setFormError('')
    setFormSuccess('')
    setSavingPerfume(true)

    const formData = new FormData()
    formData.append('name', name)
    formData.append('brand', brand)
    formData.append('family', family)
    formData.append('occasion', occasion)
    formData.append('notes', notes)
    formData.append('description', description)
    formData.append('price', price)
    formData.append('longevity', longevity)
    formData.append('projection', projection)
    if (imageFile) formData.append('image', imageFile)
    if (removeExistingImage) formData.append('removeImage', 'true')

    try {
      const url = editingId ? `/api/perfumes/${encodeURIComponent(editingId)}` : '/api/perfumes'
      const method = editingId ? 'PUT' : 'POST'
      const res = await fetch(url, { method, credentials: 'include', body: formData })
      const data = await readJson(res)

      if (!res.ok) {
        setFormError(data.error || 'Could not save perfume.')
        return
      }

      if (editingId) {
        setPerfumes(old => old.map(p => String(p.id) === String(editingId) ? data : p))
        setImageFile(null)
        setPreview(data.image || '')
        setRemoveExistingImage(false)
        if (fileInputRef.current) fileInputRef.current.value = ''
        setFormSuccess(`Updated "${data.name}" successfully.`)
      } else {
        setPerfumes(old => [...old, data])
        clearForm()
        setFormSuccess(`Added "${data.name}" to the catalogue.`)
      }
    } catch {
      setFormError('Could not connect to server.')
    } finally {
      setSavingPerfume(false)
    }
  }

  async function deletePerfume(perfume) {
    if (!window.confirm(`Are you sure you want to delete "${perfume.name}"?`)) return
    setFormError('')
    try {
      const res = await fetch(`/api/perfumes/${encodeURIComponent(perfume.id)}`, {
        method: 'DELETE',
        credentials: 'include'
      })
      if (!res.ok) {
        const data = await readJson(res)
        setFormError(data.error || 'Could not delete perfume.')
        return
      }
      setPerfumes(old => old.filter(p => String(p.id) !== String(perfume.id)))
      if (String(editingId) === String(perfume.id)) clearForm()
    } catch {
      setFormError('Could not connect to server while deleting perfume.')
    }
  }

  async function updateOrderStatus(id, orderStatus) {
    setOrdersError('')
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ orderStatus })
      })
      const updated = await readJson(res)
      if (!res.ok) {
        setOrdersError(updated.error || 'Could not update order status.')
        return
      }
      setOrders(old => old.map(o => String(o.id) === String(id) ? updated : o))
    } catch {
      setOrdersError('Could not connect to server while updating order status.')
    }
  }

  const filteredPerfumes = perfumes.filter(p => {
    const q = adminSearch.toLowerCase()
    const text = `${p.name} ${p.brand} ${p.family} ${(p.notes || []).join(' ')}`.toLowerCase()
    return text.includes(q)
  })

  return (
    <main className="page">
      <p className="eyebrow">ADMINISTRATION</p>
      <h1>Admin panel · <em>{tab === 'orders' ? 'Orders & tracking' : 'Perfumes'}</em></h1>

      <div className="admin-subnav">
        <button
          type="button"
          className={tab === 'dashboard' ? 'chip selected' : 'chip'}
          onClick={() => setTab('dashboard')}
        >
          Dashboard ({perfumes.length})
        </button>
        <button
          type="button"
          className={tab === 'manage' ? 'chip selected' : 'chip'}
          onClick={() => setTab('manage')}
        >
          {editingId ? 'Edit Perfume' : 'Add Perfume'}
        </button>
        <button
          type="button"
          className={tab === 'orders' ? 'chip selected' : 'chip'}
          onClick={() => { setTab('orders'); fetchOrders() }}
        >
          Orders & Tracking ({orders.length})
        </button>
      </div>

      {/* dashboard tab */}
      {tab === 'dashboard' && (
        <section className="admin-panel-card">
          <div className="admin-panel-top">
            <div>
              <h2>Find a perfume to update</h2>
              <p className="muted">Search by perfume name, brand, fragrance family, or notes, then edit or delete.</p>
            </div>
            <button
              type="button"
              className="button gold small-btn"
              onClick={() => { clearForm(); setTab('manage') }}
            >
              <Plus size={15} /> Add new perfume
            </button>
          </div>

          <label className="search admin-search-box">
            <Search size={17} />
            <input
              value={adminSearch}
              onChange={e => setAdminSearch(e.target.value)}
              placeholder="Search by perfume name, brand, fragrance family..."
            />
          </label>

          {formError && <p className="form-error">{formError}</p>}

          <div className="admin-list">
            {filteredPerfumes.map(perfume => (
              <div className="admin-record-row" key={perfume.id}>
                <div className="admin-record-info">
                  <b>✦ {perfume.name}</b>
                  <small>{perfume.brand} · {perfume.family} · {formatMoney(perfume.price)}</small>
                  <small className="record-notes">{(perfume.notes || []).join(', ')}</small>
                </div>
                <div className="admin-record-actions">
                  <button type="button" className="mini-btn" onClick={() => startEditing(perfume)}>
                    <Edit3 size={13} /> Edit
                  </button>
                  <button type="button" className="mini-btn danger" onClick={() => deletePerfume(perfume)}>
                    <Trash2 size={13} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* add / edit tab */}
      {tab === 'manage' && (
        <section className="admin-panel-card">
          <h2>{editingId ? 'Edit perfume' : 'Add a perfume'}</h2>
          <p className="muted">Fill in the fragrance details and save to update the store catalogue.</p>

          <form className="admin-edit-grid" onSubmit={handleSavePerfume}>
            <label>
              Perfume name
              <input required value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Amber Noir" />
            </label>
            <label>
              Brand
              <input value={brand} onChange={e => setBrand(e.target.value)} placeholder="AROMIQ EDITION" />
            </label>
            <label>
              Fragrance Family
              <select value={family} onChange={e => setFamily(e.target.value)}>
                {FRAGRANCE_FAMILIES.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </label>
            <label>
              Occasion
              <select value={occasion} onChange={e => setOccasion(e.target.value)}>
                {OCCASIONS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </label>
            <label>
              Price (BDT)
              <input type="number" min="1" required value={price} onChange={e => setPrice(e.target.value)} />
            </label>
            <label>
              Notes (comma-separated)
              <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Amber, Vanilla, Sandalwood" />
            </label>
            <label className="full-field">
              Short Description
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Write a short description of the scent..."
              />
            </label>
            <label className="full-field image-upload-field">
              Add Picture
              <input ref={fileInputRef} type="file" accept="image/*" onChange={chooseImage} />
              <small>JPG, PNG, WEBP, or GIF · maximum 1.5 MB</small>
            </label>

            {preview && (
              <div className="image-preview-wrap full-field">
                <img className="admin-image-preview" src={preview} alt="Selected perfume preview" />
                <button
                  type="button"
                  className="remove-button"
                  onClick={() => {
                    setImageFile(null)
                    setPreview('')
                    setRemoveExistingImage(true)
                    if (fileInputRef.current) fileInputRef.current.value = ''
                  }}
                >
                  Remove photo
                </button>
              </div>
            )}

            <label>
              Longevity (1–5)
              <input type="number" min="1" max="5" value={longevity} onChange={e => setLongevity(e.target.value)} />
            </label>
            <label>
              Projection (1–5)
              <input type="number" min="1" max="5" value={projection} onChange={e => setProjection(e.target.value)} />
            </label>

            {formError && <p className="form-error full-field">{formError}</p>}
            {formSuccess && <p className="form-success full-field">{formSuccess}</p>}

            <div className="admin-form-buttons full-field">
              <button className="button gold" type="submit" disabled={savingPerfume}>
                {savingPerfume ? 'Saving...' : editingId ? 'Update perfume' : 'Save perfume'}
              </button>
              <button className="button outline" type="button" onClick={clearForm}>
                Clear form
              </button>
            </div>
          </form>
        </section>
      )}

      {/* orders tab */}
      {tab === 'orders' && (
        <section className="admin-panel-card">
          <div className="admin-panel-top">
            <p className="muted">{orders.length} order{orders.length === 1 ? '' : 's'} placed</p>
            <button type="button" className="clear" onClick={fetchOrders} disabled={loadingOrders}>
              {loadingOrders ? 'Refreshing...' : 'Refresh orders'}
            </button>
          </div>

          {ordersError && <p className="form-error">{ordersError}</p>}

          {!loadingOrders && orders.length === 0 ? (
            <p className="intro">No orders have been placed yet.</p>
          ) : (
            <div className="admin-list">
              {orders.map(order => (
                <div
                  className="admin-row"
                  key={order.id}
                  style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.6rem' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div>
                      <b>Order #{order.id}</b>
                      <small style={{ display: 'block' }}>{new Date(order.createdAt).toLocaleString()}</small>
                    </div>
                    <strong>{formatMoney(order.total)}</strong>
                  </div>

                  <div>
                    <small style={{ display: 'block' }}>
                      <b>Customer:</b> {order.customer?.name} · {order.customer?.phone}
                      {order.customer?.email ? ` · ${order.customer.email}` : ''}
                    </small>
                    <small style={{ display: 'block' }}>
                      <b>Address:</b> {order.customer?.address}, {order.customer?.city}
                    </small>
                    <small style={{ display: 'block' }}>
                      <b>Payment:</b> {order.payment} ({order.paymentStatus})
                      {order.payment !== 'COD' && ` · Sender: ${order.sender} · TrxID: ${order.transaction}`}
                    </small>
                  </div>

                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '0.5rem' }}>
                    {order.items?.map(item => (
                      <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                        <span>{item.name} × {item.quantity}</span>
                        <span>{formatMoney(item.price * item.quantity)}</span>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.4rem' }}>
                    <small><b>Status:</b> {order.orderStatus || 'Pending'}</small>
                    <select
                      className="admin-status-select"
                      value={order.orderStatus || 'Pending'}
                      onChange={e => updateOrderStatus(order.id, e.target.value)}
                    >
                      {ORDER_STATUSES.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>

                  {(order.tracking?.courier || order.tracking?.trackingNumber || order.tracking?.currentLocation || order.tracking?.estimatedDelivery) && (
                    <small style={{ display: 'block' }}>
                      <b>Tracking:</b> {[
                        order.tracking.courier,
                        order.tracking.trackingNumber,
                        order.tracking.currentLocation,
                        order.tracking.estimatedDelivery && `ETA: ${order.tracking.estimatedDelivery}`
                      ].filter(Boolean).join(' · ')}
                    </small>
                  )}

                  <AdminTrackingForm
                    order={order}
                    onSaved={updated =>
                      setOrders(old => old.map(o => String(o.id) === String(updated.id) ? updated : o))
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  )
}

// Main app

export default function App() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [perfumes, setPerfumes] = useState([])
  const [perfumesLoaded, setPerfumesLoaded] = useState(false)
  const [cart, setCartState] = useState(() => loadFromStorage('aromiq_cart', []))
  const [favourites, setFavouritesState] = useState(() => loadFromStorage('aromiq_favourites', []))
  const [lastOrder, setLastOrder] = useState(() => loadFromStorage('aromiq_last_order', null))

  // scroll to top on page change
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  // load perfumes and current session
  useEffect(() => {
    fetch('/api/perfumes')
      .then(res => (res.ok ? readJson(res) : null))
      .then(data => {
        if (Array.isArray(data)) {
          setPerfumes(data)
          setPerfumesLoaded(true)
        }
      })
      .catch(() => {})

    fetch('/api/auth/me', { credentials: 'include' })
      .then(res => (res.ok ? readJson(res) : null))
      .then(data => { if (data?.user) setUser(data.user) })
      .catch(() => {})
      .finally(() => setAuthLoading(false))
  }, [])

  // keep cart items synced with live catalogue prices and availability
  useEffect(() => {
    if (!perfumesLoaded) return
    setCart(old => {
      let changed = false
      const next = []
      for (const item of old) {
        const live = perfumes.find(p => String(p.id) === String(item.id))
        if (!live) {
          changed = true
          continue
        }
        const notesChanged = JSON.stringify(live.notes || []) !== JSON.stringify(item.notes || [])
        if (
          live.name !== item.name ||
          live.brand !== item.brand ||
          live.price !== item.price ||
          live.image !== item.image ||
          notesChanged
        ) {
          changed = true
          next.push({ ...live, quantity: item.quantity })
        } else {
          next.push(item)
        }
      }
      return changed ? next : old
    })
  }, [perfumes, perfumesLoaded])

  async function logout() {
    const wasAdmin = user?.role === 'admin'
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {})
    setUser(null)
    navigate(wasAdmin ? '/login' : '/', { replace: true })
  }

  function setCart(updater) {
    setCartState(old => {
      const next = typeof updater === 'function' ? updater(old) : updater
      localStorage.setItem('aromiq_cart', JSON.stringify(next))
      return next
    })
  }

  function addToCart(perfume, amount = 1) {
    setCart(old => {
      const exists = old.find(item => String(item.id) === String(perfume.id))
      if (exists) {
        return old.map(item =>
          String(item.id) === String(perfume.id)
            ? { ...item, quantity: item.quantity + amount }
            : item
        )
      }
      return [...old, { ...perfume, quantity: amount }]
    })
  }

  function toggleFavourite(id) {
    const key = String(id)
    setFavouritesState(old => {
      const next = old.includes(key) ? old.filter(item => item !== key) : [...old, key]
      localStorage.setItem('aromiq_favourites', JSON.stringify(next))
      return next
    })
  }

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  let adminPage = (
    <main className="page narrow">
      <p className="eyebrow">RESTRICTED AREA</p>
      <h1>Access <em>denied</em></h1>
      <p className="intro">Only an authenticated AROMIQ administrator can access this page.</p>
      <Link className="button gold" to="/login">
        Admin sign in <ArrowRight size={17} />
      </Link>
    </main>
  )

  if (authLoading) {
    adminPage = (
      <main className="page narrow">
        <p className="eyebrow">CHECKING SESSION</p>
        <h1>Loading <em>admin...</em></h1>
      </main>
    )
  } else if (user?.role === 'admin') {
    adminPage = <Admin perfumes={perfumes} setPerfumes={setPerfumes} />
  }

  return (
    <div className="app-shell">
      <Header
        cartCount={cartCount}
        favCount={favourites.length}
        user={user}
        onLogout={logout}
      />

      <Routes>
        <Route path="/" element={<Home perfumes={perfumes} onAddToCart={addToCart} cart={cart} favourites={favourites} onToggleFavourite={toggleFavourite} />} />
        <Route path="/discover" element={<Discover perfumes={perfumes} onAddToCart={addToCart} cart={cart} favourites={favourites} onToggleFavourite={toggleFavourite} />} />
        <Route path="/catalogue" element={<Catalogue perfumes={perfumes} onAddToCart={addToCart} cart={cart} favourites={favourites} onToggleFavourite={toggleFavourite} />} />
        <Route path="/perfume/:id" element={<PerfumeDetails perfumes={perfumes} onAddToCart={addToCart} cart={cart} favourites={favourites} onToggleFavourite={toggleFavourite} />} />
        <Route path="/favourites" element={<Favourites perfumes={perfumes} favourites={favourites} onToggleFavourite={toggleFavourite} onAddToCart={addToCart} cart={cart} />} />
        <Route path="/cart" element={<Cart cart={cart} setCart={setCart} />} />
        <Route path="/checkout" element={<Checkout cart={cart} setCart={setCart} setLastOrder={setLastOrder} user={user} />} />
        <Route path="/order-success" element={<OrderSuccess lastOrder={lastOrder} />} />
        <Route path="/track" element={<TrackOrder user={user} />} />
        <Route path="/my-orders" element={<MyOrders user={user} authLoading={authLoading} />} />
        <Route path="/login" element={<AuthPage onLogin={setUser} user={user} defaultTab="login" />} />
        <Route path="/customer-login" element={<AuthPage onLogin={setUser} user={user} defaultTab="login" />} />
        <Route path="/signup" element={<AuthPage onLogin={setUser} user={user} defaultTab="signup" />} />
        <Route path="/admin" element={adminPage} />
        <Route path="*" element={<Home perfumes={perfumes} onAddToCart={addToCart} cart={cart} favourites={favourites} onToggleFavourite={toggleFavourite} />} />
      </Routes>

      <Footer />
      <MobileBottomNav cartCount={cartCount} user={user} />
    </div>
  )
}
