type Product = {
  category: string
  name: string
  description: string
  icon: string
  features: string[]
}

const products: Product[] = [
  {
    category: 'Ստեղնաշարեր',
    name: 'Մեխանիկական ստեղնաշար',
    description: 'Հստակ սեղմումով կոճակներ և ամուր կառուցվածք՝ տանը կամ աշխատավայրում հարմարավետ մուտքագրելու համար։',
    icon: '⌨️',
    features: ['Հարմարավետ մուտքագրում', 'USB միացում'],
  },
  {
    category: 'Կառավարում',
    name: 'Անլար մկնիկ',
    description: 'Հարթ և հարմար օգտագործվող մկնիկ՝ անլար կապով և ձեռքի համար հարմար ձևավորմամբ։',
    icon: '🖱️',
    features: ['Անլար', 'Էրգոնոմիկ'],
  },
  {
    category: 'Ձայն',
    name: 'Ամենօրյա ականջակալներ',
    description: 'Հարմարավետ ականջակալներ՝ երաժշտություն լսելու, զանգերի և կենտրոնացած աշխատանքի համար։',
    icon: '🎧',
    features: ['Ամբողջական ծածկույթ', 'Ներկառուցված խոսափող'],
  },
]

function Header() {
  return (
    <header className="accessories-header">
      <a className="accessories-logo" href="index.html">THE LIGHT HOUSE</a>
      <a className="accessories-header-link" href="index.html">Գլխավոր էջ</a>
    </header>
  )
}

function Hero() {
  return (
    <section className="accessories-hero">
      <p className="accessories-eyebrow">Մանրուքներն են ստեղծում տարբերությունը</p>
      <h1>Ամենօրյա անհրաժեշտ պարագաներ</h1>
      <p className="accessories-intro">
        Բացահայտեք օգտակար աքսեսուարներ, որոնք աշխատանքը, խաղերը և համակարգչի
        ամենօրյա օգտագործումը դարձնում են ավելի հարմարավետ։
      </p>
    </section>
  )
}

function ProductCard({ product }: { product: Product }) {
  return (
    <article className="accessories-product-card">
      <div className="accessories-product-art" aria-hidden="true">
        <span className="accessories-product-icon">{product.icon}</span>
      </div>
      <div className="accessories-product-info">
        <p className="accessories-category">{product.category}</p>
        <h3 className="accessories-product-name">{product.name}</h3>
        <p className="accessories-description">{product.description}</p>
        <div className="accessories-features">
          {product.features.map((feature) => (
            <span className="accessories-feature" key={feature}>{feature}</span>
          ))}
        </div>
      </div>
    </article>
  )
}

function FeaturedAccessories() {
  return (
    <section aria-labelledby="collection-title">
      <div className="accessories-section-heading">
        <h2 id="collection-title">Ընտրված աքսեսուարներ</h2>
        <p>Ձեր համակարգչային հավաքածուի անհրաժեշտ պարագաները</p>
      </div>
      <div className="accessories-products">
        {products.map((product) => <ProductCard key={product.name} product={product} />)}
      </div>
    </section>
  )
}

function Footer() {
  return <footer className="accessories-footer">THE LIGHT HOUSE &middot; Աքսեսուարներ</footer>
}

export default function AccessoriesPage() {
  return (
    <>
      <Header />
      <main className="accessories-main">
        <Hero />
        <FeaturedAccessories />
      </main>
      <Footer />
    </>
  )
}
