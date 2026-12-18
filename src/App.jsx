import { useEffect, useMemo, useState } from 'react'
import { Link, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import { Search, Menu, X, Sparkles, ArrowRight, SlidersHorizontal, Plus, Trash2, ShoppingBag, Minus, ShoppingCart, CheckCircle2 } from 'lucide-react'

const accords = ['Vanilla', 'Amber', 'Tobacco', 'Musk', 'Rose', 'Jasmine', 'Marine', 'Cedar', 'Leather', 'Bergamot', 'Sandalwood', 'Tonka']
const money = amount => `৳ ${Number(amount || 0).toLocaleString('en-BD')}`
const readStored = (key, fallback) => {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback } catch { return fallback }
}

function Header({ cartCount, user, onLogout }) {
  const [open, setOpen] = useState(false)
  return <header className="header"><Link className="logo" to="/">AROMIQ<span>.</span></Link>
    <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X/> : <Menu/>}</button>
    <nav className={open ? 'nav open' : 'nav'}>
      <NavLink to="/" onClick={() => setOpen(false)}>Home</NavLink>
      <NavLink to="/discover" onClick={() => setOpen(false)}>Discover</NavLink>
      <NavLink to="/catalogue" onClick={() => setOpen(false)}>Catalogue</NavLink>
      {user?.role === 'admin' && <NavLink to="/admin" onClick={() => setOpen(false)}>Admin</NavLink>}
      <NavLink className="cart-nav" to="/cart" onClick={() => setOpen(false)}><ShoppingBag size={16}/> Cart <span className="cart-count">{cartCount}</span></NavLink>
      {user ? <><span className="nav-user">{user.name || (user.role === 'admin' ? 'Admin' : user.email)}</span><button className="nav-cta nav-button" onClick={() => { setOpen(false); onLogout() }}>Sign out</button></> : <><NavLink to="/customer-login" onClick={() => setOpen(false)}>Customer sign in</NavLink><NavLink to="/signup" onClick={() => setOpen(false)}>Sign up</NavLink><NavLink className="nav-cta" to="/login" onClick={() => setOpen(false)}>Admin sign in</NavLink></>}
    </nav>
  </header>
}

function Footer() { return <footer className="footer"><b>AROMIQ<span>.</span></b><p>Find the fragrance that feels like you.</p><small>© 2026 AROMIQ. Student project demonstration.</small></footer> }

function PerfumeCard({ perfume, onAddToCart, cart = [] }) {
  const quantityInCart = cart.find(item => String(item.id) === String(perfume.id))?.quantity || 0
  return <article className="perfume-card"><div className={perfume.image ? "perfume-photo has-photo" : "perfume-photo"}>{perfume.image ? <img src={perfume.image} alt={perfume.name}/> : <div className="bottle"><span>{perfume.name.split(' ').map(x=>x[0]).join('')}</span></div>}</div><div className="card-body"><small>{perfume.brand}</small><h3>{perfume.name}</h3><p>{perfume.notes.join(' · ')}</p><div className="card-bottom"><strong>{money(perfume.price)}</strong><span>{perfume.family}</span></div>{quantityInCart > 0 && <div className="in-cart-indicator"><ShoppingBag size={13}/> In cart: <b>{quantityInCart}</b></div>}<button className="add-cart-button" onClick={() => onAddToCart(perfume)}><ShoppingCart size={15}/> Add to cart {quantityInCart > 0 && <span className="added-quantity">{quantityInCart}</span>}</button></div></article>
}

