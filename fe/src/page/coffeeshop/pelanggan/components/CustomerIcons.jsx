const iconSizeMap = [
  ['h-3.5', '0.875rem'],
  ['h-4', '1rem'],
  ['h-5', '1.25rem'],
  ['h-6', '1.5rem'],
]

function resolveIconSize(className = '') {
  return iconSizeMap.find(([sizeClass]) => className.includes(sizeClass))?.[1]
}

function IconBase({ icon, className = '' }) {
  return (
    <i
      aria-hidden="true"
      className={`bi ${icon} inline-flex items-center justify-center leading-none ${className}`.trim()}
      style={{ fontSize: resolveIconSize(className) }}
    />
  )
}

const FiArrowLeft = ({ className }) => <IconBase icon="bi-arrow-left" className={className} />
const FiShoppingCart = ({ className }) => <IconBase icon="bi-cart3" className={className} />
const FiMinus = ({ className }) => <IconBase icon="bi-dash-lg" className={className} />
const FiPlus = ({ className }) => <IconBase icon="bi-plus-lg" className={className} />
const FiShoppingBag = ({ className }) => <IconBase icon="bi-bag-fill" className={className} />
const FiCheck = ({ className }) => <IconBase icon="bi-check-lg" className={className} />
const FiCheckCircle = ({ className }) => <IconBase icon="bi-check-circle-fill" className={className} />
const FiCopy = ({ className }) => <IconBase icon="bi-clipboard" className={className} />
const FiCreditCard = ({ className }) => <IconBase icon="bi-credit-card-2-front-fill" className={className} />
const FiDownload = ({ className }) => <IconBase icon="bi-download" className={className} />
const FiMapPin = ({ className }) => <IconBase icon="bi-geo-alt-fill" className={className} />
const FiUpload = ({ className }) => <IconBase icon="bi-upload" className={className} />
const FiLink = ({ className }) => <IconBase icon="bi-link-45deg" className={className} />
const FiUser = ({ className }) => <IconBase icon="bi-person-fill" className={className} />
const FiClock = ({ className }) => <IconBase icon="bi-clock-fill" className={className} />
const FiTruck = ({ className }) => <IconBase icon="bi-truck" className={className} />
const FiGift = ({ className }) => <IconBase icon="bi-gift-fill" className={className} />
const FiTag = ({ className }) => <IconBase icon="bi-tag-fill" className={className} />

export {
  FiArrowLeft,
  FiCheck,
  FiCheckCircle,
  FiClock,
  FiCopy,
  FiCreditCard,
  FiDownload,
  FiGift,
  FiLink,
  FiMapPin,
  FiMinus,
  FiPlus,
  FiShoppingBag,
  FiShoppingCart,
  FiTag,
  FiTruck,
  FiUpload,
  FiUser,
}
