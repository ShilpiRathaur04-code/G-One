import logoMark from '../../assets/g-one-mark.svg'

function Brand() {
  return <div className="brand">
    <div className="brand-mark"><img src={logoMark} alt="" /></div>
    <div className="brand-copy"><strong>G-One</strong><span>BLOOD INTELLIGENCE</span></div>
  </div>
}

export default Brand