function Home({ perfumes, onAddToCart, cart }) {
  return <><section className="hero"><div className="hero-copy"><p className="eyebrow"><Sparkles size={15}/> YOUR SCENT, YOUR STORY</p><h1>Discover a scent<br/>that feels <em>like you.</em></h1><p className="hero-text">Explore fragrance notes, find your favourite accords, and discover perfumes that match your personality.</p><div className="hero-actions"><Link className="button gold" to="/discover">Find my fragrance <ArrowRight size={17}/></Link><Link className="button outline" to="/catalogue">Explore catalogue</Link></div><div className="hero-note">A MORE PERSONAL WAY TO DISCOVER PERFUME</div></div><div className="hero-art"><div className="orb orb-one"></div><div className="hero-bottle"><div className="cap"></div><div className="bottle-label">AROMIQ<small>EAU DE PARFUM</small></div></div><div className="art-caption">THE ART OF SCENT <span>01 / 06</span></div></div></section><section className="section"><div className="section-heading"><div><p className="eyebrow">CURATED FOR YOU</p><h2>Explore fragrances</h2></div><Link to="/catalogue" className="text-link">View all <ArrowRight size={16}/></Link></div><div className="cards">{perfumes.slice(0,3).map(p=><PerfumeCard key={p.id} perfume={p} onAddToCart={onAddToCart} cart={cart}/>)}</div></section></>
}

function Discover({ perfumes, onAddToCart, cart }) {
  const [selected, setSelected] = useState([])
  const allAccords = useMemo(() => {
    const map = new Map()
    ;[...accords, ...perfumes.flatMap(p => p.notes || [])].forEach(note => {
      const clean = String(note || '').trim()
      if (clean && !map.has(clean.toLowerCase())) map.set(clean.toLowerCase(), clean)
    })
    return Array.from(map.values())
  }, [perfumes])

  const matches = perfumes.filter(p => selected.length === 0 || selected.some(a => p.notes.map(n => n.toLowerCase()).includes(a.toLowerCase())))
  const toggle = a => setSelected(s => s.includes(a) ? s.filter(x => x !== a) : [...s, a])

  return <main className="page"><p className="eyebrow">PERSONAL FRAGRANCE FINDER</p><h1>What notes do you <em>love?</em></h1><p className="intro">Choose one or more accords. We'll show you fragrances that contain those notes.</p><div className="accords">{allAccords.map(a => <button key={a} className={selected.includes(a) ? 'chip selected' : 'chip'} onClick={() => toggle(a)}>{a}</button>)}</div><div className="section-heading result-heading"><div><p className="eyebrow">YOUR MATCHES</p><h2>{matches.length} fragrances found</h2></div><button className="clear" onClick={() => setSelected([])}>Clear selection</button></div><div className="cards">{matches.map(p => <PerfumeCard key={p.id} perfume={p} onAddToCart={onAddToCart} cart={cart} />)}</div></main>
}


function Catalogue({ perfumes, onAddToCart, cart }) {
  const [search,setSearch] = useState('')
  const [family,setFamily] = useState('All')
  const shown = perfumes.filter(p=>(family==='All'||p.family===family) && (p.name+' '+p.notes.join(' ')).toLowerCase().includes(search.toLowerCase()))
  return <main className="page"><p className="eyebrow">THE COLLECTION</p><h1>Perfume <em>catalogue</em></h1><p className="intro">Browse the collection and explore fragrance families and notes.</p><div className="filters"><label className="search"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search perfumes or notes..."/></label><label className="select"><SlidersHorizontal size={17}/><select value={family} onChange={e=>setFamily(e.target.value)}>{['All','Amber','Woody','Gourmand','Fresh','Floral'].map(x=><option key={x}>{x}</option>)}</select></label></div><p className="muted">{shown.length} results</p><div className="cards">{shown.map(p=><PerfumeCard key={p.id} perfume={p} onAddToCart={onAddToCart} cart={cart}/>)}</div></main>
}

function Cart({ cart, setCart }) {
  const navigate = useNavigate()
  const subtotal = cart.reduce((sum,item)=>sum+item.price*item.quantity,0)
  const changeQty = (id, amount) => setCart(old=>old.map(item=>String(item.id)===String(id)?{...item,quantity:Math.max(1,item.quantity+amount)}:item))
  const remove = id => setCart(old=>old.filter(item=>String(item.id)!==String(id)))
  return <main className="page"><p className="eyebrow">YOUR SELECTION</p><h1>Shopping <em>cart</em></h1><p className="intro">Review your fragrances before proceeding to checkout.</p>
    {cart.length===0 ? <div className="empty-cart"><ShoppingBag size={34}/><h2>Your cart is empty</h2><p className="intro">Explore the catalogue and add a fragrance you love.</p><Link className="button gold" to="/catalogue">Explore catalogue <ArrowRight size={16}/></Link></div> :
    <div className="cart-layout"><div className="cart-items">{cart.map(item=><div className="cart-item" key={item.id}><div className="cart-mini-bottle">{item.name.split(' ').map(x=>x[0]).join('')}</div><div className="cart-item-info"><small>{item.brand}</small><h3>{item.name}</h3><p>{item.notes.join(' · ')}</p><strong>{money(item.price)}</strong></div><div className="cart-item-actions"><div className="qty-control"><button onClick={()=>changeQty(item.id,-1)} aria-label="Decrease quantity"><Minus size={14}/></button><span>{item.quantity}</span><button onClick={()=>changeQty(item.id,1)} aria-label="Increase quantity"><Plus size={14}/></button></div><button className="remove-button" onClick={()=>remove(item.id)}><Trash2 size={15}/> Remove</button></div></div>)}</div>
      <aside className="order-summary"><h2>Order summary</h2><div><span>Subtotal</span><strong>{money(subtotal)}</strong></div><div><span>Delivery</span><span>Calculated later</span></div><div className="summary-total"><span>Total</span><strong>{money(subtotal)}</strong></div><button className="button gold checkout-button" onClick={()=>navigate('/checkout')}>Proceed to checkout <ArrowRight size={16}/></button><p>Delivery charges will be confirmed before dispatch.</p></aside></div>}
  </main>
}

function Checkout({ cart, setCart, setLastOrder, user }) {
  const navigate = useNavigate()
  const [form,setForm] = useState({
    name: user?.role === 'customer' ? user.name || '' : '',
    phone: user?.role === 'customer' ? user.phone || '' : '',
    email: user?.role === 'customer' ? user.email || '' : '',
    address: user?.role === 'customer' ? user.address || '' : '',
    city: 'Chattogram', payment: 'COD', sender: '', transaction: ''
  })
  const [error,setError] = useState('')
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

  const subtotal = cart.reduce((sum,item)=>sum+item.price*item.quantity,0)
  const update = e => setForm(old=>({...old,[e.target.name]:e.target.value}))

  const submit = async e => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          customer: { name: form.name, phone: form.phone, email: form.email, address: form.address, city: form.city },
          payment: form.payment,
          sender: form.sender,
          transaction: form.transaction,
          items: cart.map(item => ({ id: item.id, quantity: item.quantity }))
        })
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Could not place order.'); setSubmitting(false); return }
      localStorage.setItem('aromiq_last_order', JSON.stringify(data))
      setLastOrder(data)
      setCart([])
      navigate('/order-success')
    } catch {
      setError('Could not connect to server. Make sure the backend is running.')
      setSubmitting(false)
    }
  }

  if (!cart.length) return <main className="page narrow"><p className="eyebrow">CHECKOUT</p><h1>Your cart is <em>empty</em></h1><p className="intro">Add a fragrance to your cart before checkout.</p><Link className="button gold" to="/catalogue">Browse perfumes</Link></main>
  return <main className="page"><p className="eyebrow">ALMOST YOURS</p><h1>Secure <em>checkout</em></h1><p className="intro">Enter your delivery details and choose a payment method.</p><div className="checkout-layout"><form className="checkout-form" onSubmit={submit}><section className="checkout-section"><h2>Contact & delivery</h2><div className="form-grid"><label>Full name<input name="name" required value={form.name} onChange={update} placeholder="Your full name"/></label><label>Mobile number<input name="phone" required value={form.phone} onChange={update} placeholder="01XXXXXXXXX"/></label><label>Email address (optional)<input name="email" type="email" value={form.email} onChange={update} placeholder="you@example.com"/></label><label>City<input name="city" required value={form.city} onChange={update}/></label><label className="full-field">Full delivery address<textarea name="address" required value={form.address} onChange={update} placeholder="House, road, area, district"/></label></div></section><section className="checkout-section"><h2>Payment method</h2><div className="payment-options"><label className={form.payment==='COD'?'payment-option chosen':'payment-option'}><input type="radio" name="payment" value="COD" checked={form.payment==='COD'} onChange={update}/><span><b>Cash on Delivery</b><small>Pay when your order arrives</small></span></label><label className={form.payment==='bKash'?'payment-option chosen':'payment-option'}><input type="radio" name="payment" value="bKash" checked={form.payment==='bKash'} onChange={update}/><span><b>bKash</b><small>Manual payment confirmation</small></span></label><label className={form.payment==='Nagad'?'payment-option chosen':'payment-option'}><input type="radio" name="payment" value="Nagad" checked={form.payment==='Nagad'} onChange={update}/><span><b>Nagad</b><small>Manual payment confirmation</small></span></label></div>{form.payment!=='COD'&&<div className="manual-payment-note"><b>{form.payment} payment instructions</b><p>Send the order total to your store's {form.payment} merchant/personal number, then enter the sender number and transaction ID below.</p><label>Sender mobile number<input name="sender" value={form.sender} onChange={update} required placeholder="01XXXXXXXXX"/></label><label>Transaction ID<input name="transaction" value={form.transaction} onChange={update} required placeholder="Enter transaction ID"/></label></div>}</section>{error&&<p className="form-error">{error}</p>}<button className="button gold place-order" type="submit" disabled={submitting}>{submitting ? 'Placing order...' : <>Place order <ArrowRight size={16}/></>}</button></form><aside className="order-summary checkout-summary"><h2>Your order</h2>{cart.map(item=><div className="checkout-product" key={item.id}><span>{item.name} × {item.quantity}</span><strong>{money(item.price*item.quantity)}</strong></div>)}<div className="summary-total"><span>Total</span><strong>{money(subtotal)}</strong></div><p>By placing your order, you confirm that the delivery information is correct.</p></aside></div></main>
}

function OrderSuccess({ lastOrder }) {
  const order = lastOrder || readStored('aromiq_last_order',null)
  return <main className="page narrow success-page"><CheckCircle2 size={54}/><p className="eyebrow">ORDER RECEIVED</p><h1>Thank <em>you!</em></h1>{order?<><p className="intro">Your order has been saved on the server. Keep your order number for reference.</p><div className="success-order"><span>Order number</span><strong>{order.id}</strong><span>Payment method</span><strong>{order.payment}</strong><span>Payment status</span><strong>{order.paymentStatus}</strong><span>Order total</span><strong>{money(order.total)}</strong></div></>:<p className="intro">Your order confirmation is not available in this browser session.</p>}<Link className="button gold" to="/catalogue">Continue shopping <ArrowRight size={16}/></Link></main>
}

function Login({ onLogin, user }) {
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [error,setError]=useState('')
  const navigate=useNavigate()
  if (user?.role === 'admin') return <main className="page narrow"><p className="eyebrow">ADMIN ACCESS</p><h1>You are <em>signed in</em></h1><p className="intro">Your administrator session is active.</p><Link className="button gold" to="/admin">Open admin dashboard <ArrowRight size={17}/></Link></main>
  const submit = async e => {
    e.preventDefault(); setError('')
    try {
      const res = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password })
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Invalid credentials.'); return }
      onLogin(data.user)
      navigate('/admin',{replace:true})
    } catch { setError('Could not connect to server.') }
  }
  return <main className="page narrow"><p className="eyebrow">RESTRICTED AREA</p><h1>Admin <em>sign in</em></h1><p className="intro">This sign-in is for AROMIQ administrators only. Customers can continue shopping without signing in.</p><form className="login-form" onSubmit={submit}><label>Administrator email<input type="email" required autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@aromiq.com"/></label><label>Password<input type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter administrator password"/></label>{error&&<p className="form-error" role="alert">{error}</p>}<button className="button gold" type="submit">Sign in to admin <ArrowRight size={17}/></button></form></main>
}

function CustomerSignup({ onLogin }) {
  const [form,setForm]=useState({name:'',email:'',phone:'',address:'',password:'',confirmPassword:''})
  const [error,setError]=useState('')
  const navigate=useNavigate()
  const update=e=>setForm(old=>({...old,[e.target.name]:e.target.value}))
  const submit = async e => {
    e.preventDefault(); setError('')
    if(form.password.length<8){setError('Password must contain at least 8 characters.');return}
    if(form.password!==form.confirmPassword){setError('Passwords do not match.');return}
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name: form.name, email: form.email, phone: form.phone, address: form.address, password: form.password })
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Could not create account.'); return }
      onLogin(data.user)
      navigate('/',{replace:true})
    } catch { setError('Could not connect to server.') }
  }
  return <main className="page narrow"><p className="eyebrow">JOIN AROMIQ</p><h1>Create your <em>account</em></h1><p className="intro">Sign up as a customer to save your details for a faster shopping experience.</p><form className="login-form" onSubmit={submit}>
    <label>Full name<input name="name" required value={form.name} onChange={update} placeholder="Your full name" autoComplete="name"/></label>
    <label>Email address<input name="email" type="email" required value={form.email} onChange={update} placeholder="you@example.com" autoComplete="email"/></label>
    <label>Phone number<input name="phone" type="tel" required value={form.phone} onChange={update} placeholder="01XXXXXXXXX" autoComplete="tel"/></label>
    <label>Delivery address<input name="address" required value={form.address} onChange={update} placeholder="Your delivery address" autoComplete="street-address"/></label>
    <label>Password<input name="password" type="password" required minLength={8} value={form.password} onChange={update} placeholder="At least 8 characters" autoComplete="new-password"/></label>
    <label>Confirm password<input name="confirmPassword" type="password" required value={form.confirmPassword} onChange={update} placeholder="Enter password again" autoComplete="new-password"/></label>
    {error&&<p className="form-error" role="alert">{error}</p>}<button className="button gold" type="submit">Create customer account <ArrowRight size={17}/></button>
  </form><p className="account-switch">Already have an account? <Link to="/customer-login">Customer sign in</Link></p></main>
}

function CustomerLogin({ onLogin, user }) {
  const [email,setEmail]=useState(''); const [password,setPassword]=useState(''); const [error,setError]=useState('')
  const navigate=useNavigate()
  if(user?.role==='customer') return <main className="page narrow"><p className="eyebrow">CUSTOMER ACCOUNT</p><h1>Welcome <em>back</em></h1><p className="intro">You are signed in as {user.email}.</p><Link className="button gold" to="/catalogue">Explore catalogue <ArrowRight size={17}/></Link></main>
  const submit = async e => {
    e.preventDefault(); setError('')
    try {
      const res = await fetch('/api/auth/customer-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password })
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Email or password is incorrect.'); return }
      onLogin(data.user)
      navigate('/',{replace:true})
    } catch { setError('Could not connect to server.') }
  }
  return <main className="page narrow"><p className="eyebrow">CUSTOMER ACCESS</p><h1>Customer <em>sign in</em></h1><p className="intro">Sign in to use your saved customer details.</p><form className="login-form" onSubmit={submit}><label>Email address<input type="email" required autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your password"/></label>{error&&<p className="form-error" role="alert">{error}</p>}<button className="button gold" type="submit">Sign in <ArrowRight size={17}/></button></form><p className="account-switch">New to AROMIQ? <Link to="/signup">Create an account</Link></p></main>
}

function Admin({ perfumes, setPerfumes }) {
  const [tab, setTab] = useState('perfumes')
  const [orders, setOrders] = useState([])
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [ordersError, setOrdersError] = useState('')

  const [name,setName]=useState(''); const [family,setFamily]=useState('Amber'); const [notes,setNotes]=useState('')
  const [price,setPrice]=useState('1400'); const [imageFile,setImageFile]=useState(null); const [preview,setPreview]=useState(''); const [imageError,setImageError]=useState('')

  const fetchOrders = async () => {
    setLoadingOrders(true)
    setOrdersError('')
    try {
      const res = await fetch('/api/orders', { credentials: 'include' })
      const data = await res.json()
      if (!res.ok) { setOrdersError(data.error || 'Could not load orders.'); return }
      setOrders(Array.isArray(data) ? [...data].reverse() : [])
    } catch {
      setOrdersError('Could not connect to server.')
    } finally {
      setLoadingOrders(false)
    }
  }
  const updateOrderStatus = async (id, orderStatus) => {
  try {
    const res = await fetch(`/api/orders/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ orderStatus })
    })
    const updated = await res.json()
    if (res.ok) {
      setOrders(old => old.map(o => String(o.id) === String(id) ? updated : o))
    }
  } catch {
    alert('Could not update order status.')
  }
}

  useEffect(() => {
    fetchOrders()
  }, [])

  const chooseImage = e => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) { setImageError('Please choose an image file.'); e.target.value = ''; return }
    if (file.size > 1500000) { setImageError('Image is too large. Please use an image under 1.5 MB.'); e.target.value = ''; return }
    setImageFile(file)
    setPreview(URL.createObjectURL(file))
    setImageError('')
  }

  const add = async e => {
    e.preventDefault()
    if (!name.trim()) return
    setImageError('')
    const formData = new FormData()
    formData.append('name', name)
    formData.append('family', family)
    formData.append('notes', notes)
    formData.append('price', price)
    if (imageFile) formData.append('image', imageFile)

    try {
      const res = await fetch('/api/perfumes', {
        method: 'POST',
        credentials: 'include',
        body: formData
      })
      const data = await res.json()
      if (!res.ok) { setImageError(data.error || 'Could not add perfume.'); return }
      setPerfumes(old => [...old, data])
      setName(''); setNotes(''); setPrice('1400'); setImageFile(null); setPreview(''); e.target.reset()
    } catch { setImageError('Could not connect to server.') }
  }

  const deletePerfume = async id => {
    try {
      const res = await fetch(`/api/perfumes/${id}`, { method: 'DELETE', credentials: 'include' })
      if (res.ok) setPerfumes(old => old.filter(x => String(x.id) !== String(id)))
    } catch { alert('Could not delete perfume.') }
  }

  return <main className="page">
    <p className="eyebrow">MANAGE THE COLLECTION</p>
    <h1>Admin <em>dashboard</em></h1>
    <p className="intro">Manage perfumes in your catalogue or review placed customer orders.</p>

    <div className="accords" style={{ marginBottom: '1.5rem' }}>
      <button type="button" className={tab === 'perfumes' ? 'chip selected' : 'chip'} onClick={() => setTab('perfumes')}>
        Perfumes ({perfumes.length})
      </button>
      <button type="button" className={tab === 'orders' ? 'chip selected' : 'chip'} onClick={() => { setTab('orders'); fetchOrders() }}>
        Orders ({orders.length})
      </button>
    </div>

    {tab === 'perfumes' ? (
      <>
        <form className="admin-form admin-form-expanded" onSubmit={add}>
          <input required value={name} onChange={e=>setName(e.target.value)} placeholder="Perfume name"/>
          <select value={family} onChange={e=>setFamily(e.target.value)}>{['Amber','Woody','Gourmand','Fresh','Floral'].map(x=><option key={x}>{x}</option>)}</select>
          <input value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Notes, separated by commas"/>
          <input type="number" min="1" value={price} onChange={e=>setPrice(e.target.value)} placeholder="Price (BDT)"/>
          <label className="image-upload-field">Perfume display photo<input type="file" accept="image/*" onChange={chooseImage}/><small>JPG, PNG or WEBP · maximum 1.5 MB</small></label>
          {preview&&<div className="image-preview-wrap"><img className="admin-image-preview" src={preview} alt="Selected perfume preview"/><button type="button" className="remove-button" onClick={()=>{setImageFile(null);setPreview('')}}>Remove photo</button></div>}
          {imageError&&<p className="form-error">{imageError}</p>}
          <button className="button gold"><Plus size={16}/> Add perfume</button>
        </form>
        <div className="admin-list">
          {perfumes.map(p=><div className="admin-row" key={p.id}><div><b>{p.name}</b><small>{p.family} · {p.notes.join(', ')}</small></div><button className="icon-button" onClick={()=>deletePerfume(p.id)} aria-label={'Delete '+p.name}><Trash2 size={17}/></button></div>)}
        </div>
      </>
    ) : (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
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
              <div className="admin-row" key={order.id} style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.6rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <b>Order #{order.id}</b>
                    <small style={{ display: 'block' }}>{new Date(order.createdAt).toLocaleString()}</small>
                  </div>
                  <strong>{money(order.total)}</strong>
                </div>

                <div>
                  <small style={{ display: 'block' }}>
                    <b>Customer:</b> {order.customer?.name} · {order.customer?.phone}{order.customer?.email ? ` · ${order.customer.email}` : ''}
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
                      <span>{money(item.price * item.quantity)}</span>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.4rem' }}>
  <small><b>Status:</b> {order.orderStatus || 'Pending'}</small>
  <select
    value={order.orderStatus || 'Pending'}
    onChange={e => updateOrderStatus(order.id, e.target.value)}
    style={{ padding: '0.35rem 0.6rem', borderRadius: '6px' }}
  >
    {['Pending', 'Processing', 'Out for Delivery', 'Delivered', 'Cancelled'].map(s => (
      <option key={s} value={s}>{s}</option>
    ))}
  </select>
</div>

              </div>
            ))}
          </div>
        )}
      </div>
    )}
  </main>
}


export default function App() {
  const [user, setUser] = useState(null)
  const [perfumes, setPerfumes] = useState([])
  const [cart, setCartState] = useState(() => readStored('aromiq_cart', []))
  const [lastOrder, setLastOrder] = useState(() => readStored('aromiq_last_order', null))

  // Load perfumes and active session from backend on startup
  useEffect(() => {
    fetch('/api/perfumes')
      .then(res => res.json())
      .then(data => Array.isArray(data) && setPerfumes(data))
      .catch(() => {})

    fetch('/api/auth/me', { credentials: 'include' })
      .then(res => (res.ok ? res.json() : null))
      .then(data => data?.user && setUser(data.user))
      .catch(() => {})
  }, [])

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {})
    setUser(null)
    window.location.assign('/login')
  }

  const data = useMemo(() => perfumes, [perfumes])
  const setCart = updater => setCartState(old => {
    const next = typeof updater === 'function' ? updater(old) : updater
    localStorage.setItem('aromiq_cart', JSON.stringify(next))
    return next
  })

  const addToCart = perfume => {
    setCart(old => {
      const existing = old.find(item => String(item.id) === String(perfume.id))
      return existing ? old.map(item => String(item.id) === String(perfume.id) ? { ...item, quantity: item.quantity + 1 } : item) : [...old, { ...perfume, quantity: 1 }]
    })
  }

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  return <div className="app-shell"><Header cartCount={cartCount} user={user} onLogout={logout}/><Routes>
    <Route path="/" element={<Home perfumes={data} onAddToCart={addToCart} cart={cart}/>}/>
    <Route path="/discover" element={<Discover perfumes={data} onAddToCart={addToCart} cart={cart}/>}/>
    <Route path="/catalogue" element={<Catalogue perfumes={data} onAddToCart={addToCart} cart={cart}/>}/>
    <Route path="/cart" element={<Cart cart={cart} setCart={setCart}/>}/>
    <Route path="/checkout" element={<Checkout cart={cart} setCart={setCart} setLastOrder={setLastOrder} user={user}/>}/>
    <Route path="/order-success" element={<OrderSuccess lastOrder={lastOrder}/>}/>
    <Route path="/login" element={<Login onLogin={setUser} user={user}/>}/>
    <Route path="/signup" element={<CustomerSignup onLogin={setUser}/>}/>
    <Route path="/customer-login" element={<CustomerLogin onLogin={setUser} user={user}/>}/>
    <Route path="/admin" element={user?.role === 'admin' ? <Admin perfumes={data} setPerfumes={setPerfumes}/> : <main className="page narrow"><p className="eyebrow">RESTRICTED AREA</p><h1>Access <em>denied</em></h1><p className="intro">Only an authenticated AROMIQ administrator can access this page.</p><Link className="button gold" to="/login">Admin sign in <ArrowRight size={17}/></Link></main>}/>
    <Route path="*" element={<Home perfumes={data} onAddToCart={addToCart} cart={cart}/>}/>
  </Routes><Footer/></div>
}
